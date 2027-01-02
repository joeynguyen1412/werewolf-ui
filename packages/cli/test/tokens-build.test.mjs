import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { detectProject } from '../src/project.mjs';
import { planTokensBuild } from '../src/commands/tokens-build.mjs';
import { createCore } from '../../core/src/index.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });

test('invalid platform fails before reading the project or writing output', async t => {
  const app = await consumer(t);
  const result = await runCli(['tokens', 'build', '--platform', 'desktop', '--out', 'export', '--json'], { cwd: app.root, core });
  assert.equal(result.exitCode, 2);
  assert.equal(result.result.diagnostics[0].code, 'WW_PLATFORM');
  await assert.rejects(app.read('export/web/tailwind.css'), { code: 'ENOENT' });
  const noProject = await runCli(['tokens', 'build', '--platform', 'desktop', '--out', 'export'], { cwd: '/missing-project' });
  assert.equal(noProject.result.diagnostics[0].code, 'WW_PLATFORM');
});

async function initialized(t, framework = 'vite') {
  const app = await consumer(t, { framework });
  const io = { cwd: app.root, core, isTTY: false };
  assert.equal((await runCli(['init', '--yes'], io)).exitCode, 0);
  return { app, io };
}

for (const platform of ['web', 'ios', 'android']) {
  test(`${platform} build selects artifacts, preserves custom seed and repeats exactly`, async t => {
    const { app, io } = await initialized(t);
    await runCli(['theme', '--accent', '#7c5cff', '--radius-base', '6px'], io);
    const document = JSON.parse(await app.read('tokens/seed.json'));
    document.$extensions = { consumer: { keep: true } };
    const seed = '\uFEFF' + JSON.stringify(document, null, 2).replaceAll('\n', '\r\n') + '\r\n';
    await app.write('tokens/seed.json', seed);
    const css = await app.read('styles/werewolf.css');
    const config = await app.read('werewolf.json');
    const args = ['tokens', 'build', '--platform', platform, '--out', 'export', '--yes', '--json'];
    const result = await runCli(args, io);
    assert.equal(result.exitCode, 0, JSON.stringify(result));
    assert.equal(result.result.command, 'tokens build');
    assert.deepEqual((await fs.readdir(path.join(app.root, 'export'))).sort(), ['json', platform].sort());
    const expected = await core.renderTokens({ seed: { accent: '#7c5cff', 'radius-base': '6px' }, platforms: [platform] });
    assert.deepEqual(result.result.data.files, expected.map(file => 'export/' + file.path));
    assert.equal(result.result.data.platform, platform);
    assert.equal(result.result.data.out, 'export');
    for (const file of expected) assert.equal(await app.read('export/' + file.path), file.content);
    assert.equal(await app.read('tokens/seed.json'), seed);
    assert.equal(await app.read('styles/werewolf.css'), css);
    assert.equal(await app.read('werewolf.json'), config);
    assert.deepEqual((await runCli(args, io)).result.data.changedFiles, []);
  });
}

test('default web export honors explicit cwd and emits one JSON envelope', async t => {
  const { app } = await initialized(t, 'next');
  let stdout = '', stderr = '';
  const result = await runCli(['tokens', 'build', '--cwd', app.root, '--out', 'generated\\tokens', '--json'], {
    cwd: '/', core, stdout: { write: text => stdout += text }, stderr: { write: text => stderr += text },
  });
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  assert.deepEqual(JSON.parse(stdout), result.result);
  assert.equal(stderr, '');
  assert.equal(result.result.data.out, 'generated/tokens');
  assert.ok(result.result.data.files.includes('generated/tokens/web/tailwind.css'));
});

test('edited output conflicts; overwrite selects only artifacts in this request', async t => {
  const { app, io } = await initialized(t);
  const args = ['tokens', 'build', '--platform', 'ios', '--out', 'export', '--yes'];
  assert.equal((await runCli(args, io)).exitCode, 0);
  await app.write('export/ios/WerewolfDark.swift', '// consumer edits');
  const seed = await app.read('tokens/seed.json');
  const ledger = await app.read('.werewolf/managed.json');
  const conflict = await runCli(args, io);
  assert.equal(conflict.exitCode, 1);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.deepEqual(conflict.result.diagnostics[0].details.conflicts.map(item => item.path), ['export/ios/WerewolfDark.swift']);
  for (const file of ['tokens/seed.json', 'werewolf.json', '.werewolf/managed.json', 'export/android/WerewolfDark.kt', 'styles/werewolf.css']) {
    assert.notEqual((await runCli([...args, '--overwrite', file], io)).exitCode, 0, file);
    assert.equal(await app.read('.werewolf/managed.json'), ledger);
    assert.equal(await app.read('export/ios/WerewolfDark.swift'), '// consumer edits');
  }
  assert.equal((await runCli([...args, '--overwrite', 'export/ios/WerewolfDark.swift'], io)).exitCode, 0);
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.ok(!(await app.read('export/ios/WerewolfDark.swift')).includes('consumer edits'));
});

