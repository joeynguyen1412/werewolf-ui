import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { detectProject } from '../src/project.mjs';
import { planTheme, theme } from '../src/commands/theme.mjs';
import { applyWritePlan } from '../src/write-plan.mjs';
import { formatSeedToken, parseSeedDocument } from '../../tokens/src/seed.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const themeFiles = ['tokens/seed.json', 'styles/werewolf.css', '.werewolf/managed.json'];
const snapshot = app => Promise.all(themeFiles.map(file => app.read(file)));
async function initialized(t, framework = 'vite') {
  const app = await consumer(t, { framework });
  const io = { cwd: app.root, core, isTTY: false };
  assert.equal((await runCli(['init', '--yes'], io)).exitCode, 0);
  return { app, io };
}

test('edited CSS conflicts at its exact path; scoped overwrite replaces only generated output', async t => {
  const { app, io } = await initialized(t);
  const edited = await app.read('styles/werewolf.css') + '\n/* consumer edits */\n';
  await app.write('styles/werewolf.css', edited);
  const before = await snapshot(app);
  const args = ['theme', '--radius-base', 'pill', '--yes', '--json'];
  const conflict = await runCli(args, io);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.match(conflict.result.diagnostics[0].message, /--overwrite styles\/werewolf\.css/);
  assert.deepEqual(conflict.result.diagnostics[0].details.conflicts.map(item => item.path), ['styles/werewolf.css']);
  assert.deepEqual(await snapshot(app), before);
  const config = await app.read('werewolf.json');
  for (const file of ['tokens/seed.json', 'werewolf.json', '.werewolf/managed.json', 'src/index.css', 'src/components/ui/button.tsx']) {
    assert.notEqual((await runCli([...args, '--overwrite', file], io)).exitCode, 0);
    assert.deepEqual(await snapshot(app), before);
  }
  assert.equal((await runCli([...args, '--overwrite', 'styles/werewolf.css'], io)).exitCode, 0);
  const storedPill = JSON.parse(await app.read('tokens/seed.json'));
  assert.deepEqual(storedPill.seed['radius-base'].$value, { value: 24, unit: 'px' });
  assert.equal(storedPill.seed['radius-base'].$extensions?.['dev.werewolf-ui']?.preset, 'pill');
  assert.equal(parseSeedDocument(storedPill)['radius-base'], 'pill');
  assert.equal(await app.read('werewolf.json'), config);
  assert.ok(!(await app.read('styles/werewolf.css')).includes('consumer edits'));
  assert.deepEqual((await runCli(['init', '--yes'], io)).result.data.changedFiles, []);
});

test('all supplied choices validate before writes and generation failure keeps current output', async t => {
  const { app, io } = await initialized(t);
  const before = await snapshot(app);
  for (const args of [['--accent', 'invalid'], ['--accent', '#abcd'], ['--gray-tint', 'NaN'], ['--gray-tint', 'Infinity'], ['--gray-tint', ' '], ['--gray-tint', '-0.1'], ['--radius-base', '-1px'], ['--radius-base', '12rem']]) {
    const result = await runCli(['theme', ...args, '--yes'], io);
    assert.equal(result.exitCode, 2, JSON.stringify(result));
    assert.equal(result.result.diagnostics[0].code, 'WW_SEED');
    assert.deepEqual(await snapshot(app), before);
  }
  const result = await runCli(['theme', '--accent', '#7c5cff'], { ...io, core: { ...core, generateTheme: () => { throw new Error('contrast fixture failure'); } } });
  assert.equal(result.exitCode, 1);
  assert.deepEqual(await snapshot(app), before);
});

