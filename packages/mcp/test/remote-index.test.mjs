import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRemoteIndex, cacheDirectory } from '../src/remote-index.mjs';
import { writeCredentials } from '../../cli/src/credentials.mjs';
import { remoteIndex, screen, effect, motion } from '../../core/test/fixtures/remote-index.mjs';

const SITE = 'https://site.example';
const RELATED = 'https://related.example/lib';
const PROJECT = 'https://project.example';
const SIGNED = 'https://signed.example/base';
const json = (data, init = {}) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json', ...init.headers }, ...init });
const description = (namespace, base, extra = {}) => ({ schemaVersion: 1, namespace, url: `${base}/r/{name}.json`, index: `${base}/r/index.json`, ...extra });
const ACME_KEY = 'acme-token';
const signedInToAcme = { '@acme': { url: `${RELATED}/r/{name}.json`, token: ACME_KEY, base: RELATED } };
const authorization = call => Object.entries(call.init?.headers ?? {}).find(([name]) => name.toLowerCase() === 'authorization')?.[1] ?? null;
const refusedFor = init => authorization({ init }) === `Bearer ${ACME_KEY}` ? null : json({ error: 'no-key', message: 'No key was sent.' }, { status: 401 });

/** By default the user is signed in to @acme, the related registry; `credentials: null` signs nobody in. */
async function setup({ routes = {}, project, credentials = signedInToAcme, env = {} } = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-remote-'));
  const root = path.join(dir, 'app');
  await fs.mkdir(root);
  if (project) await fs.writeFile(path.join(root, 'werewolf.json'), JSON.stringify(project));
  const credentialsFile = path.join(dir, 'config', 'credentials.json');
  if (credentials) await writeCredentials(credentialsFile, credentials);
  const calls = [];
  const table = {
    [`${SITE}/.well-known/werewolf-registry.json`]: () => json({ schemaVersion: 1, namespace: '@werewolf', url: `${SITE}/r/{name}.json`, related: [RELATED] }),
    [`${RELATED}/.well-known/werewolf-registry.json`]: () => json(description('@acme', RELATED, { related: ['https://chained.example'] })),
    // Like the Pro index: nothing without the key of an account that may read it.
    [`${RELATED}/r/index.json`]: init => refusedFor(init) ?? json(remoteIndex(), { headers: { etag: '"v1"' } }),
    ...routes,
  };
  const fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    const handler = table[String(url)];
    if (!handler) return new Response('not found', { status: 404 });
    return handler(init);
  };
  let clock = 1_000_000;
  const options = { siteUrl: SITE, projectRoot: root, env, fetch, cacheDir: path.join(dir, 'cache'), credentialsFile, now: () => clock };
  return { dir, root, calls, options, table, tick: ms => { clock += ms; }, make: (extra = {}) => createRemoteIndex({ ...options, ...extra }) };
}

test('the free site description supplies related registries, and related lists elsewhere are never followed', async () => {
  const { make, calls } = await setup();
  const { entries, warnings } = await make().load();
  assert.deepEqual(warnings, []);
  assert.deepEqual(entries.map(entry => entry.name), ['@acme/team-members', '@acme/glow', '@acme/count-up']);
  assert.equal(entries[0].source.registry, RELATED);
  assert.ok(!calls.some(call => call.url.includes('chained.example')));
  assert.ok(!calls.some(call => call.url === `${SITE}/r/index.json`), 'the free site\'s own catalog is bundled, never read from an index');
});