test('unrecorded differing output fails before any artifacts or ownership are written', async t => {
  const { app, io } = await initialized(t);
  await app.write('export/web/tailwind.css', 'user output');
  const ledger = await app.read('.werewolf/managed.json');
  const result = await runCli(['tokens', 'build', '--out', 'export', '--yes'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('export/web/tailwind.css'), 'user output');
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(app.read('export/json/dark.tokens.json'), { code: 'ENOENT' });
});

test('tokens build validates flags and output paths without changing the app', async t => {
  const { app, io } = await initialized(t);
  const ledger = await app.read('.werewolf/managed.json');
  for (const args of [[], ['nope'], ['build'], ['build', '--out'], ['build', '--out', ' '], ['build', '--out', 'export', '--out', 'other'], ['build', '--out', 'export', '--platform', 'web', '--platform', 'ios'], ['build', '--out', 'export', '--accent', '#7c5cff'], ['build', '--out', 'export', 'ios']]) {
    const result = await runCli(['tokens', ...args], io);
    assert.equal(result.exitCode, 2, JSON.stringify(result));
    assert.equal(result.result.diagnostics[0].code, 'WW_ARGUMENT');
  }
  for (const out of ['../escape', '/tmp/escape', 'C:\\escape', '.', 'export/../escape', 'export//tokens']) {
    const result = await runCli(['tokens', 'build', '--out', out], io);
    assert.equal(result.result.diagnostics[0].code, 'WW_PATH', JSON.stringify(result));
  }
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(app.read('export/web/tailwind.css'), { code: 'ENOENT' });
});

test('missing init, invalid seed and failed generation leave output absent', async t => {
  const app = await consumer(t);
  const io = { cwd: app.root, core };
  const args = ['tokens', 'build', '--out', 'export'];
  assert.equal((await runCli(args, io)).result.diagnostics[0].code, 'WW_NOT_INITIALIZED');
  await runCli(['init'], io);
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  seed.seed.density = { $type: 'string', $value: 'compact' };
  await app.write('tokens/seed.json', seed);
  const ledger = await app.read('.werewolf/managed.json');
  assert.equal((await runCli(args, io)).result.diagnostics[0].code, 'WW_SEED');
  await assert.rejects(app.read('export/json/dark.tokens.json'), { code: 'ENOENT' });
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
});

test('changed owned artifacts update but other platform files and unrelated files survive', async t => {
  const { app, io } = await initialized(t);
  for (const platform of ['web', 'ios', 'android']) assert.equal((await runCli(['tokens', 'build', '--platform', platform, '--out', 'export'], io)).exitCode, 0);
  const native = await app.read('export/ios/WerewolfLight.swift');
  const android = await app.read('export/android/WerewolfDark.kt');
  await app.write('export/keep.txt', 'user file');
  await runCli(['theme', '--radius-base', 'pill'], io);
  const updated = await runCli(['tokens', 'build', '--out', 'export'], io);
  assert.equal(updated.exitCode, 0);
  assert.ok(updated.result.data.changedFiles.includes('export/json/base.tokens.json'));
  assert.equal(await app.read('export/ios/WerewolfLight.swift'), native);
  assert.equal(await app.read('export/android/WerewolfDark.kt'), android);
  assert.equal(await app.read('export/keep.txt'), 'user file');
});

test('escaping symlinks, output files and seed/artifact collisions fail before writes', async t => {
  const { app, io } = await initialized(t);
  const outside = await consumer(t);
  await fs.symlink(outside.root, path.join(app.root, 'escape'));
  await app.write('file-out', 'keep');
  for (const out of ['escape', 'file-out']) {
    const result = await runCli(['tokens', 'build', '--out', out], io);
    assert.equal(result.result.diagnostics[0].code, 'WW_PATH', JSON.stringify(result));
    await assert.rejects(outside.read('json/dark.tokens.json'), { code: 'ENOENT' });
  }
  const config = JSON.parse(await app.read('werewolf.json'));
  const seed = await app.read('tokens/seed.json');
  await app.write('export/json/dark.tokens.json', seed);
  await app.write('werewolf.json', { ...config, seed: 'export/json/dark.tokens.json' });
  const result = await runCli(['tokens', 'build', '--out', 'export', '--overwrite', 'export/json/dark.tokens.json'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_WRITE_PLAN');
  assert.equal(await app.read('export/json/dark.tokens.json'), seed);
  await assert.rejects(app.read('export/web/tailwind.css'), { code: 'ENOENT' });
});

test('a failed commit or stage rolls back every artifact and ownership without touching seed', async t => {
  const { app, io } = await initialized(t);
  const ledger = await app.read('.werewolf/managed.json');
  const seed = await app.read('tokens/seed.json');
  for (const failure of ['stage', 'second-rename', 'ledger-rename']) {
    let renames = 0;
    const adapter = { ...fs,
      open: async (...args) => { if (failure === 'stage' && args[0].endsWith('.stage')) throw new Error('fixture staging failed'); return fs.open(...args); },
      rename: async (...args) => {
        renames++;
        if ((failure === 'second-rename' && renames === 2) || (failure === 'ledger-rename' && args[1].endsWith('/.werewolf/managed.json'))) throw new Error('fixture commit failed');
        return fs.rename(...args);
      },
    };
    const result = await runCli(['tokens', 'build', '--out', 'export'], { ...io, fs: adapter });
    assert.equal(result.result.diagnostics[0].code, 'WW_WRITE', JSON.stringify(result));
    await assert.rejects(fs.access(path.join(app.root, 'export')), { code: 'ENOENT' });
    assert.equal(await app.read('tokens/seed.json'), seed);
    assert.equal(await app.read('.werewolf/managed.json'), ledger);
    assert.deepEqual(await fs.readdir(path.join(app.root, '.werewolf')), ['managed.json']);
  }
});

for (const guard of ['tokens/seed.json', 'werewolf.json']) {
  test(`concurrent ${guard} changes during commit roll back exports and preserve the edit`, async t => {
    const { app, io } = await initialized(t);
    const before = await app.read(guard);
    let edited = false;
    const result = await runCli(['tokens', 'build', '--out', 'export'], { ...io, fs: { ...fs, rename: async (...args) => {
      await fs.rename(...args);
      if (!edited) { edited = true; await app.write(guard, before + '\n'); }
    } } });
    assert.equal(result.result.diagnostics[0].code, 'WW_CONFLICT', JSON.stringify(result));
    assert.equal(await app.read(guard), before + '\n');
    await assert.rejects(fs.access(path.join(app.root, 'export')), { code: 'ENOENT' });
  });
}

test('a changed config seed selection between detection and planning is refused', async t => {
  const { app } = await initialized(t);
  const project = await detectProject({ cwd: app.root });
  const config = JSON.parse(await app.read('werewolf.json'));
  await app.write('other-seed.json', await app.read('tokens/seed.json'));
  await app.write('werewolf.json', { ...config, seed: 'other-seed.json' });
  await assert.rejects(planTokensBuild({ project, core, out: 'export' }), { code: 'WW_CONFLICT' });
  await assert.rejects(fs.access(path.join(app.root, 'export')), { code: 'ENOENT' });
});

test('generation failure and cancellation create no output or new ownership', async t => {
  const { app, io } = await initialized(t);
  const ledger = await app.read('.werewolf/managed.json');
  const args = ['tokens', 'build', '--out', 'export'];
  const failure = await runCli(args, { ...io, core: { ...core, renderTokens: async () => { throw new Error('fixture format failed'); } } });
  assert.equal(failure.exitCode, 1);
  const controller = new AbortController();
  controller.abort();
  assert.equal((await runCli(args, { ...io, signal: controller.signal })).exitCode, 130);
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(fs.access(path.join(app.root, 'export')), { code: 'ENOENT' });
});

test('export cannot replace the configured app CSS even with artifact overwrite', async t => {
  const { app, io } = await initialized(t);
  const config = JSON.parse(await app.read('werewolf.json'));
  const css = await app.read('src/index.css');
  await app.write('export/web/tailwind.css', css);
  await app.write('werewolf.json', { ...config, css: 'export/web/tailwind.css' });
  const ledger = await app.read('.werewolf/managed.json');
  const result = await runCli(['tokens', 'build', '--out', 'export', '--overwrite', 'export/web/tailwind.css'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_WRITE_PLAN');
  assert.equal(await app.read('export/web/tailwind.css'), css);
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(app.read('export/json/dark.tokens.json'), { code: 'ENOENT' });
});