test('theme requires choices, validates options and accepts cwd with one JSON result', async t => {
  const { app, io } = await initialized(t);
  const before = await snapshot(app);
  for (const args of [[], ['--accent'], ['--accent', '#7c5cff', '--accent', '#111111'], ['--css', 'other.css'], ['--output', 'other.css'], ['--unknown', 'x'], ['button']]) {
    assert.equal((await runCli(['theme', ...args, '--yes'], io)).result.diagnostics[0].code, 'WW_ARGUMENT');
    assert.deepEqual(await snapshot(app), before);
  }
  let stdout = '';
  let stderr = '';
  const result = await runCli(['theme', '--cwd', app.root, '--gray-tint', '0.25', '--radius-base', 'sharp', '--yes', '--json'], {
    cwd: '/', core, stdout: { write: value => stdout += value }, stderr: { write: value => stderr += value },
  });
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  assert.deepEqual(JSON.parse(stdout), result.result);
  assert.equal(stderr, '');
  const seedDoc = JSON.parse(await app.read('tokens/seed.json'));
  const seed = parseSeedDocument(seedDoc);
  assert.equal(seed.accent, '#111111');
  assert.equal(seed['gray-tint'], 0.25);
  assert.equal(seed['radius-base'], 'sharp');
  assert.deepEqual(seedDoc.seed['radius-base'].$value, { value: 4, unit: 'px' });
  assert.equal(seedDoc.seed['radius-base'].$extensions?.['dev.werewolf-ui']?.preset, 'sharp');
});

for (const missing of [null, 'werewolf.json', 'tokens/seed.json', '.werewolf/managed.json']) {
  test(`theme requires complete init (${missing}) without hidden initialization`, async t => {
    const app = missing ? (await initialized(t)).app : await consumer(t);
    if (missing) await fs.unlink(path.join(app.root, missing));
    const result = await runCli(['theme', '--accent', '#7c5cff'], { cwd: app.root, core });
    assert.equal(result.result.diagnostics[0].code, 'WW_NOT_INITIALIZED');
    assert.match(result.result.diagnostics[0].message, /npx werewolf-ui init/);
    if (missing) await assert.rejects(app.read(missing), { code: 'ENOENT' });
  });
}

test('BOM, newline style and bytes of an unchanged seed survive theme generation', async t => {
  const { app, io } = await initialized(t);
  const seed = '\uFEFF' + (await app.read('tokens/seed.json')).replaceAll('\n', '\r\n');
  await app.write('tokens/seed.json', seed);
  assert.equal((await runCli(['theme', '--accent', '#111111'], io)).exitCode, 0);
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal((await runCli(['theme', '--accent', '#7c5cff'], io)).exitCode, 0);
  const changed = await app.read('tokens/seed.json');
  assert.ok(changed.startsWith('\uFEFF'));
  assert.ok(!changed.replaceAll('\r\n', '').includes('\n'));
});

test('missing requested token inherits only its packaged metadata; missing output is restored', async t => {
  const { app, io } = await initialized(t);
  const document = JSON.parse(await app.read('tokens/seed.json'));
  delete document.seed['radius-base'];
  await app.write('tokens/seed.json', document);
  await fs.unlink(path.join(app.root, 'styles/werewolf.css'));
  assert.equal((await runCli(['theme', '--radius-base', '6px'], io)).exitCode, 0);
  document.seed['radius-base'] = formatSeedToken('radius-base', '6px', core.getInitAssets().seed.seed['radius-base']);
  assert.deepEqual(JSON.parse(await app.read('tokens/seed.json')), document);
  assert.equal(await app.read('styles/werewolf.css'), core.generateTheme({ seed: { 'radius-base': '6px' } }).artifacts[0].content);
});

test('failed CSS or ownership commit rolls seed and CSS back to exact originals', async t => {
  const { app } = await initialized(t);
  const project = await detectProject({ cwd: app.root });
  const before = await snapshot(app);
  for (const failAt of [2, 3]) {
    let renames = 0;
    await assert.rejects(theme({ project, core, choices: { accent: '#7c5cff' } }, {
      fs: { ...fs, rename: async (...args) => { if (++renames === failAt) throw new Error('fixture rename failure'); return fs.rename(...args); } },
    }), { code: 'WW_WRITE' });
    assert.deepEqual(await snapshot(app), before);
    for (const directory of ['tokens', 'styles', '.werewolf']) assert.ok((await fs.readdir(path.join(app.root, directory))).every(file => !file.includes('.werewolf-')));
  }
});