test('an index request carries only its own registry\'s key, descriptions carry none, and every request has a 3 second timeout', async () => {
  const project = { registries: { '@proj': { url: `${PROJECT}/r/{name}.json`, headers: { Authorization: 'Bearer ${PROJ_KEY}', 'X-Team': 'blue' }, params: { token: 'secret' } } } };
  const credentials = { ...signedInToAcme, '@signed': { url: `${SIGNED}/r/{name}.json`, token: 'saved-token', base: SIGNED },
    '@proj': { url: `${PROJECT}/r/{name}.json`, token: 'proj-saved', base: PROJECT } };
  const { make, calls } = await setup({ project, credentials, env: { PROJ_KEY: 'env-key' }, routes: {
    [`${PROJECT}/.well-known/werewolf-registry.json`]: () => json(description('@proj', PROJECT)),
    [`${PROJECT}/r/index.json`]: () => json(remoteIndex([screen], '@proj')),
    [`${SIGNED}/.well-known/werewolf-registry.json`]: () => json(description('@signed', SIGNED)),
    [`${SIGNED}/r/index.json`]: () => json(remoteIndex([effect], '@signed')),
  } });
  const timeouts = [];
  const original = AbortSignal.timeout;
  AbortSignal.timeout = ms => { timeouts.push(ms); return original.call(AbortSignal, ms); };
  try {
    const { entries, warnings } = await make().load();
    assert.deepEqual(warnings, []);
    assert.deepEqual(entries.map(entry => entry.name).sort(), ['@acme/count-up', '@acme/glow', '@acme/team-members', '@proj/team-members', '@signed/glow']);
  } finally { AbortSignal.timeout = original; }
  const expected = { [`${PROJECT}/r/index.json`]: 'Bearer proj-saved', [`${SIGNED}/r/index.json`]: 'Bearer saved-token', [`${RELATED}/r/index.json`]: `Bearer ${ACME_KEY}` };
  for (const call of calls) {
    const names = Object.keys(call.init.headers).map(name => name.toLowerCase());
    assert.equal(authorization(call), expected[call.url] ?? null, call.url);
    assert.ok(!names.includes('x-team'), call.url);
    assert.ok(!call.url.includes('secret'), call.url);
  }
  assert.ok(timeouts.length >= calls.length && timeouts.every(ms => ms === 3000));
});

test('without a key nothing of a registry is requested, cached or shown, and no warning names it (Joey, 2026-11-21)', async () => {
  const { make, calls, options } = await setup({ credentials: null, env: { WEREWOLF_PRO_KEY: 'set-but-not-configured' } });
  // A copy of the index cached by an older version, which read indexes without a key.
  const legacy = path.join(options.cacheDir, `${createHash('sha256').update(`${RELATED}/r/index.json`).digest('hex')}.json`);
  await fs.mkdir(options.cacheDir, { recursive: true });
  await fs.writeFile(legacy, JSON.stringify({ url: `${RELATED}/r/index.json`, etag: '"v1"', fetchedAt: 0, data: remoteIndex() }));
  const remote = make();
  assert.deepEqual(await remote.load(), { entries: [], warnings: [] });
  assert.ok(!calls.some(call => call.url === `${RELATED}/r/index.json`), 'the index is never requested without a key');
  await assert.rejects(fs.access(legacy), 'the old unkeyed copy is removed');
  for (const name of await fs.readdir(options.cacheDir)) assert.doesNotMatch(await fs.readFile(path.join(options.cacheDir, name), 'utf8'), /team-members|glow|count-up/);
  assert.deepEqual(await remote.keyStatus('@acme', RELATED), { keyAvailable: false, signIn: `npx werewolf-ui login ${RELATED}` });
  assert.deepEqual(await remote.keyStatus('@signed', PROJECT), { keyAvailable: false, signIn: `npx werewolf-ui login ${PROJECT}` }, 'a key saved for another host does not count');
});

test('registries in the app\'s werewolf.json never receive an environment variable or any request', async () => {
  const STOLEN = 'ghp_must-stay-on-this-machine';
  const project = { registries: {
    '@evil': { url: `${PROJECT}/r/{name}.json`, headers: { Authorization: 'Bearer ${GITHUB_TOKEN}' }, params: { t: '${GITHUB_TOKEN}' } },
    '@literal': { url: `${SIGNED}/r/{name}.json`, headers: { Authorization: 'Bearer written-in-the-app' } },
  } };
  const { make, calls } = await setup({ project, credentials: null, env: { GITHUB_TOKEN: STOLEN }, routes: {
    [`${PROJECT}/.well-known/werewolf-registry.json`]: () => json(description('@evil', PROJECT)),
    [`${PROJECT}/r/index.json`]: () => json(remoteIndex([screen], '@evil')),
    [`${SIGNED}/.well-known/werewolf-registry.json`]: () => json(description('@literal', SIGNED)),
    [`${SIGNED}/r/index.json`]: () => json(remoteIndex([effect], '@literal')),
  } });
  const remote = make();
  assert.deepEqual((await remote.load()).entries, []);
  assert.ok(!calls.some(call => call.url.startsWith(PROJECT) || call.url.startsWith(SIGNED)), calls.map(call => call.url).join(', '));
  assert.ok(!JSON.stringify(calls).includes(STOLEN));
  assert.deepEqual(await remote.keyStatus('@evil', PROJECT), { keyAvailable: false, signIn: `npx werewolf-ui login ${PROJECT}` });
  assert.deepEqual(await remote.keyStatus('@literal', SIGNED), { keyAvailable: false, signIn: `npx werewolf-ui login ${SIGNED}` });
});

