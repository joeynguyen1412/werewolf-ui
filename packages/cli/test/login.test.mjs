import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { credentialsPath, readCredentials } from '../src/credentials.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const BASE = 'https://registry.example/acme';
const DISCOVERY = {
  schemaVersion: 1, namespace: '@acme', url: `${BASE}/r/{name}.json`, tokenEnv: 'ACME_KEY',
  deviceAuthorization: { deviceCodeUrl: `${BASE}/api/cli/device/code`, tokenUrl: `${BASE}/api/cli/device/token` },
  revocationUrl: `${BASE}/api/cli/revoke`,
};
const ITEM = { name: 'card-grid', type: 'registry:block', files: [{ path: 'card-grid.tsx', type: 'registry:block', target: 'components/blocks/card-grid.tsx', content: 'export const CardGrid = () => null\n' }] };

/** A registry that answers pending, then slow_down, then approves. */
function fakeServer({ discovery = DISCOVERY, outcomes = ['authorization_pending', 'slow_down', 'approve'] } = {}) {
  const calls = [];
  const queue = [...outcomes];
  const fetch = async (url, init = {}) => {
    const href = String(url);
    const body = init.body ? Object.fromEntries(new URLSearchParams(init.body)) : null;
    calls.push({ url: href, method: init.method ?? 'GET', body, headers: init.headers ?? {} });
    if (href === `${BASE}/.well-known/werewolf-registry.json`) return discovery ? Response.json(discovery) : new Response('', { status: 404 });
    if (href === DISCOVERY.deviceAuthorization.deviceCodeUrl) {
      assert.equal(body.client_id, 'werewolf-ui');
      return Response.json({ device_code: 'dev-1', user_code: 'BCDF-GHJK', verification_uri: `${BASE}/device`, verification_uri_complete: `${BASE}/device?code=BCDF-GHJK`, expires_in: 600, interval: 5 });
    }
    if (href === DISCOVERY.deviceAuthorization.tokenUrl) {
      assert.equal(body.grant_type, 'urn:ietf:params:oauth:grant-type:device_code');
      assert.equal(body.device_code, 'dev-1');
      const outcome = queue.shift();
      if (outcome === 'approve') return Response.json({ access_token: 'tok-1', token_type: 'Bearer', email: 'buyer@example.com' });
      return Response.json({ error: outcome }, { status: 400 });
    }
    if (href === DISCOVERY.revocationUrl) return new Response(null, { status: 204 });
    if (href === `${BASE}/r/card-grid.json`) return init.headers?.Authorization === 'Bearer tok-1' ? Response.json(ITEM) : Response.json({ error: 'no-key' }, { status: 401 });
    return new Response('', { status: 404 });
  };
  return { fetch, calls };
}

async function setup(t, { init = true } = {}) {
  const app = await consumer(t);
  const config = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf credentials '));
  t.after(() => fs.rm(config, { recursive: true, force: true }));
  const stderr = [];
  const slept = [];
  const io = { cwd: app.root, core, isTTY: false, env: { WEREWOLF_UI_CONFIG_DIR: config }, stderr: { write: text => stderr.push(text) },
    sleep: async ms => { slept.push(ms); }, installDependencies: async () => ({ installed: [] }) };
  if (init) assert.equal((await runCli(['init', '--yes'], io)).exitCode, 0);
  return { app, io, stderr, slept, file: credentialsPath({ env: io.env }) };
}

