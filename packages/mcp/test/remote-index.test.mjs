import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRemoteIndex, cacheDirectory } from '../src/remote-index.mjs';
import { writeCredentials } from '../../cli/src/credentials.mjs';
import { remoteIndex, screen, effect, motion } from '../../core/test/fixtures/remote-index.mjs';

const SITE = 'https://site.example';
const RELATED = 'https://related.example/lib';
const PROJECT = 'https://project.example';
const SIGNED = 'https://signed.example/base';
const json = (data, init = {}) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json', ...init.headers }, ...init });
const description = (namespace, base, extra = {}) => ({ schemaVersion: 1, namespace, url: `${base}/r/{name}.json`, index: `${base}/r/index.json`, ...extra });

async function setup({ routes = {}, project, credentials, env = {} } = {}) {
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
    [`${RELATED}/r/index.json`]: () => json(remoteIndex(), { headers: { etag: '"v1"' } }),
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

test('no request carries a key, configured headers or params, and every request has a 3 second timeout', async () => {
  const project = { registries: { '@proj': { url: `${PROJECT}/r/{name}.json`, headers: { Authorization: 'Bearer ${PROJ_KEY}', 'X-Team': 'blue' }, params: { token: 'secret' } } } };
  const credentials = { '@signed': { url: `${SIGNED}/r/{name}.json`, token: 'saved-token', base: SIGNED } };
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
  for (const call of calls) {
    const names = Object.keys(call.init.headers).map(name => name.toLowerCase());
    assert.ok(!names.includes('authorization') && !names.includes('x-team'), call.url);
    assert.ok(!call.url.includes('secret'), call.url);
  }
  assert.ok(timeouts.length >= calls.length && timeouts.every(ms => ms === 3000));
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

test('the disk cache is used while fresh, revalidated with the ETag when stale, and kept on 304', async () => {
  const { make, calls, tick, options } = await setup();
  await make().load();
  const fetched = calls.length;
  await make().load();
  assert.equal(calls.length, fetched, 'a fresh cache answers without a request, even in a new process');
  tick(61 * 60 * 1000);
  let revalidated = false;
  const second = await setup();
  const { entries } = await createRemoteIndex({ ...options, fetch: async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url) === `${RELATED}/r/index.json`) { revalidated = init.headers['If-None-Match'] === '"v1"'; return new Response(null, { status: 304 }); }
    return second.table[String(url)]?.() ?? new Response('', { status: 404 });
  } }).load();
  assert.equal(revalidated, true);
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

  const empty = await setup();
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
  const project = { registries: { '@proj': `${PROJECT}/r/{name}.json`, '@werewolf': `${PROJECT}/r/{name}.json` } };
  const { make } = await setup({ project, routes: {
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
  assert.deepEqual(await remote.keyStatus('@env', PROJECT), { keyAvailable: true, signIn: null });
  assert.deepEqual(await remote.keyStatus('@unset', PROJECT), { keyAvailable: false, signIn: `npx werewolf-ui login ${PROJECT}` });
  assert.deepEqual(await remote.keyStatus('@acme', RELATED), { keyAvailable: false, signIn: `npx werewolf-ui login ${RELATED}` });
});

test('the cache folder follows WEREWOLF_UI_CACHE_DIR, then the platform cache folder', () => {
  assert.equal(cacheDirectory({ env: { WEREWOLF_UI_CACHE_DIR: '/tmp/ww' } }), '/tmp/ww');
  assert.equal(cacheDirectory({ env: { XDG_CACHE_HOME: '/x' }, platform: 'linux', home: '/h' }), path.join('/x', 'werewolf-ui'));
  assert.equal(cacheDirectory({ env: {}, platform: 'darwin', home: '/h' }), path.join('/h', '.cache', 'werewolf-ui'));
  assert.equal(cacheDirectory({ env: { LOCALAPPDATA: 'C:\\L' }, platform: 'win32', home: 'C:\\h' }), path.join('C:\\L', 'werewolf-ui'));
});