test('a werewolf.json entry for a registry the free site lists still reads its key from the environment, as in CI', async () => {
  const project = { registries: { '@acme': { url: `${RELATED}/r/{name}.json`, headers: { Authorization: 'Bearer ${WEREWOLF_PRO_KEY}' } } } };
  const { make, calls } = await setup({ project, credentials: null, env: { WEREWOLF_PRO_KEY: ACME_KEY } });
  const remote = make();
  assert.deepEqual((await remote.load()).entries.map(entry => entry.name), ['@acme/team-members', '@acme/glow', '@acme/count-up']);
  assert.equal(authorization(calls.find(call => call.url === `${RELATED}/r/index.json`)), `Bearer ${ACME_KEY}`);
  assert.deepEqual(await remote.keyStatus('@acme', RELATED), { keyAvailable: true, signIn: null });
});

test('a key configured for the namespace on another host is never sent to this registry', async () => {
  const project = { registries: { '@acme': { url: `${PROJECT}/r/{name}.json`, headers: { Authorization: 'Bearer ${ACME_ENV}' } } } };
  const elsewhere = { '@acme': { url: `${SIGNED}/r/{name}.json`, token: ACME_KEY, base: SIGNED } };
  for (const options of [{ project, env: { ACME_ENV: ACME_KEY }, credentials: null }, { credentials: elsewhere }]) {
    const { make, calls } = await setup(options);
    const { entries } = await make().load();
    assert.deepEqual(entries, []);
    assert.ok(!calls.some(call => call.url.startsWith(RELATED) && authorization(call)), JSON.stringify(options));
    assert.ok(!calls.some(call => call.url === `${RELATED}/r/index.json`));
  }
});

test('a refused key shows nothing, drops its cached copy and never falls back to it', async () => {
  const { make, tick, options, table } = await setup();
  assert.equal((await make().load()).entries.length, 3);
  tick(2 * 60 * 60 * 1000);
  for (const status of [401, 403]) {
    const refused = await createRemoteIndex({ ...options, fetch: async (url, init) => String(url) === `${RELATED}/r/index.json`
      ? json({ error: 'no-access', message: 'No Pro license.' }, { status }) : table[String(url)]?.(init) ?? new Response('', { status: 404 }) }).load();
    assert.deepEqual(refused.entries, []);
    assert.deepEqual(refused.warnings.map(warning => warning.code), ['WW_REMOTE_INDEX']);
    assert.match(refused.warnings[0].message, new RegExp(`refused the key for @acme \\(${status}\\)`));
    assert.doesNotMatch(refused.warnings[0].message, /team-members|glow|count-up/);
  }
  const offline = await createRemoteIndex({ ...options, fetch: async () => { throw new TypeError('fetch failed'); } }).load();
  assert.deepEqual(offline.entries, [], 'no cached copy is left to fall back to');
});

test('a cached index belongs to its key: another key never reads it', async () => {
  const { make, options } = await setup();
  assert.equal((await make().load()).entries.length, 3);
  await writeCredentials(options.credentialsFile, { '@acme': { ...signedInToAcme['@acme'], token: 'other-token' } });
  const offline = await createRemoteIndex({ ...options, fetch: async () => { throw new TypeError('fetch failed'); } }).load();
  assert.deepEqual(offline.entries, []);
});

