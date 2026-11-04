import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn as spawnProcess } from 'node:child_process';
import { consumer } from './helpers/consumer.mjs';
import { installDependencies, resolveManagerCommand } from '../src/package-manager.mjs';

function runner(calls, { code = 0, error, signal = null, version = '1.22.22' } = {}) {
  return (...args) => {
    calls.push(args);
    const child = new EventEmitter();
    child.stdout = Object.assign(new EventEmitter(), { resume() {} });
    child.stderr = Object.assign(new EventEmitter(), { resume() {} });
    queueMicrotask(() => {
      if (error) { child.emit('error', error); return; }
      if (args[1]?.includes('--version')) child.stdout.emit('data', Buffer.from(`${version}\n`));
      child.emit('close', code, signal);
    });
    return child;
  };
}

async function managerBin(t, manager) {
  const app = await consumer(t);
  const bin = path.join(app.root, 'bin');
  const shadow = path.join(app.root, 'node_modules', '.bin');
  await app.write(`bin/${manager}`, 'real');
  await app.write(`node_modules/.bin/${manager}`, 'shadow');
  await fs.chmod(path.join(bin, manager), 0o755);
  await fs.chmod(path.join(shadow, manager), 0o755);
  return { env: { PATH: `${shadow}${path.delimiter}${bin}` }, executable: path.join(bin, manager) };
}

for (const manager of ['npm', 'pnpm', 'yarn', 'bun']) {
  test(`${manager} installs sorted unique exact pins without a shell or lifecycle scripts`, async t => {
    const { env, executable } = await managerBin(t, manager);
    const calls = [];
    const result = await installDependencies({ project: { root: '/consumer with spaces', packageManager: manager },
      specs: ['zod@3.0.0', '@scope/pkg@1.2.3', 'zod@3.0.0'], spawn: runner(calls), platform: 'linux', env });
    assert.deepEqual(result.installed, ['@scope/pkg@1.2.3', 'zod@3.0.0']);
    const quiet = manager === 'npm' ? ['--no-audit', '--no-fund'] : [];
    const install = calls.filter(call => !call[1].includes('--version'));
    assert.deepEqual(install, [[executable, [manager === 'npm' ? 'install' : 'add', '--ignore-scripts', '-E', ...quiet, '@scope/pkg@1.2.3', 'zod@3.0.0'],
      { cwd: '/consumer with spaces', shell: false, stdio: ['ignore', 'pipe', 'pipe'] }]]);
    assert.equal(install[0][0].includes(`${path.sep}node_modules${path.sep}`), false);
  });
}

test('yarn 2+ skips lifecycle scripts without the classic flag', async t => {
  const { env, executable } = await managerBin(t, 'yarn');
  const calls = [];
  await installDependencies({ project: { root: '/app', packageManager: 'yarn' }, specs: ['left-pad@1.3.0'],
    spawn: runner(calls, { version: '4.18.1' }), platform: 'linux', env });
  const install = calls.find(call => !call[1].includes('--version'));
  assert.equal(install[0], executable);
  assert.deepEqual(install[1], ['add', '--mode=skip-build', '-E', 'left-pad@1.3.0']);
  assert.equal(install[2].env.YARN_ENABLE_SCRIPTS, 'false');
  assert.equal(calls.some(call => call[1].includes('--ignore-scripts')), false);
});

test('resolution skips a package-manager binary inside node_modules', async t => {
  const app = await consumer(t);
  const shadow = path.join(app.root, 'node_modules', '.bin');
  const bin = path.join(app.root, 'bin');
  await app.write('node_modules/.bin/npm', 'shadow');
  await app.write('bin/npm', 'real');
  await fs.chmod(path.join(shadow, 'npm'), 0o755);
  await fs.chmod(path.join(bin, 'npm'), 0o755);
  const env = { PATH: `${shadow}${path.delimiter}${bin}` };
  assert.deepEqual(await resolveManagerCommand('npm', { platform: 'linux', env }), { executable: path.join(bin, 'npm'), prefix: [] });
  await fs.rm(path.join(bin, 'npm'));
  await assert.rejects(resolveManagerCommand('npm', { platform: 'linux', env }), { code: 'WW_INSTALL' });

  await app.write('node_modules/.bin/bun.exe', 'shadow');
  await app.write('bin/bun.exe', 'real');
  const windows = { PATH: `${shadow}${path.delimiter}${bin}` };
  assert.deepEqual(await resolveManagerCommand('bun', { platform: 'win32', env: windows }), { executable: path.join(bin, 'bun.exe'), prefix: [] });
});

test('conflicting requested versions fail before install', async () => {
  const calls = [];
  await assert.rejects(installDependencies({ project: { root: '/app', packageManager: 'npm' },
    specs: ['react@19.0.0', 'react@19.1.0'], spawn: runner(calls) }), { code: 'WW_DEPENDENCY_CONFLICT' });
  assert.deepEqual(calls, []);
});

