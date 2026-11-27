import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/client/stdio';
import Ajv from 'ajv/dist/2020.js';
import { z } from 'zod';
import postcss from 'postcss';
import { createCore } from '../../core/src/index.mjs';
import { toolHandlers, UNRELEASED_TOOLS } from '../src/server.mjs';
import { inputSchemas, outputSchemas } from '../src/schemas.mjs';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const sourceCases = {
  clean: 'export const App = () => <div className="p-md text-text-primary" />;\n',
  errors: '\uFEFF// 😀 keep #fff\r\nthrow new Error("never execute");\r\nconst App = () => <div className="p-4 text-text-primry" style={{ color: "#123456" }} />;\r\n',
  dynamic: 'const App = () => <div className={runtime} />;\n',
  parse: 'const App = <div className="p-md";\n',
  css: '.panel { color: var(--color-text-primry); padding: 13px; }\n',
  truncated: `const App = () => <div className="${Array(1002).fill('p-4').join(' ')}" />;\n`,
};

test('submitted source and rule filters retain the complete source-only core report', async () => {
  const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
  const handlers = toolHandlers({ core, projectRoot: '/nonexistent-root-never-read' });
  for (const [name, content] of Object.entries(sourceCases)) {
    const files = [{ path: `../display/${name}.${name === 'css' ? 'css' : 'tsx'}`, content }];
    for (const rules of [undefined, ['WW_SPACING']]) {
      const direct = await core.lint({ files, options: rules ? { rules } : {} });
      const result = await handlers.lint({ files, ...(rules ? { rules } : {}) });
      assert.equal(result.structuredContent.ok, true);
      assert.deepEqual(result.structuredContent.data, direct);
    }
  }
});

async function write(root, file, content) {
  await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await fs.writeFile(path.join(root, file), content);
}

async function installedConsumer(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-equivalence-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const [packed] = JSON.parse((await execute(npm, ['pack', '--json', '--ignore-scripts', '--workspace', 'werewolf-ui', '--pack-destination', root], { cwd: repo, timeout: 20000 })).stdout);
  const consumer = path.join(root, 'consumer with spaces');
  await write(consumer, 'package.json', '{"name":"equivalence-consumer","private":true}');
  await execute(npm, ['install', path.join(root, packed.filename), '--engine-strict', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: consumer, timeout: 20000 });
  await write(consumer, 'package.json', JSON.stringify({ private: true, type: 'module', dependencies: { react: '^19.0.0', tailwindcss: '^4.0.0' }, devDependencies: { vite: '^6.0.0' } }));
  await write(consumer, 'tsconfig.json', '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}');
  await write(consumer, 'src/index.css', '@import "tailwindcss";\n');
  await write(consumer, 'vite.config.mjs', 'throw new Error("configuration must never execute");\n');
  const installed = path.join(consumer, 'node_modules/werewolf-ui');
  const { createCore: packedCore } = await import(pathToFileURL(path.join(installed, 'dist/core.mjs')));
  return { consumer, binary: path.join(installed, 'dist/cli.mjs'), core: await packedCore({ dataUrl: pathToFileURL(path.join(installed, 'data/manifest.json')) }) };
}

async function run(binary, cwd, args) {
  let response, exitCode = 0;
  try { response = await execute(process.execPath, [binary, ...args, '--json', '--yes'], { cwd, timeout: 20000, maxBuffer: 4 * 1024 * 1024 }); }
  catch (error) { response = error; exitCode = error.code; }
  assert.equal(response.stderr, '');
  assert.equal(response.stdout.trim().split('\n').length, 1);
  return { exitCode, result: JSON.parse(response.stdout) };
}

async function protocol(t, binary, consumer) {
  const transport = new StdioClientTransport({ command: process.execPath, args: [binary, 'mcp', '--cwd', consumer, '--json'], stderr: 'pipe', env: { ...getDefaultEnvironment(), WEREWOLF_UI_OFFLINE: '1' } });
  const client = new Client({ name: 'werewolf-equivalence', version: '1' });
  t.after(() => client.close());
  let stderr = '';
  transport.stderr.on('data', chunk => { stderr += chunk; });
  await client.connect(transport, { timeout: 10000 });
  const { tools } = await client.listTools({}, { timeout: 10000 });
  assert.deepEqual(tools.map(tool => tool.name).sort(), Object.keys(inputSchemas).filter(name => !UNRELEASED_TOOLS.has(name)).sort());
  const ajv = new Ajv({ strict: false });
  const validators = {};
  for (const tool of tools) {
    assert.deepEqual(tool.inputSchema, z.toJSONSchema(inputSchemas[tool.name]));
    assert.deepEqual(tool.outputSchema, z.toJSONSchema(outputSchemas[tool.name]));
    validators[tool.name] = ajv.compile(tool.outputSchema);
  }
  return async (name, args) => {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 10000 });
    assert.equal(validators[name](result.structuredContent), true, JSON.stringify(validators[name].errors));
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
    assert.equal(stderr, '');
    return result.structuredContent;
  };
}

function lintReport(result) {
  const { schemaVersion, dataVersion, checkedFiles, coverage } = result.data;
  return { schemaVersion, dataVersion, checkedFiles, coverage, diagnostics: result.diagnostics };
}

function cssTokens(css) {
  const parsed = postcss.parse(css);
  const declarations = rule => Object.fromEntries(rule.nodes.filter(node => node.type === 'decl' && node.prop.startsWith('--') && !node.prop.startsWith('--werewolf-'))
    .map(node => [node.prop.slice(2), node.value]));
  const shared = declarations(parsed.nodes.find(node => node.type === 'rule' && node.selector === ':root'));
  const modes = Object.fromEntries(['dark', 'light'].map(mode => [mode, { ...shared, ...declarations(parsed.nodes.find(node => node.type === 'rule' && node.selector.includes(`[data-theme="${mode}"]`))) }]));
  const media = parsed.nodes.find(node => node.type === 'atrule' && node.name === 'media' && node.params === '(pointer: coarse)');
  return { modes, touch: declarations(media.nodes.find(node => node.selector === ':root')) };
}