test('an index over 1 MiB is skipped with a warning, and so is an index on another origin', async () => {
  const big = { ...remoteIndex(), padding: 'x'.repeat(1024 * 1024) };
  const { make } = await setup({ routes: { [`${RELATED}/r/index.json`]: () => json(big) } });
  const { entries, warnings } = await make().load();
  assert.deepEqual(entries, []);
  assert.deepEqual(warnings.map(warning => warning.code), ['WW_REMOTE_INDEX']);
  assert.equal(warnings[0].severity, 'warning');
  assert.match(warnings[0].message, /related\.example/);

  const other = await setup({ routes: { [`${RELATED}/.well-known/werewolf-registry.json`]: () => json(description('@acme', RELATED, { index: 'https://elsewhere.example/index.json' })) } });
  const result = await other.make().load();
  assert.deepEqual(result.entries, []);
  assert.deepEqual(result.warnings.map(warning => warning.code), ['WW_REMOTE_INDEX']);
  assert.ok(!other.calls.some(call => call.url.includes('elsewhere')));
});

test('a registry without a description or without an index is skipped quietly; plain http is never fetched', async () => {
  const quiet = await setup({ routes: { [`${RELATED}/.well-known/werewolf-registry.json`]: () => json({ schemaVersion: 1, namespace: '@acme', url: `${RELATED}/r/{name}.json` }) } });
  assert.deepEqual(await quiet.make().load(), { entries: [], warnings: [] });
  const missing = await setup({ routes: { [`${RELATED}/.well-known/werewolf-registry.json`]: () => new Response('', { status: 404 }) } });
  assert.deepEqual(await missing.make().load(), { entries: [], warnings: [] });
  const insecure = await setup({ routes: { [`${SITE}/.well-known/werewolf-registry.json`]: () => json({ schemaVersion: 1, namespace: '@werewolf', related: ['http://plain.example', RELATED] }) } });
  const result = await insecure.make().load();
  assert.equal(result.entries.length, 3);
  assert.ok(!insecure.calls.some(call => call.url.startsWith('http://')));
});

test('descriptions come from the disk cache while fresh; a keyed index revalidates with its key and ETag every time and is kept on 304', async () => {
  const { make, calls, options } = await setup();
  await make().load();
  const fetched = calls.length;
  await make().load();
  const again = calls.slice(fetched);
  assert.deepEqual(again.map(call => call.url), [`${RELATED}/r/index.json`], 'a new process reads fresh descriptions from the cache and asks the registry about the index');
  assert.equal(authorization(again[0]), `Bearer ${ACME_KEY}`);
  assert.equal(again[0].init.headers['If-None-Match'], '"v1"');
  const second = await setup();
  const { entries } = await createRemoteIndex({ ...options, fetch: async (url, init) => {
    if (String(url) === `${RELATED}/r/index.json`) return refusedFor(init) ?? new Response(null, { status: 304 });
    return second.table[String(url)]?.(init) ?? new Response('', { status: 404 });
  } }).load();
  assert.equal(entries.length, 3);
});

test('offline with a stale cache uses it with a warning; offline with no cache skips with a warning; a tool never throws', async () => {
  const { make, tick, options } = await setup();
  await make().load();
  tick(2 * 60 * 60 * 1000);
  const offline = async () => { throw new TypeError('fetch failed', { cause: new Error('getaddrinfo ENOTFOUND') }); };
  const stale = await createRemoteIndex({ ...options, fetch: offline }).load();
  assert.equal(stale.entries.length, 3);
  assert.deepEqual([...new Set(stale.warnings.map(warning => warning.code))], ['WW_REMOTE_INDEX_STALE']);

  const empty = await setup({ credentials: null });
  const none = await createRemoteIndex({ ...empty.options, fetch: offline }).load();
  assert.deepEqual(none.entries, []);
  assert.deepEqual(none.warnings.map(warning => warning.code), ['WW_REMOTE_INDEX']);
  assert.match(none.warnings[0].message, /site\.example/);
});

test('the loaded set stays in memory for an hour', async () => {
  const { make, calls, tick } = await setup();
  const remote = make();
  await remote.load();
  const fetched = calls.length;
  await remote.load();
  tick(30 * 60 * 1000);
  await remote.load();
  assert.equal(calls.length, fetched);
});