test('planned theme refuses concurrent seed edits before committing output', async t => {
  const { app } = await initialized(t);
  const project = await detectProject({ cwd: app.root });
  const plan = await planTheme({ project, core, choices: { accent: '#7c5cff' } });
  const css = await app.read('styles/werewolf.css');
  const edited = await app.read('tokens/seed.json') + '\n';
  await app.write('tokens/seed.json', edited);
  await assert.rejects(applyWritePlan({ project, plan }), { code: 'WW_CONFLICT' });
  assert.equal(await app.read('tokens/seed.json'), edited);
  assert.equal(await app.read('styles/werewolf.css'), css);
});

test('theme guards physical targets during staging even when ancestor bytes match', async t => {
  const { app } = await initialized(t);
  await fs.cp(path.join(app.root, 'styles'), path.join(app.root, 'other-styles'), { recursive: true });
  await fs.rename(path.join(app.root, 'styles'), path.join(app.root, 'first-styles'));
  await fs.symlink('first-styles', path.join(app.root, 'styles'));
  const project = await detectProject({ cwd: app.root });
  const before = await snapshot(app);
  let swapped = false;
  await assert.rejects(theme({ project, core, choices: { accent: '#7c5cff' } }, {
    fs: { ...fs, open: async (...args) => {
      const handle = await fs.open(...args);
      if (!swapped) {
        swapped = true;
        await fs.unlink(path.join(app.root, 'styles'));
        await fs.symlink('other-styles', path.join(app.root, 'styles'));
      }
      return handle;
    } },
  }), { code: 'WW_PATH' });
  assert.deepEqual(await snapshot(app), before);
  assert.equal(await app.read('first-styles/werewolf.css'), before[1]);
});

test('theme confines both seed and output to consumer root and leaves repository seed alone', async t => {
  const repositorySeed = new URL('../../../tokens/seed.json', import.meta.url);
  const repositoryBefore = await fs.readFile(repositorySeed);
  const { app, io } = await initialized(t);
  const outside = await consumer(t);
  const config = JSON.parse(await app.read('werewolf.json'));
  for (const field of ['seed', 'output']) {
    await app.write('werewolf.json', { ...config, [field]: '../escape.css' });
    assert.equal((await runCli(['theme', '--accent', '#7c5cff'], io)).result.diagnostics[0].code, 'WW_PATH');
  }
  await app.write('werewolf.json', config);
  await fs.rename(path.join(app.root, 'styles'), path.join(app.root, 'saved-styles'));
  await fs.symlink(outside.root, path.join(app.root, 'styles'));
  assert.equal((await runCli(['theme', '--accent', '#7c5cff'], io)).result.diagnostics[0].code, 'WW_PATH');
  await assert.rejects(outside.read('werewolf.css'), { code: 'ENOENT' });
  assert.deepEqual(await fs.readFile(repositorySeed), repositoryBefore);
});

test('theme cannot select unrelated configuration as generated output', async t => {
  const { app, io } = await initialized(t);
  const config = JSON.parse(await app.read('werewolf.json'));
  for (const output of ['package.json', 'tsconfig.json', 'AGENTS.md', '.agents/skills/werewolf-design/SKILL.md', '.cursor/rules/werewolf.mdc']) {
    await app.write('werewolf.json', { ...config, output });
    const before = await app.read(output);
    const result = await runCli(['theme', '--accent', '#7c5cff', '--overwrite', output], io);
    assert.equal(result.result.diagnostics[0].code, 'WW_PROJECT_CONFIG', JSON.stringify(result));
    assert.equal(await app.read(output), before);
  }
});

test('invalid theme input leaves seed, CSS and ownership unchanged', async t => {
  const { app, io } = await initialized(t, 'next');
  const before = await snapshot(app);
  const result = await runCli(['theme', '--gray-tint', '2', '--yes', '--json'], io);
  assert.equal(result.exitCode, 2);
  assert.equal(result.result.diagnostics[0].code, 'WW_SEED');
  assert.deepEqual(await snapshot(app), before);
});

