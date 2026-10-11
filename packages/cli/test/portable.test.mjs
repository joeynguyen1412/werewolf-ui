import test from 'node:test';
import assert from 'node:assert/strict';
import { runCli } from '../src/run.mjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

test('help succeeds without reading consumer config or loading core', async () => {
  const response = await runCli(['--help'], { cwd: '/missing-consumer-project' });
  assert.equal(response.exitCode, 0);
  assert.match(response.result.data.help, /npx werewolf-ui/);
});

test('unimplemented commands return a diagnostic instead of a success stub', async () => {
  const response = await runCli(['init', '--yes', '--json']);
  assert.equal(response.exitCode, 2);
  assert.equal(response.result.ok, false);
  assert.equal(response.result.diagnostics[0].code, 'WW_COMMAND');
});

test('installed tarball runs CLI and core without repository data or private dependencies', { timeout: 60000 }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-packed-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const packed = await execute(npm, ['pack', '--json', '--ignore-scripts', '--workspace', 'werewolf-ui', '--pack-destination', root],
    { cwd: repo, timeout: 20000 });
  const [details] = JSON.parse(packed.stdout);
  assert.ok(details.files.every(file => /^(dist\/|data\/|README\.md$|LICENSE$|package\.json$)/.test(file.path)));
  const consumer = path.join(root, 'consumer with spaces');
  await fs.mkdir(consumer);
  await fs.writeFile(path.join(consumer, 'package.json'), '{"name":"werewolf-consumer-test","private":true}');
  await execute(npm, ['install', path.join(root, details.filename), '--ignore-scripts', '--no-audit', '--no-fund'],
    { cwd: consumer, timeout: 20000 });
  const installed = path.join(consumer, 'node_modules', 'werewolf-ui');
  const metadata = JSON.parse(await fs.readFile(path.join(installed, 'package.json'), 'utf8'));
  assert.equal(metadata.bin['werewolf-ui'], 'dist/cli.mjs');
  assert.equal(metadata.bin.wolf, 'dist/cli.mjs');
  for (const dependencies of [metadata.dependencies, metadata.optionalDependencies, metadata.devDependencies]) {
    assert.ok(!Object.keys(dependencies ?? {}).some(name => name.startsWith('@werewolf-ui/')));
  }
  const entry = path.join(installed, 'dist', 'cli.mjs');
  const run = args => execute(process.execPath, [entry, ...args], { cwd: consumer, timeout: 10000 });
  const help = await run(['--help']);
  assert.match(help.stdout, /npx werewolf-ui/);
  assert.equal(help.stderr, '');
  for (const binary of ['werewolf-ui', 'wolf']) {
    const installedBin = await execute(path.join(consumer, 'node_modules', '.bin', binary), ['--version', '--json'],
      { cwd: consumer, timeout: 10000 });
    assert.equal(JSON.parse(installedBin.stdout).data.version, metadata.version);
    assert.equal(installedBin.stderr, '');
  }
  const version = await run(['--version', '--yes', '--json']);
  assert.equal(JSON.parse(version.stdout).data.version, metadata.version);
  assert.equal(version.stderr, '');
  await assert.rejects(run(['init', '--yes', '--json']), error => {
    assert.equal(error.code, 2);
    const result = JSON.parse(error.stdout);
    assert.deepEqual(Object.keys(result), ['schemaVersion', 'command', 'ok', 'data', 'diagnostics']);
    assert.equal(result.diagnostics[0].code, 'WW_COMMAND');
    assert.equal(error.stderr, '');
    return true;
  });
  await assert.rejects(run(['init']), error => {
    assert.equal(error.code, 2);
    assert.equal(error.stdout, '');
    assert.match(error.stderr, /^WW_COMMAND:/);
    return true;
  });
  const coreUrl = pathToFileURL(path.join(installed, 'dist', 'core.mjs')).href;
  const dataUrl = pathToFileURL(path.join(installed, 'data', 'manifest.json')).href;
  const script = `import {createCore} from ${JSON.stringify(coreUrl)}; const core = await createCore({dataUrl:new URL(${JSON.stringify(dataUrl)})}); console.log(JSON.stringify(core.getComponent({name:'sheet'})));`;
  const result = await execute(process.execPath, ['--input-type=module', '-e', script], { cwd: consumer, timeout: 10000 });
  const sheet = JSON.parse(result.stdout);
  assert.equal(sheet.spec.name, 'sheet');
  assert.equal(sheet.dataVersion, metadata.version);
  assert.ok(sheet.registryDependencies.includes('dialog'));
  for (const file of details.files) {
    const contents = await fs.readFile(path.join(installed, file.path), 'utf8');
    assert.ok(!contents.includes(repo), `Checkout path leaked into ${file.path}`);
  }
});