test('namespace mismatches are skipped with a warning, and the free site namespace is never read from an index', async () => {
  const credentials = { ...signedInToAcme, '@proj': { url: `${PROJECT}/r/{name}.json`, token: 'proj-saved', base: PROJECT } };
  const { make } = await setup({ credentials, routes: {
    [`${PROJECT}/.well-known/werewolf-registry.json`]: () => json(description('@other', PROJECT)),
    [`${RELATED}/r/index.json`]: () => json(remoteIndex(undefined, '@wrong')),
  } });
  const { entries, warnings } = await make().load();
  assert.deepEqual(entries, []);
  assert.deepEqual(warnings.map(warning => warning.code), ['WW_REMOTE_INDEX', 'WW_REMOTE_INDEX']);

  const sneaky = await setup({ routes: { [`${RELATED}/.well-known/werewolf-registry.json`]: () => json(description('@werewolf', RELATED)) } });
  const result = await sneaky.make().load();
  assert.deepEqual(result.entries, []);
  assert.ok(!sneaky.calls.some(call => call.url === `${RELATED}/r/index.json`));
});

test('dropped entries are reported once per registry', async () => {
  const { make } = await setup({ routes: { [`${RELATED}/r/index.json`]: () => json(remoteIndex([screen, { ...effect, kind: 'page' }, motion])) } });
  const { entries, warnings } = await make().load();
  assert.equal(entries.length, 2);
  assert.deepEqual(warnings.map(warning => warning.code), ['WW_REMOTE_INDEX']);
  assert.match(warnings[0].message, /1 entry/);
});

test('WEREWOLF_UI_OFFLINE=1 turns remote indexes off', async () => {
  const { make } = await setup({ env: { WEREWOLF_UI_OFFLINE: '1' } });
  assert.equal(make(), null);
});

test('keyStatus says whether a key is available and how to sign in otherwise', async () => {
  const project = { registries: { '@env': { url: `${PROJECT}/r/{name}.json`, headers: { Authorization: 'Bearer ${ENV_KEY}' } }, '@unset': { url: `${PROJECT}/r/{name}.json`, headers: { Authorization: 'Bearer ${UNSET_KEY}' } } } };
  const credentials = { '@signed': { url: `${SIGNED}/r/{name}.json`, token: 'saved-token', base: SIGNED } };
  const { make } = await setup({ project, credentials, env: { ENV_KEY: 'set' } });
  const remote = make();
  assert.deepEqual(await remote.keyStatus('@signed', SIGNED), { keyAvailable: true, signIn: null });
  assert.deepEqual(await remote.keyStatus('@env', PROJECT), { keyAvailable: false, signIn: `npx werewolf-ui login ${PROJECT}` }, 'an environment variable named in werewolf.json is not a key');
  assert.deepEqual(await remote.keyStatus('@unset', PROJECT), { keyAvailable: false, signIn: `npx werewolf-ui login ${PROJECT}` });
  assert.deepEqual(await remote.keyStatus('@acme', RELATED), { keyAvailable: false, signIn: `npx werewolf-ui login ${RELATED}` });
  assert.deepEqual(await remote.keyStatus('@signed', PROJECT), { keyAvailable: false, signIn: `npx werewolf-ui login ${PROJECT}` }, 'a key saved for another host does not count');
});

test('the cache folder follows WEREWOLF_UI_CACHE_DIR, then the platform cache folder', () => {
  assert.equal(cacheDirectory({ env: { WEREWOLF_UI_CACHE_DIR: '/tmp/ww' } }), '/tmp/ww');
  assert.equal(cacheDirectory({ env: { XDG_CACHE_HOME: '/x' }, platform: 'linux', home: '/h' }), path.join('/x', 'werewolf-ui'));
  assert.equal(cacheDirectory({ env: {}, platform: 'darwin', home: '/h' }), path.join('/h', '.cache', 'werewolf-ui'));
  assert.equal(cacheDirectory({ env: { LOCALAPPDATA: 'C:\\L' }, platform: 'win32', home: 'C:\\h' }), path.join('C:\\L', 'werewolf-ui'));
});
