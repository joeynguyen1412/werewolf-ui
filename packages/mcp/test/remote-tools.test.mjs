import test from 'node:test';
import assert from 'node:assert/strict';
import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import Ajv from 'ajv/dist/2020.js';
import { createCore } from '../../core/src/index.mjs';
import { normalizeIndex } from '../../core/src/registry-index.mjs';
import { createServer, toolHandlers } from '../src/server.mjs';
import { remoteIndex, source } from '../../core/test/fixtures/remote-index.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const entries = normalizeIndex(remoteIndex(), { namespace: '@acme', ...source }).entries;
const stale = { code: 'WW_REMOTE_INDEX_STALE', severity: 'warning', message: 'Could not reach https://registry.example; its entries come from a copy older than an hour.', suggestions: [], fix: null };

function stubRemote({ warnings = [], keys = {}, fail = false } = {}) {
  const calls = { load: 0, keyStatus: [] };
  return { calls, remote: {
    async load() { calls.load++; if (fail) throw new Error('boom'); return { entries, warnings }; },
    async keyStatus(namespace, base) { calls.keyStatus.push([namespace, base]); return keys[namespace] ? { keyAvailable: true, signIn: null } : { keyAvailable: false, signIn: `npx werewolf-ui login ${base}` }; },
  } };
}

const data = result => { assert.equal(result.structuredContent.ok, true, JSON.stringify(result.structuredContent.diagnostics)); return result.structuredContent.data; };

test('list_components and search add remote entries marked with namespace, kind, access and source', async () => {
  const handlers = toolHandlers({ core, projectRoot: '/never-read', remote: stubRemote().remote });
  const effects = data(await handlers.list_components({ category: 'effect' }));
  assert.deepEqual(effects.items.map(item => [item.name, item.namespace, item.kind, item.access]), [['@acme/glow', '@acme', 'effect', 'key']]);
  assert.equal(effects.items[0].source.trust, 'untrusted');
  assert.equal(effects.warnings, undefined, 'no warnings field without warnings');

  const found = data(await handlers.search({ query: 'invite people' }));
  assert.equal(found.items[0].name, '@acme/team-members');
  for (const [kind, query, name] of [['screen', 'team', '@acme/team-members'], ['effect', 'glow', '@acme/glow'], ['motion', 'count', '@acme/count-up']]) {
    assert.deepEqual(data(await handlers.search({ query, kind })).items.map(item => item.name), [name], kind);
  }
  assert.ok(data(await handlers.search({ query: 'glow', kind: 'component' })).items.every(item => !item.namespace));
});

test('remote warnings ride in data.warnings, and the envelope stays a success', async () => {
  const handlers = toolHandlers({ core, projectRoot: '/never-read', remote: stubRemote({ warnings: [stale] }).remote });
  const result = await handlers.search({ query: 'glow' });
  assert.deepEqual(result.structuredContent.diagnostics, []);
  assert.deepEqual(data(result).warnings, [stale]);
});

test('a remote loader that throws never fails a tool', async () => {
  const handlers = toolHandlers({ core, projectRoot: '/never-read', remote: stubRemote({ fail: true }).remote });
  const listed = data(await handlers.list_components({}));
  assert.deepEqual(listed.items, core.listComponents({}).items);
  assert.deepEqual(listed.warnings.map(warning => warning.code), ['WW_REMOTE_INDEX']);
  assert.equal(data(await handlers.get_component({ name: 'button' })).spec.name, 'button');
});