for (const outcome of [{ code: 7 }, { code: null, signal: 'SIGTERM' }, { error: Object.assign(new Error('missing executable'), { code: 'ENOENT' }) }]) {
  test(`subprocess failures propagate ${JSON.stringify(outcome)}`, async () => {
    await assert.rejects(installDependencies({ project: { root: '/app', packageManager: 'npm' },
      specs: ['react@19.0.0'], spawn: runner([], outcome), platform: 'linux' }), error => {
      assert.equal(error.code, 'WW_INSTALL');
      assert.equal(error.exitCode, 1);
      assert.match(error.message, /npm/);
      return true;
    });
  });
}

for (const spec of ['--ignore-scripts', 'react@19;echo x', '../package', 'https://example.com/pkg.tgz', 'react@', '', '@scope/pkg@1.0.0\0']) {
  test(`invalid dependency spec ${JSON.stringify(spec)} does not spawn`, async () => {
    const calls = [];
    await assert.rejects(installDependencies({ project: { root: '/app', packageManager: 'npm' }, specs: [spec], spawn: runner(calls) }), { code: 'WW_DEPENDENCY' });
    assert.deepEqual(calls, []);
  });
}

test('empty install does not spawn', async () => {
  const calls = [];
  assert.deepEqual(await installDependencies({ project: { root: '/app', packageManager: 'npm' }, specs: [], spawn: runner(calls) }), { installed: [] });
  assert.deepEqual(calls, []);
});

test('ranges and exact pins install in separate groups without widening pins', async () => {
  const calls = [];
  await installDependencies({ project: { root: '/app', packageManager: 'npm' }, specs: ['cn@0.4.0', 'example@^1.0.0', 'unversioned'], spawn: runner(calls), platform: 'linux' });
  assert.deepEqual(calls.map(call => call[1]), [['install', '--ignore-scripts', '--no-audit', '--no-fund', 'example@^1.0.0', 'unversioned'], ['install', '--ignore-scripts', '-E', '--no-audit', '--no-fund', 'cn@0.4.0']]);
});

test('synchronous runner errors propagate as installation errors', async () => {
  await assert.rejects(installDependencies({ project: { root: '/app', packageManager: 'npm' }, specs: ['react@19.0.0'],
    spawn: () => { throw new Error('cannot launch'); } }), { code: 'WW_INSTALL' });
});


for (const [manager, script] of [['npm', 'node_modules/npm/bin/npm-cli.js'], ['pnpm', 'node_modules/pnpm/bin/pnpm.cjs'], ['yarn', 'node_modules/yarn/bin/yarn.js']]) {
  test(`${manager}.cmd resolves to a direct script invocation on Windows`, async t => {
    const app = await consumer(t);
    await app.write(`bin/${manager}.cmd`, 'launcher');
    await app.write(`bin/${script}`, '// fixture script');
    const env = { Path: path.join(app.root, 'bin') };
    const command = await resolveManagerCommand(manager, { platform: 'win32', env, execPath: '/node.exe' });
    assert.deepEqual(command, { executable: '/node.exe', prefix: [path.join(app.root, 'bin', script)] });
    const calls = [];
    await installDependencies({ project: { root: app.root, packageManager: manager }, specs: ['react@19.0.0'],
      spawn: runner(calls), platform: 'win32', env });
    const install = calls.filter(call => !call[1].includes('--version'));
    assert.equal(install.length, 1);
    assert.equal(install[0][0], process.execPath);
    const quiet = manager === 'npm' ? ['--no-audit', '--no-fund'] : [];
    assert.deepEqual(install[0][1], [path.join(app.root, 'bin', script), manager === 'npm' ? 'install' : 'add', '--ignore-scripts', '-E', ...quiet, 'react@19.0.0']);
    assert.equal(install[0][2].shell, false);
  });
}

test('Windows native executable and unsupported launcher handling', async t => {
  const app = await consumer(t);
  await app.write('bin/bun.exe', 'fixture');
  assert.deepEqual(await resolveManagerCommand('bun', { platform: 'win32', env: { PATH: path.join(app.root, 'bin') } }),
    { executable: path.join(app.root, 'bin/bun.exe'), prefix: [] });
  await app.write('bin/npm.cmd', 'unsupported custom launcher');
  await assert.rejects(resolveManagerCommand('npm', { platform: 'win32', env: { PATH: path.join(app.root, 'bin') } }), { code: 'WW_INSTALL' });
});

test('actual subprocess stderr is bounded and retained on failure', async t => {
  const app = await consumer(t);
  await assert.rejects(installDependencies({ project: { root: app.root, packageManager: 'npm' }, specs: ['react@19.0.0'],
    platform: 'linux', spawn: (_file, _args, options) => spawnProcess(process.execPath,
      ['-e', "process.stderr.write('x'.repeat(12000) + ' actionable fixture failure', () => process.exit(7))"], options) }), error => {
    assert.equal(error.code, 'WW_INSTALL');
    assert.equal(error.details.code, 7);
    assert.ok(error.details.stderr.length <= 8192);
    assert.match(error.details.stderr, /actionable fixture failure$/);
    return true;
  });
});
