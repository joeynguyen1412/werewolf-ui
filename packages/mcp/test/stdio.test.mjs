import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/client/stdio';

const entry = fileURLToPath(new URL('../../cli/dist/cli.mjs', import.meta.url));
const initialize = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'werewolf-test', version: '1' } } };
async function root(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-stdio-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return directory;
}
function processFixture(t, args) {
  const child = spawn(process.execPath, [entry, ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
  child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
  const closed = once(child, 'close');
  const deadline = setTimeout(() => child.kill('SIGKILL'), 10000);
  t.after(() => { clearTimeout(deadline); if (child.exitCode === null) child.kill('SIGKILL'); });
  return { child, closed, output: () => ({ stdout, stderr }) };
}
for (const flags of [[], ['--json', '--yes']]) {
  test(`EOF flushes initialize response with flags ${flags.join(' ')}`, { timeout: 15000 }, async t => {
    const p = processFixture(t, ['mcp', '--cwd', await root(t), ...flags]);
    p.child.stdin.end(JSON.stringify(initialize) + '\n');
    const [code, signal] = await p.closed;
    assert.equal(signal, null);
    assert.equal(code, 0, p.output().stderr);
    assert.equal(p.output().stderr, '');
    const messages = p.output().stdout.trim().split('\n').map(JSON.parse);
    assert.ok(messages.some(message => message.id === 1 && message.result));
    assert.ok(messages.every(message => message.jsonrpc === '2.0'));
  });
}
test('bundled CLI initializes SDK client, lists eight tools and executes them successfully', { timeout: 30000 }, async t => {
  const directory = await root(t);
  await fs.writeFile(path.join(directory, 'App.tsx'), 'const App = () => <div className="p-4" />;');
  const transport = new StdioClientTransport({ command: process.execPath, args: [entry, 'mcp', '--cwd', directory, '--json'], stderr: 'pipe', env: { ...getDefaultEnvironment(), WEREWOLF_UI_OFFLINE: '1' } });
  const client = new Client({ name: 'werewolf-integration', version: '1' });
  t.after(() => client.close());
  let errors = '';
  transport.stderr.on('data', chunk => { errors += chunk; });
  await client.connect(transport, { timeout: 10000 });
  assert.ok(client.getServerVersion());
  const { tools } = await client.listTools({}, { timeout: 10000 });
  assert.deepEqual(tools.map(tool => tool.name).sort(), ['check_page', 'generate_theme', 'get_component', 'get_skill_file', 'lint', 'list_components', 'operate_page', 'search']);
  for (const [name, args] of [['list_components', {}], ['search', { query: 'button' }], ['get_component', { name: 'button' }], ['get_skill_file', { path: 'references/type.md' }],
    ['generate_theme', { seed: {} }], ['lint', { paths: ['App.tsx'] }], ['lint', { files: [{ path: '../display.tsx', content: '' }] }]]) {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 10000 });
    assert.equal(result.isError, undefined, JSON.stringify(result));
    assert.equal(result.structuredContent.ok, true);
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  }
  const rejected = await client.callTool({ name: 'lint', arguments: { paths: ['../escape.tsx'] } }, undefined, { timeout: 10000 });
  assert.equal(rejected.structuredContent.diagnostics[0].code, 'WW_PATH');
  // The page check never leaves this computer.
  const remote = await client.callTool({ name: 'check_page', arguments: { url: 'https://example.com/' } }, undefined, { timeout: 10000 });
  assert.equal(remote.structuredContent.diagnostics[0].code, 'WW_URL');
  const operateRemote = await client.callTool({ name: 'operate_page', arguments: { url: 'https://example.com/' } }, undefined, { timeout: 10000 });
  assert.equal(operateRemote.structuredContent.diagnostics[0].code, 'WW_URL');
  assert.equal(errors, '');
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  test(`${signal} closes an initialized process cleanly`, { timeout: 15000 }, async t => {
    const p = processFixture(t, ['mcp', '--cwd', await root(t)]);
    p.child.stdin.write(JSON.stringify(initialize) + '\n');
    while (!p.output().stdout.includes('"id":1')) await once(p.child.stdout, 'data');
    p.child.kill(signal);
    const [code, exitSignal] = await p.closed;
    assert.equal(exitSignal, null);
    assert.equal(code, 0, p.output().stderr);
  });
}
for (const input of ['{broken}\n', '{"jsonrpc":"2.0","method":3}\n', Buffer.from([0xff, 10])]) {
  test('broken input closes with a bounded stderr diagnostic', { timeout: 15000 }, async t => {
    const p = processFixture(t, ['mcp', '--cwd', await root(t), '--json']);
    p.child.stdin.write(input);
    const [code, signal] = await p.closed;
    assert.equal(signal, null);
    assert.equal(code, 1);
    assert.equal(p.output().stdout, '');
    assert.match(p.output().stderr, /WW_PROTOCOL/);
    assert.doesNotMatch(p.output().stderr, /\n\s+at /);
  });
}

test('EOF rejects an incomplete protocol frame', { timeout: 15000 }, async t => {
  const p = processFixture(t, ['mcp', '--cwd', await root(t)]);
  p.child.stdin.end('{"jsonrpc":"2.0"');
  const [code, signal] = await p.closed;
  assert.equal(signal, null);
  assert.equal(code, 1);
  assert.equal(p.output().stdout, '');
  assert.match(p.output().stderr, /WW_PROTOCOL/);
});

test('the bundled CLI reads remote indexes unless WEREWOLF_UI_OFFLINE=1, and says so in the tool annotations', { timeout: 30000 }, async t => {
  const directory = await root(t);
  const hints = async env => {
    const transport = new StdioClientTransport({ command: process.execPath, args: [entry, 'mcp', '--cwd', directory], stderr: 'pipe', env: { ...getDefaultEnvironment(), ...env } });
    const client = new Client({ name: 'werewolf-annotations', version: '1' });
    t.after(() => client.close());
    await client.connect(transport, { timeout: 10000 });
    // Listing tools reads nothing remote.
    const { tools } = await client.listTools({}, { timeout: 10000 });
    return Object.fromEntries(tools.map(tool => [tool.name, tool.annotations.openWorldHint]).sort());
  };
  assert.deepEqual(await hints({}), { check_page: false, generate_theme: false, get_component: true, get_skill_file: false, lint: false, list_components: true, operate_page: false, search: true });
  assert.deepEqual(await hints({ WEREWOLF_UI_OFFLINE: '1' }), { check_page: false, generate_theme: false, get_component: false, get_skill_file: false, lint: false, list_components: false, operate_page: false, search: false });
});
