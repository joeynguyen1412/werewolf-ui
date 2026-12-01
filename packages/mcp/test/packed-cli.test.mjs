import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/client/stdio';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

test('installed tarball serves eight offline tools without consumer writes or execution', { timeout: 60000 }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-packed-mcp-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const [packed] = JSON.parse((await execute(npm, ['pack', '--json', '--ignore-scripts', '--workspace', 'werewolf-ui', '--pack-destination', root], { cwd: repo, timeout: 20000 })).stdout);
  const consumer = path.join(root, 'consumer with spaces');
  await fs.mkdir(consumer);
  await fs.writeFile(path.join(consumer, 'package.json'), '{"name":"mcp-consumer","private":true}');
  await execute(npm, ['install', path.join(root, packed.filename), '--engine-strict', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: consumer, timeout: 20000 });
  const binary = path.join(consumer, 'node_modules/werewolf-ui/dist/cli.mjs');
  const source = 'throw new Error("source must never execute"); const App = () => <div className="p-4" />;\n';
  await fs.writeFile(path.join(consumer, 'App.tsx'), source);
  await fs.writeFile(path.join(consumer, 'config.mjs'), 'throw new Error("config must never execute");');
  const before = await fs.readdir(consumer);
  const transport = new StdioClientTransport({ command: process.execPath, args: [binary, 'mcp', '--json', '--yes'], cwd: consumer, stderr: 'pipe', env: { ...getDefaultEnvironment(), WEREWOLF_UI_OFFLINE: '1' } });
  const client = new Client({ name: 'werewolf-packed-test', version: '1' });
  t.after(() => client.close());
  let stderr = '';
  transport.stderr.on('data', chunk => { stderr += chunk; });
  await client.connect(transport, { timeout: 10000 });
  const { tools } = await client.listTools({}, { timeout: 10000 });
  assert.deepEqual(tools.map(tool => tool.name).sort(), ['check_page', 'generate_theme', 'get_component', 'get_skill_file', 'lint', 'list_components', 'operate_page', 'search']);
  // The page check needs a browser library the consumer has not installed, and never leaves this computer.
  const remote = await client.callTool({ name: 'check_page', arguments: { url: 'https://example.com/' } }, undefined, { timeout: 10000 });
  assert.equal(remote.structuredContent.diagnostics[0].code, 'WW_URL');
  const local = await client.callTool({ name: 'check_page', arguments: { url: 'http://localhost:9/' } }, undefined, { timeout: 30000 });
  assert.ok(['WW_BROWSER', 'WW_PAGE'].includes(local.structuredContent.diagnostics[0].code), JSON.stringify(local.structuredContent));
  const operateRemote = await client.callTool({ name: 'operate_page', arguments: { url: 'https://example.com/' } }, undefined, { timeout: 10000 });
  assert.equal(operateRemote.structuredContent.diagnostics[0].code, 'WW_URL');
  for (const [name, args] of [['list_components', {}], ['search', { query: 'button' }], ['get_component', { name: 'button' }], ['get_skill_file', {}], ['generate_theme', { seed: {} }], ['lint', { paths: ['App.tsx'] }]]) {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 10000 });
    assert.equal(result.structuredContent.ok, true, JSON.stringify(result));
    if (name === 'lint') {
      assert.deepEqual(result.structuredContent.data.checkedFiles, ['App.tsx']);
      assert.ok(result.structuredContent.data.diagnostics.some(d => d.code === 'WW_SPACING'));
    }
  }
  assert.equal(stderr, '');
  assert.equal(await fs.readFile(path.join(consumer, 'App.tsx'), 'utf8'), source);
  assert.deepEqual(await fs.readdir(consumer), before);
  assert.equal(JSON.parse(await fs.readFile(path.join(consumer, 'node_modules/werewolf-ui/package.json'), 'utf8')).dependencies, undefined);
});