test('installed CLI and stdio tools agree on lint reports and persisted theme artifacts', { timeout: 120000 }, async t => {
  const { consumer, binary, core } = await installedConsumer(t);
  const call = await protocol(t, binary, consumer);
  for (const [name, content] of Object.entries(sourceCases)) {
    await t.test(`packed lint: ${name}`, async () => {
      const file = `src/${name}.${name === 'css' ? 'css' : 'tsx'}`;
      await write(consumer, file, content);
      const cli = await run(binary, consumer, ['lint', file]);
      const disk = await call('lint', { paths: [file] });
      const supplied = await call('lint', { files: [{ path: file, content }] });
      const direct = await core.lint({ files: [{ path: file, content }] });
      assert.equal(disk.ok, true);
      assert.deepEqual(disk.data, direct);
      assert.deepEqual(supplied.data, direct);
      assert.deepEqual(lintReport(cli.result), direct);
      assert.equal(cli.exitCode, direct.diagnostics.some(item => item.severity === 'error' || item.code === 'WW_TRUNCATED') ? 1 : 0);
      assert.equal(await fs.readFile(path.join(consumer, file), 'utf8'), content);
    });
  }
  await t.test('packed lint: ignored selections and read failures retain coverage', async () => {
    await write(consumer, '.gitignore', 'src/ignored.tsx\n');
    await write(consumer, 'src/ignored.tsx', sourceCases.errors);
    await write(consumer, 'src/oversized.tsx', ' '.repeat(1048577));
    await write(consumer, 'src/encoding.tsx', Buffer.from([0xff]));
    for (const paths of [['src/ignored.tsx'], ['src/oversized.tsx'], ['src/encoding.tsx'], ['src/css.css', 'src/errors.tsx', 'src/dynamic.tsx'], ['src/dynamic.tsx', 'src/oversized.tsx'], ['src/truncated.tsx', 'src/oversized.tsx']]) {
      const cli = await run(binary, consumer, ['lint', ...paths]);
      const disk = await call('lint', { paths });
      assert.equal(disk.ok, true);
      assert.deepEqual(disk.data, lintReport(cli.result));
    }
  });
  const init = await run(binary, consumer, ['init']);
  assert.equal(init.exitCode, 0, JSON.stringify(init.result));
  for (const seed of [{ accent: '#111111', 'gray-tint': 0, 'radius-base': 'default' },
    { accent: '#7c5cff', 'gray-tint': 0.25, 'radius-base': '8px' },
    { accent: '#0ea5e9', 'gray-tint': 1, 'radius-base': 'pill' }]) {
    await t.test(`packed theme: ${seed.accent}`, async () => {
      const before = await fs.readFile(path.join(consumer, 'tokens/seed.json'));
      const cssBefore = await fs.readFile(path.join(consumer, 'styles/werewolf.css'));
      const generated = await call('generate_theme', { seed });
      assert.equal(generated.ok, true);
      assert.deepEqual(generated.data, core.generateTheme({ seed }));
      assert.deepEqual(await fs.readFile(path.join(consumer, 'tokens/seed.json')), before);
      assert.deepEqual(await fs.readFile(path.join(consumer, 'styles/werewolf.css')), cssBefore);
      const cli = await run(binary, consumer, ['theme', '--accent', seed.accent, '--gray-tint', String(seed['gray-tint']), '--radius-base', seed['radius-base']]);
      assert.equal(cli.exitCode, 0, JSON.stringify(cli.result));
      assert.deepEqual(cli.result.diagnostics, []);
      const css = await fs.readFile(path.join(consumer, 'styles/werewolf.css'), 'utf8');
      assert.equal(css, generated.data.artifacts.find(file => file.path === 'web/tailwind.css').content);
      const serialized = value => Object.fromEntries(Object.entries(value).map(([name, token]) => [name, String(token)]));
      assert.deepEqual(cssTokens(css), { modes: Object.fromEntries(Object.entries(generated.data.modes).map(([mode, tokens]) => [mode, serialized(tokens)])), touch: serialized(generated.data.touch) });
      const stored = JSON.parse(await fs.readFile(path.join(consumer, 'tokens/seed.json'), 'utf8'));
      assert.deepEqual(Object.fromEntries(Object.entries(stored.seed).map(([name, token]) => [name, token.$value])), seed);
    });
  }
  await t.test('custom consumer seed is a CLI input, outside the MCP lint schema', async () => {
    const file = 'src/custom.tsx';
    const content = 'const App = () => <div style={{color: "#7c5cff"}} />;';
    await write(consumer, file, content);
    const seed = { accent: '#7c5cff', 'gray-tint': 0.25, 'radius-base': '8px' };
    assert.equal((await run(binary, consumer, ['theme', '--accent', seed.accent, '--gray-tint', String(seed['gray-tint']), '--radius-base', seed['radius-base']])).exitCode, 0);
    const cli = await run(binary, consumer, ['lint', file]);
    const mcp = await call('lint', { paths: [file] });
    const files = [{ path: file, content }];
    assert.deepEqual(lintReport(cli.result), await core.lint({ files, options: { seed } }));
    assert.deepEqual(mcp.data, await core.lint({ files }));
    assert.notDeepEqual(mcp.data.diagnostics[0].suggestions, cli.result.diagnostics[0].suggestions);
    assert.deepEqual(mcp.data.coverage, cli.result.data.coverage);
  });
});
