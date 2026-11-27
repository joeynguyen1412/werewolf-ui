import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import Ajv from 'ajv/dist/2020.js';
import { z } from 'zod';
import { createCore } from '../../core/src/index.mjs';
import { createServer, toolHandlers } from '../src/server.mjs';
import { inputSchemas, outputSchemas } from '../src/schemas.mjs';
import { fakeChromium } from '../../cli/test/helpers/fake-browser.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const validInputs = { list_components: {}, search: { query: 'button' }, get_component: { name: 'button' }, get_skill_file: {},
  generate_theme: { seed: {} }, lint: { files: [{ path: 'App.tsx', content: 'const App = () => <div className="p-4" />;' }] },
  check_page: { url: 'http://localhost:3000/' }, operate_page: { url: 'http://localhost:3000/' } };
const ajv = new Ajv({ strict: false });

async function connection(t, { unreleased = false } = {}) {
  const server = createServer({ core, projectRoot: '/never-read', browser: { chromium: fakeChromium(), env: {} }, unreleased });
  const client = new Client({ name: 'werewolf-test', version: '1' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  t.after(async () => { await client.close(); await server.close(); });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return client;
}

test('the published server advertises seven read-only tools and refuses operate_page', { timeout: 10000 }, async t => {
  const client = await connection(t);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), Object.keys(validInputs).filter(name => name !== 'operate_page').sort());
  for (const tool of tools) assert.equal(tool.annotations.readOnlyHint, true, tool.name);
  await assert.rejects(client.callTool({ name: 'operate_page', arguments: validInputs.operate_page }), /Unknown Werewolf tool/);
});

test('with unreleased tools the SDK advertises exactly eight tools, all read-only but operate_page, with valid input and output schemas', { timeout: 10000 }, async t => {
  const client = await connection(t, { unreleased: true });
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), Object.keys(validInputs).sort());
  for (const tool of tools) {
    const reads = tool.name !== 'operate_page';
    assert.deepEqual(tool.annotations, { readOnlyHint: reads, destructiveHint: false, idempotentHint: reads, openWorldHint: false });
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.outputSchema.type, 'object');
    const validate = ajv.compile(tool.outputSchema);
    const result = await client.callTool({ name: tool.name, arguments: validInputs[tool.name] });
    assert.equal(result.structuredContent.ok, true, JSON.stringify(result));
    assert.equal(validate(result.structuredContent), true, JSON.stringify(validate.errors));
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
    const invalid = await client.callTool({ name: tool.name, arguments: { ...validInputs[tool.name], unknown: true } });
    assert.equal(invalid.isError, true);
    assert.equal(invalid.structuredContent.diagnostics[0].code, 'WW_ARGUMENT');
    assert.equal(validate(invalid.structuredContent), true, JSON.stringify(validate.errors));
  }
});

test('serialized schemas reject inconsistent envelopes and mutually exclusive lint inputs', () => {
  const output = ajv.compile(z.toJSONSchema(outputSchemas.lint));
  assert.equal(output({ schemaVersion: 1, dataVersion: core.dataVersion, ok: true, data: null, diagnostics: [] }), false);
  assert.equal(output({ schemaVersion: 1, dataVersion: core.dataVersion, ok: false, data: null, diagnostics: [] }), false);
  const input = ajv.compile(z.toJSONSchema(inputSchemas.lint));
  assert.equal(input({ files: [], paths: ['App.tsx'] }), false);
  assert.equal(input({}), false);
});

test('SDK calls preserve stable operational diagnostics', { timeout: 10000 }, async t => {
  const client = await connection(t);
  for (const [name, args, code] of [
    ['get_component', { name: 'missing' }, 'WW_COMPONENT'],
    ['generate_theme', { seed: { accent: 'bad' } }, 'WW_SEED'],
    ['list_components', { cursor: 'stale' }, 'WW_CURSOR'],
    ['lint', { paths: ['App.tsx'] }, 'WW_PATH'],
    ['lint', { files: [], paths: ['App.tsx'] }, 'WW_ARGUMENT'],
  ]) {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent.diagnostics[0].code, code);
    assert.equal(outputSchemas[name].safeParse(result.structuredContent).success, true);
  }
});

test('operational failures and invalid adapter results do not leak internal details', async () => {
  for (const operation of [() => { throw new Error('/private/location: secret stack'); }, () => ({ invalid: true })]) {
    const handlers = toolHandlers({ core: { ...core, listComponents: operation } });
    const result = await handlers.list_components({});
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent.diagnostics[0].code, 'WW_INTERNAL');
    assert.doesNotMatch(result.content[0].text, /private|secret|stack/);
  }
});

test('retained notices include the exact installed licenses', async () => {
  const notices = await readFile(new URL('../THIRD-PARTY-NOTICES.txt', import.meta.url), 'utf8');
  for (const name of ['@modelcontextprotocol/server', '@modelcontextprotocol/client', '@modelcontextprotocol/core', 'zod']) {
    const license = await readFile(new URL(`../../../node_modules/${name}/LICENSE`, import.meta.url), 'utf8');
    assert.ok(notices.includes(license), `Missing complete license for ${name}`);
  }
});