test('login runs the device flow, saves the key privately and adds the registry to werewolf.json', async t => {
  const { app, io, stderr, slept, file } = await setup(t);
  const server = fakeServer();
  io.fetch = server.fetch;
  const { exitCode, result } = await runCli(['login', `${BASE}/`, '--json'], io);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.equal(result.data.namespace, '@acme');
  assert.equal(result.data.email, 'buyer@example.com');
  assert.deepEqual(result.data.changedFiles, ['werewolf.json']);
  assert.match(stderr.join(''), /Open https:\/\/registry\.example\/acme\/device and confirm the code BCDF-GHJK\./);
  assert.deepEqual(slept, [5000, 5000, 10000]);
  const saved = await readCredentials(file);
  assert.equal(saved['@acme'].token, 'tok-1');
  assert.equal(saved['@acme'].url, DISCOVERY.url);
  if (process.platform !== 'win32') assert.equal((await fs.stat(file)).mode & 0o777, 0o600);
  assert.deepEqual(JSON.parse(await app.read('werewolf.json')).registries,
    { '@acme': { url: DISCOVERY.url, headers: { Authorization: 'Bearer ${ACME_KEY}' } } });
  assert.doesNotMatch(await app.read('werewolf.json'), /tok-1/);
  assert.equal((await runCli(['init', '--yes'], io)).exitCode, 0, 'init accepts werewolf.json with registries');

  // ACME_KEY is unset here, so add falls back to the saved login for the same URL.
  const added = await runCli(['add', '@acme/card-grid', '--yes', '--json'], io);
  assert.equal(added.exitCode, 0, JSON.stringify(added.result));
  assert.ok(await app.read('src/components/blocks/card-grid.tsx'));

  // A second login without arguments finds the registry in werewolf.json and changes no file.
  const again = await runCli(['login', '--json'], { ...io, fetch: fakeServer({ outcomes: ['approve'] }).fetch });
  assert.equal(again.exitCode, 0, JSON.stringify(again.result));
  assert.deepEqual(again.result.data.changedFiles, []);
});

test('login outside an app saves the key only and says so', async t => {
  const { io, file } = await setup(t, { init: false });
  io.fetch = fakeServer({ outcomes: ['approve'] }).fetch;
  const { exitCode, result } = await runCli(['login', BASE, '--json'], io);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.match(result.data.hints[0], /saved on this computer only/);
  assert.ok((await readCredentials(file))['@acme']);
});

test('login failures: declined, expired, foreign endpoints, no discovery, nothing to sign in to', async t => {
  const { io, file } = await setup(t);
  const run = async (argv, extra) => (await runCli([...argv, '--json'], { ...io, ...extra })).result.diagnostics[0]?.code;
  assert.equal(await run(['login', BASE], { fetch: fakeServer({ outcomes: ['access_denied'] }).fetch }), 'WW_LOGIN');
  assert.equal(await run(['login', BASE], { fetch: fakeServer({ outcomes: ['expired_token'] }).fetch }), 'WW_LOGIN');
  const foreign = { ...DISCOVERY, deviceAuthorization: { ...DISCOVERY.deviceAuthorization, tokenUrl: 'https://evil.example/token' } };
  assert.equal(await run(['login', BASE], { fetch: fakeServer({ discovery: foreign }).fetch }), 'WW_LOGIN');
  assert.equal(await run(['login', BASE], { fetch: fakeServer({ discovery: { ...DISCOVERY, url: 'https://evil.example/r/{name}.json' } }).fetch }), 'WW_LOGIN');
  assert.equal(await run(['login', BASE], { fetch: fakeServer({ discovery: null }).fetch }), 'WW_LOGIN');
  assert.equal(await run(['login', 'http://registry.example/acme'], {}), 'WW_PROJECT_CONFIG');
  assert.equal(await run(['login'], {}), 'WW_ARGUMENT');
  assert.equal(await run(['login', BASE, BASE], {}), 'WW_ARGUMENT');
  assert.deepEqual(await readCredentials(file), {});
});

test('logout revokes the key at the registry and removes it', async t => {
  const { io, file } = await setup(t);
  const server = fakeServer({ outcomes: ['approve'] });
  io.fetch = server.fetch;
  assert.equal((await runCli(['login', BASE], io)).exitCode, 0);
  const { exitCode, result } = await runCli(['logout', '--json'], io);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.deepEqual([result.data.namespace, result.data.removed, result.data.revoked], ['@acme', true, true]);
  const revoke = server.calls.find(call => call.url === DISCOVERY.revocationUrl);
  assert.equal(revoke.headers.Authorization, 'Bearer tok-1');
  assert.deepEqual(await readCredentials(file), {});
  const offline = await runCli(['logout', '@acme', '--json'], io);
  assert.equal(offline.result.data.removed, false);
});