test('get_component on a remote entry returns metadata, usage and the install command, never source', async () => {
  const { remote, calls } = stubRemote();
  const handlers = toolHandlers({ core, projectRoot: '/never-read', remote });
  const entry = data(await handlers.get_component({ name: '@acme/team-members' }));
  assert.equal(entry.title, 'Team members');
  assert.equal(entry.kind, 'screen');
  assert.deepEqual(entry.recipe, entries[0].recipe);
  assert.deepEqual(entry.usage, entries[0].usage);
  assert.deepEqual(entry.preview, entries[0].preview);
  assert.equal(entry.installCommand, 'npx werewolf-ui add @acme/settings');
  assert.equal(entry.keyAvailable, false);
  assert.equal(entry.signIn, `npx werewolf-ui login ${source.registry}`);
  assert.deepEqual(entry.source, entries[0].source);
  assert.equal(entry.files, undefined);
  assert.equal(entry.dataVersion, core.dataVersion);
  assert.deepEqual(calls.keyStatus, [['@acme', source.registry]]);

  const signedIn = toolHandlers({ core, projectRoot: '/never-read', remote: stubRemote({ keys: { '@acme': true } }).remote });
  const effect = data(await signedIn.get_component({ name: '@acme/glow' }));
  assert.equal(effect.keyAvailable, true);
  assert.equal(effect.signIn, null);
  assert.equal(effect.appliesTo, 'attribute');
  assert.equal(effect.reducedMotion, 'The glow holds still.');
});

test('an unknown remote name fails with WW_COMPONENT and close suggestions', async () => {
  const handlers = toolHandlers({ core, projectRoot: '/never-read', remote: stubRemote().remote });
  const missing = await handlers.get_component({ name: '@acme/glo' });
  assert.equal(missing.structuredContent.diagnostics[0].code, 'WW_COMPONENT');
  assert.ok(missing.structuredContent.diagnostics[0].suggestions.includes('@acme/glow'));
  const offline = toolHandlers({ core, projectRoot: '/never-read' });
  const none = await offline.get_component({ name: '@acme/glow' });
  assert.equal(none.structuredContent.diagnostics[0].code, 'WW_COMPONENT');
});

test('without a remote loader every catalog page matches core, and the cursor records platform web', async () => {
  const handlers = toolHandlers({ core, projectRoot: '/never-read' });
  for (const [actual, expected] of [
    [data(await handlers.list_components({ limit: 50 })), core.listComponents({ limit: 50 })],
    [data(await handlers.search({ query: 'button' })), core.search({ query: 'button' })],
  ]) {
    const { nextCursor, ...rest } = actual;
    const { nextCursor: coreCursor, ...coreRest } = expected;
    assert.deepEqual(rest, coreRest);
    if (coreCursor === null) assert.equal(nextCursor, null);
    else assert.equal(JSON.parse(JSON.parse(Buffer.from(nextCursor, 'base64url').toString('utf8')).filters).platform, 'web');
  }
});

async function connect(t, remote) {
  const server = createServer({ core, projectRoot: '/never-read', remote });
  const client = new Client({ name: 'werewolf-test', version: '1' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  t.after(async () => { await client.close(); await server.close(); });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return client;
}

test('the catalog tools advertise an open world only while remote indexes are on, and remote results match the advertised schemas', { timeout: 10000 }, async t => {
  const online = await connect(t, stubRemote({ warnings: [stale] }).remote);
  const { tools } = await online.listTools();
  const ajv = new Ajv({ strict: false });
  for (const tool of tools) {
    assert.equal(tool.annotations.openWorldHint, ['list_components', 'search', 'get_component'].includes(tool.name), tool.name);
    assert.equal(tool.annotations.readOnlyHint, tool.name !== 'operate_page');
  }
  for (const [name, args] of [['list_components', { category: 'screen' }], ['search', { query: 'glow' }], ['get_component', { name: '@acme/glow' }], ['get_component', { name: '@acme/team-members' }]]) {
    const result = await online.callTool({ name, arguments: args });
    assert.equal(result.structuredContent.ok, true, JSON.stringify(result));
    const validate = ajv.compile(tools.find(tool => tool.name === name).outputSchema);
    assert.equal(validate(result.structuredContent), true, JSON.stringify(validate.errors));
  }
  const offline = await connect(t);
  for (const tool of (await offline.listTools()).tools) assert.equal(tool.annotations.openWorldHint, false, tool.name);
});
