import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn as spawnProcess } from 'node:child_process';
import { consumer } from './helpers/consumer.mjs';
import { installDependencies, resolveManagerCommand } from '../src/package-manager.mjs';

function runner(calls, { code = 0, error, signal = null } = {}) {
  return (...args) => {
    calls.push(args);
    const child = new EventEmitter();
    queueMicrotask(() => error ? child.emit('error', error) : child.emit('close', code, signal));
    return child;
  };
}

for (const manager of ['npm', 'pnpm', 'yarn', 'bun']) {
  test(`${manager} installs sorted unique exact pins without a shell`, async () => {
    const calls = [];
    const result = await installDependencies({ project: { root: '/consumer with spaces', packageManager: manager },
      specs: ['zod@3.0.0', '@scope/pkg@1.2.3', 'zod@3.0.0'], spawn: runner(calls), platform: 'linux' });
    assert.deepEqual(result.installed, ['@scope/pkg@1.2.3', 'zod@3.0.0']);
    const quiet = manager === 'npm' ? ['--no-audit', '--no-fund'] : [];
    assert.deepEqual(calls, [[manager, [manager === 'npm' ? 'install' : 'add', '-E', ...quiet, '@scope/pkg@1.2.3', 'zod@3.0.0'],
      { cwd: '/consumer with spaces', shell: false, stdio: ['ignore', 'pipe', 'pipe'] }]]);
  });
}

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
  assert.deepEqual(calls.map(call => call[1]), [['install', '--no-audit', '--no-fund', 'example@^1.0.0', 'unversioned'], ['install', '-E', '--no-audit', '--no-fund', 'cn@0.4.0']]);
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
    assert.equal(calls[0][0], process.execPath);
    const quiet = manager === 'npm' ? ['--no-audit', '--no-fund'] : [];
    assert.deepEqual(calls[0][1], [path.join(app.root, 'bin', script), manager === 'npm' ? 'install' : 'add', '-E', ...quiet, 'react@19.0.0']);
    assert.equal(calls[0][2].shell, false);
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