for (const framework of ['vite', 'next']) {
  test(`theme persists requested choices, preserves metadata and repeats exactly in ${framework}`, async t => {
    const { app, io } = await initialized(t, framework);
    const document = JSON.parse(await app.read('tokens/seed.json'));
    document.$description = 'Consumer theme';
    document.$extensions = { consumer: { version: 1 } };
    document.seed.$description = 'Consumer choices';
    document.seed.accent.$description = 'Keep this description';
    document.seed.accent.$extensions = { consumer: { note: 'Keep this' } };
    document.seed['gray-tint'] = formatSeedToken('gray-tint', 0.25, document.seed['gray-tint']);
    document.seed['radius-base'] = formatSeedToken('radius-base', '6px', document.seed['radius-base']);
    await app.write('tokens/seed.json', document);
    const result = await runCli(['theme', '--accent', '#7c5cff', '--yes', '--json'], io);
    assert.equal(result.exitCode, 0, JSON.stringify(result));
    assert.ok(result.result.data.changedFiles.includes('tokens/seed.json'));
    document.seed.accent = formatSeedToken('accent', '#7c5cff', document.seed.accent);
    assert.deepEqual(JSON.parse(await app.read('tokens/seed.json')), document);
    const expected = core.generateTheme({ seed: { accent: '#7c5cff', 'gray-tint': 0.25, 'radius-base': '6px' } });
    assert.equal(await app.read('styles/werewolf.css'), expected.artifacts[0].content);
    const before = await snapshot(app);
    const repeated = await runCli(['theme', '--accent', '#7c5cff', '--yes'], io);
    assert.equal(repeated.exitCode, 0);
    assert.deepEqual(repeated.result.data.changedFiles, []);
    assert.deepEqual(await snapshot(app), before);
    assert.deepEqual((await runCli(['init', '--yes'], io)).result.data.changedFiles, []);
  });
}

test('theme --radius-base round writes the round preset and its stylesheet', async t => {
  const { app, io } = await initialized(t);
  assert.equal((await runCli(['theme', '--radius-base', 'round', '--yes', '--json'], io)).exitCode, 0);
  const roundDoc = JSON.parse(await app.read('tokens/seed.json'));
  assert.deepEqual(roundDoc.seed['radius-base'].$value, { value: 24, unit: 'px' });
  assert.equal(roundDoc.seed['radius-base'].$extensions?.['dev.werewolf-ui']?.preset, 'round');
  assert.equal(parseSeedDocument(roundDoc)['radius-base'], 'round');
  const css = await app.read('styles/werewolf.css');
  assert.match(css, /--radius-element: 24px;/);
  assert.match(css, /--radius-inner: 6px;/);
  assert.match(css, /--radius-page: 32px;/);
  assert.match(css, /--radius-shell: 44px;/);
  assert.match(css, /--corner-smoothing: 0\.6;/);
});

test('theme rejects legacy string seeds and hex/components mismatches, drops preset on px, and distinguishes pill vs round', async t => {
  const { app, io } = await initialized(t);
  for (const [mutate, args] of [
    [doc => { doc.seed.accent.$value = '#7c5cff'; }, ['--radius-base', 'round']],
    [doc => { doc.seed.accent.$value.hex = '#000000'; }, ['--radius-base', 'round']],
    [doc => { doc.seed['radius-base'] = { $type: 'string', $value: 'default' }; }, ['--accent', '#7c5cff']],
    [doc => {
      doc.seed['radius-base'] = { $type: 'dimension', $value: { value: 6, unit: 'px' }, $extensions: { 'dev.werewolf-ui': { preset: 'default' } } };
    }, ['--accent', '#7c5cff']],
  ]) {
    const broken = JSON.parse(await app.read('tokens/seed.json'));
    mutate(broken);
    const badApp = await initialized(t);
    await badApp.app.write('tokens/seed.json', broken);
    const res = await runCli(['theme', ...args, '--yes', '--json'], badApp.io);
    assert.equal(res.exitCode, 2);
    assert.equal(res.result.diagnostics[0].code, 'WW_SEED');
  }

  assert.equal((await runCli(['theme', '--radius-base', 'pill', '--yes', '--json'], io)).exitCode, 0);
  const pillDoc = JSON.parse(await app.read('tokens/seed.json'));
  assert.deepEqual(pillDoc.seed['radius-base'].$value, { value: 24, unit: 'px' });
  assert.equal(pillDoc.seed['radius-base'].$extensions?.['dev.werewolf-ui']?.preset, 'pill');
  assert.equal(parseSeedDocument(pillDoc)['radius-base'], 'pill');
  const pillCss = await app.read('styles/werewolf.css');
  assert.match(pillCss, /--corner-smoothing: 0;/);

  assert.equal((await runCli(['theme', '--radius-base', 'round', '--yes', '--json'], io)).exitCode, 0);
  const roundDoc = JSON.parse(await app.read('tokens/seed.json'));
  assert.equal(roundDoc.seed['radius-base'].$extensions?.['dev.werewolf-ui']?.preset, 'round');
  assert.equal(parseSeedDocument(roundDoc)['radius-base'], 'round');
  const roundCss = await app.read('styles/werewolf.css');
  assert.match(roundCss, /--corner-smoothing: 0\.6;/);

  pillDoc.seed['radius-base'].$extensions.consumer = { note: 'keep' };
  await app.write('tokens/seed.json', pillDoc);
  assert.equal((await runCli(['theme', '--radius-base', '6px', '--yes', '--json'], io)).exitCode, 0);
  const pxDoc = JSON.parse(await app.read('tokens/seed.json'));
  assert.equal(pxDoc.seed['radius-base'].$type, 'dimension');
  assert.deepEqual(pxDoc.seed['radius-base'].$value, { value: 6, unit: 'px' });
  assert.equal(pxDoc.seed['radius-base'].$extensions?.['dev.werewolf-ui'], undefined);
  assert.deepEqual(pxDoc.seed['radius-base'].$extensions?.consumer, { note: 'keep' });
  assert.equal(parseSeedDocument(pxDoc)['radius-base'], '6px');
});

