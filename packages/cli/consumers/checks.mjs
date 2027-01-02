import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSeedDocument } from '@werewolf-ui/tokens/seed';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/client/stdio';
import { repository } from './packed.mjs';

async function success(app, args) {
  const response = await app.cli(args);
  assert.equal(response.exitCode, 0, JSON.stringify(response));
  assert.equal(response.result.ok, true);
  return response.result;
}

export async function verifyInstall(app, packed) {
  const installed = path.join(app.root, 'node_modules/werewolf-ui');
  const metadata = JSON.parse(await fs.readFile(path.join(installed, 'package.json'), 'utf8'));
  assert.equal(metadata.version, packed.metadata.version);
  assert.equal(metadata.dependencies, undefined);
  for (const { path: file } of packed.metadata.files) {
    const actual = await fs.readFile(path.join(installed, file));
    assert.equal(createHash('sha256').update(actual).digest('hex'), packed.fileHashes[file], `Exact packed bytes: ${file}`);
    assert.ok(!actual.includes(Buffer.from(repository)), `Checkout path in ${file}`);
  }
  assert.equal((await success(app, ['--version'])).data.version, metadata.version);
}

export async function verifyLifecycle(app) {
  await success(app, ['init']);
  await success(app, ['add', 'button', 'input']);
  await success(app, ['theme', '--accent', '#7c5cff', '--gray-tint', '0.25', '--radius-base', '6px']);
  const seed = await app.read('tokens/seed.json');
  const css = await app.read('styles/werewolf.css');
  assert.equal(parseSeedDocument(JSON.parse(seed)).accent, '#7c5cff');
  const added = await success(app, ['add', 'dialog']);
  assert.ok(added.data.changedFiles.includes('src/components/ui/dialog.tsx'));
  assert.ok((await success(app, ['add', 'agent-bridge'])).data.changedFiles.includes('src/lib/agent-bridge.ts'));
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(await app.read('styles/werewolf.css'), css);
  await success(app, ['tokens', 'build', '--platform', 'web', '--out', 'exported-tokens']);
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(await app.read('styles/werewolf.css'), css);
  assert.deepEqual((await success(app, ['init'])).data.changedFiles, []);
  assert.deepEqual((await success(app, ['add', 'button', 'input', 'dialog', 'agent-bridge'])).data.changedFiles, []);
  const original = await app.read('src/components/ui/button.tsx');
  const edited = original + '\n// Consumer-owned edit\n';
  await app.write('src/components/ui/button.tsx', edited);
  const conflict = await app.cli(['add', 'button']);
  assert.equal(conflict.exitCode, 1);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/components/ui/button.tsx'), edited);
  await success(app, ['add', 'input']);
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(await app.read('styles/werewolf.css'), css);
  assert.equal(JSON.parse(await app.read('package.json')).dependencies.cn, '0.4.0');
}

export async function verifyLint(app) {
  const file = 'src/Bad.tsx';
  const broken = '\uFEFF// 😀 preserve unrelated bytes\r\nexport const Bad = () => <div className="text-text-primry" style={{color:"#123456"}} />;\r\n';
  await app.write(file, broken);
  const lint = await app.cli(['lint', file]);
  assert.equal(lint.exitCode, 1);
  assert.deepEqual(lint.result.diagnostics.map(item => item.code), ['WW_TOKEN_UNKNOWN', 'WW_COLOR_LITERAL']);
  assert.equal(await app.read(file), broken);
  const fixed = await app.cli(['lint', file, '--fix']);
  assert.equal(fixed.exitCode, 1);
  assert.deepEqual(fixed.result.data.changedFiles, [file]);
  assert.deepEqual(fixed.result.diagnostics.map(item => item.code), ['WW_COLOR_LITERAL']);
  assert.equal(await app.read(file), broken.replace('text-text-primry', 'text-text-primary'));
  assert.deepEqual((await app.cli(['lint', file, '--fix'])).result.data.changedFiles, []);
  await app.write(file, 'export const Bad = () => <div className="text-text-primary" />;\n');
  await success(app, ['lint', file]);
}

export async function verifyMcp(app, version) {
  const seed = await app.read('tokens/seed.json');
  const css = await app.read('styles/werewolf.css');
  const source = await app.read('src/Bad.tsx');
  const transport = new StdioClientTransport({ command: process.execPath, args: [app.binary, 'mcp', '--cwd', app.root], cwd: app.root, stderr: 'pipe', env: { ...getDefaultEnvironment(), WEREWOLF_UI_OFFLINE: '1' } });
  const client = new Client({ name: 'werewolf-release-consumer', version: '1' });
  let stderr = '';
  transport.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-8192); });
  try {
    await client.connect(transport, { timeout: 10000 });
    const names = ['list_components', 'search', 'get_component', 'get_skill_file', 'generate_theme', 'lint', 'check_page', 'operate_page'];
    assert.deepEqual((await client.listTools({}, { timeout: 10000 })).tools.map(tool => tool.name).sort(), names.toSorted());
    for (const [name, args] of [['list_components', {}], ['search', { query: 'button' }], ['get_component', { name: 'dialog' }], ['get_skill_file', {}], ['generate_theme', { seed: { accent: '#7c5cff' } }], ['lint', { paths: ['src/Bad.tsx'] }]]) {
      const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 10000 });
      assert.equal(result.structuredContent.ok, true, JSON.stringify(result));
      assert.equal(result.structuredContent.dataVersion, version);
    }
    // The page check needs no browser to refuse a page that is not on this computer.
    const remote = await client.callTool({ name: 'check_page', arguments: { url: 'https://example.com/' } }, undefined, { timeout: 10000 });
    assert.equal(remote.structuredContent.diagnostics[0].code, 'WW_URL');
    const operateRemote = await client.callTool({ name: 'operate_page', arguments: { url: 'https://example.com/' } }, undefined, { timeout: 10000 });
    assert.equal(operateRemote.structuredContent.diagnostics[0].code, 'WW_URL');
  } finally { await client.close(); }
  assert.equal(stderr, '');
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(await app.read('styles/werewolf.css'), css);
  assert.equal(await app.read('src/Bad.tsx'), source);
}