test('theme repairs broken requested field while keeping valid fields and metadata', async t => {
  const brokenRadius = await initialized(t);
  const docRadius = JSON.parse(await brokenRadius.app.read('tokens/seed.json'));
  docRadius.seed['radius-base'] = {
    $type: 'dimension',
    $value: { value: 6, unit: 'px' },
    $extensions: { 'dev.werewolf-ui': { preset: 'default' } },
  };
  await brokenRadius.app.write('tokens/seed.json', docRadius);
  const repairedRadius = await runCli(['theme', '--radius-base', '6px', '--yes', '--json'], brokenRadius.io);
  assert.equal(repairedRadius.exitCode, 0, JSON.stringify(repairedRadius.result));
  assert.equal((await runCli(['init', '--yes'], brokenRadius.io)).exitCode, 0);
  assert.equal((await runCli(['theme', '--accent', '#7c5cff', '--yes'], brokenRadius.io)).exitCode, 0);

  for (const mutate of [
    doc => { doc.seed.accent.$value = '#7c5cff'; },
    doc => { doc.seed.accent.$value.hex = '#000000'; },
  ]) {
    const brokenAccent = await initialized(t);
    const docAccent = JSON.parse(await brokenAccent.app.read('tokens/seed.json'));
    mutate(docAccent);
    await brokenAccent.app.write('tokens/seed.json', docAccent);
    const repaired = await runCli(['theme', '--accent', '#7c5cff', '--yes', '--json'], brokenAccent.io);
    assert.equal(repaired.exitCode, 0, JSON.stringify(repaired.result));
    assert.equal(parseSeedDocument(JSON.parse(await brokenAccent.app.read('tokens/seed.json'))).accent, '#7c5cff');
  }
});

test('theme rejects exponential px radius values without touching files and preserves $deprecated', async t => {
  const { app, io } = await initialized(t);
  const seedBefore = await app.read('tokens/seed.json');
  const snapBefore = await snapshot(app);
  for (const bad of ['0.0000001px', '1000000000000000000000px']) {
    const res = await runCli(['theme', '--radius-base', bad, '--yes', '--json'], io);
    assert.equal(res.exitCode, 2);
    assert.equal(res.result.diagnostics[0].code, 'WW_SEED');
    assert.equal(await app.read('tokens/seed.json'), seedBefore);
    assert.deepEqual(await snapshot(app), snapBefore);
  }

  const doc = JSON.parse(seedBefore);
  doc.seed.accent.$deprecated = false;
  await app.write('tokens/seed.json', doc);
  assert.equal((await runCli(['theme', '--accent', '#7c5cff', '--yes', '--json'], io)).exitCode, 0);
  const after = JSON.parse(await app.read('tokens/seed.json'));
  assert.equal(after.seed.accent.$deprecated, false);
});
