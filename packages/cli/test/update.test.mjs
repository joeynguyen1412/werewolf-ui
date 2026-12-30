import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { createCatalog } from '../../core/src/catalog.mjs';

const dataUrl = new URL('../../core/data/manifest.json', import.meta.url);
const core = await createCore({ dataUrl });
const manifest = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
const BUTTON = 'src/components/ui/button.tsx';
const INPUT = 'src/components/ui/input.tsx';
const UTILS = 'src/lib/utils.ts';
const CSS = 'styles/werewolf.css';

/** The same catalog one release later: `change` edits a copy of the items of one framework. */
function nextRelease(change, { framework = 'react', css = '' } = {}) {
  const items = structuredClone(framework === 'react' ? manifest.items : manifest.frameworks[framework].items);
  change(new Map(items.map(item => [item.name, item])), items);
  const next = framework === 'react' ? { ...manifest, items }
    : { ...manifest, frameworks: { ...manifest.frameworks, [framework]: { ...manifest.frameworks[framework], items } } };
  return { ...core, ...createCatalog({ ...next, dataVersion: '9.9.9' }), generateTheme: options => {
    const theme = core.generateTheme(options);
    return { ...theme, artifacts: theme.artifacts.map(file => file.path === 'web/tailwind.css' ? { ...file, content: file.content + css } : file) };
  } };
}
const append = (item, suffix, text = '\n// next release\n') => { const file = item.files.find(entry => entry.path.endsWith(suffix)); file.content += text; };

async function installed(t, names, framework = 'vite') {
  const app = await consumer(t, { framework });
  const installs = [];
  const io = { cwd: app.root, core, isTTY: false, env: {}, installDependencies: async ({ specs }) => {
    installs.push(specs);
    const packageJson = JSON.parse(await app.read('package.json'));
    for (const spec of specs) packageJson.dependencies[spec.slice(0, spec.lastIndexOf('@'))] = spec.slice(spec.lastIndexOf('@') + 1);
    await app.write('package.json', packageJson);
    return { installed: specs };
  } };
  for (const argv of [['init', '--yes'], ['add', ...names, '--yes']]) {
    const { exitCode, result } = await runCli(argv, io);
    assert.equal(exitCode, 0, JSON.stringify(result));
  }
  installs.length = 0;
  const update = async (release, ...flags) => {
    const { exitCode, result } = await runCli(['update', ...flags, '--json'], { ...io, core: release });
    assert.equal(exitCode, 0, JSON.stringify(result));
    return result.data;
  };
  return { app, io, installs, update };
}
const paths = entries => entries.map(entry => entry.path);

test('update previews without writing, then --apply replaces files nobody edited', async t => {
  const { app, update } = await installed(t, ['button', 'input']);
  const release = nextRelease(items => append(items.get('button'), 'button.tsx'), { css: '/* next tokens */\n' });
  const before = await Promise.all([BUTTON, CSS, '.werewolf/managed.json'].map(app.read));
  const preview = await update(release);
  assert.equal(preview.applied, false);
  assert.equal(preview.version, '9.9.9');
  assert.deepEqual(preview.updated, [BUTTON, CSS]);
  assert.deepEqual([preview.changedFiles, preview.added, preview.kept, preview.removed, preview.notInCatalog, preview.dependencies], [[], [], [], [], [], []]);
  assert.deepEqual(await Promise.all([BUTTON, CSS, '.werewolf/managed.json'].map(app.read)), before);

  const applied = await update(release, '--apply');
  assert.equal(applied.applied, true);
  assert.deepEqual(applied.changedFiles, [CSS, BUTTON, '.werewolf/managed.json']);
  assert.match(await app.read(BUTTON), /next release/);
  assert.match(await app.read(CSS), /next tokens/);
  const again = await update(release, '--apply');
  assert.deepEqual([again.updated, again.changedFiles], [[], []]);
});

test('update never writes an edited file, and names the components on the new version that use it', async t => {
  const { app, update } = await installed(t, ['button', 'input']);
  await app.write(UTILS, await app.read(UTILS) + '// mine\n');
  await app.write(INPUT, await app.read(INPUT) + '// mine\n');
  await app.write(CSS, await app.read(CSS) + '/* mine */\n');
  const release = nextRelease(items => { append(items.get('button'), 'button.tsx'); append(items.get('utils'), 'lib/utils.ts'); }, { css: '/* next */\n' });
  const result = await update(release, '--apply');
  assert.deepEqual(result.updated, [BUTTON]);
  assert.deepEqual(result.kept, [{ path: UTILS, usedBy: ['button'] }, { path: CSS, usedBy: [] }],
    'input was edited but its catalog source did not change, so it is not reported');
  assert.match(await app.read(UTILS), /\/\/ mine\n$/);
  assert.match(await app.read(CSS), /\/\* mine \*\/\n$/);
});

test('a file merged by hand into the new version counts as unedited from then on', async t => {
  const { app, update } = await installed(t, ['button']);
  await app.write(BUTTON, await app.read(BUTTON) + '\n// second\n');
  const second = nextRelease(items => append(items.get('button'), 'button.tsx', '\n// second\n'));
  assert.deepEqual((await update(second, '--apply')).updated, []);
  const third = nextRelease(items => append(items.get('button'), 'button.tsx', '\n// third\n'));
  assert.deepEqual((await update(third)).updated, [BUTTON]);
});

test('CRLF line endings are not an edit, stay CRLF, and update again for a teammate on LF', async t => {
  const { app, update } = await installed(t, ['button']);
  const crlf = text => text.replaceAll('\n', '\r\n');
  await app.write(BUTTON, crlf(await app.read(BUTTON)));
  assert.deepEqual((await update(core)).updated, []);
  await update(nextRelease(items => append(items.get('button'), 'button.tsx', '\n// second\n')), '--apply');
  const written = await app.read(BUTTON);
  assert.match(written, /\/\/ second\r\n$/);
  assert.doesNotMatch(written, /[^\r]\n/);
  await app.write(BUTTON, written.replaceAll('\r\n', '\n'));
  assert.deepEqual((await update(nextRelease(items => append(items.get('button'), 'button.tsx', '\n// third\n')))).updated, [BUTTON]);
});

test('update adds the files and packages a new version needs', async t => {
  const { app, installs, update } = await installed(t, ['button']);
  const release = nextRelease((items, all) => {
    append(items.get('button'), 'button.tsx');
    items.get('button').registryDependencies.push('glow');
    items.get('button').dependencies.push('left-pad@1.3.0');
    all.push({ name: 'glow', type: 'registry:lib', dependencies: [], registryDependencies: [],
      files: [{ path: 'registry/werewolf/lib/glow.ts', type: 'registry:lib', content: 'export const glow = 1\n' }] });
  });
  const preview = await update(release);
  assert.deepEqual([preview.added, preview.dependencies], [['src/lib/glow.ts'], ['left-pad@1.3.0']]);
  assert.deepEqual(installs, []);
  const applied = await update(release, '--apply');
  assert.deepEqual(installs, [['left-pad@1.3.0']]);
  assert.deepEqual(applied.installedDependencies, ['left-pad@1.3.0']);
  assert.equal(await app.read('src/lib/glow.ts'), 'export const glow = 1\n');
});

test('an unrecorded file at a path the new version needs is kept', async t => {
  const { app, update } = await installed(t, ['button']);
  await app.write('src/lib/glow.ts', 'my own file\n');
  const release = nextRelease((items, all) => {
    append(items.get('button'), 'button.tsx');
    items.get('button').registryDependencies.push('glow');
    all.push({ name: 'glow', type: 'registry:lib', dependencies: [], registryDependencies: [],
      files: [{ path: 'registry/werewolf/lib/glow.ts', type: 'registry:lib', content: 'export const glow = 1\n' }] });
  });
  assert.deepEqual((await update(release, '--apply')).kept, [{ path: 'src/lib/glow.ts', usedBy: ['button'] }]);
  assert.equal(await app.read('src/lib/glow.ts'), 'my own file\n');
});

test('a deleted component is not installed again', async t => {
  const { app, update } = await installed(t, ['button', 'input']);
  await fs.unlink(path.join(app.root, INPUT));
  const result = await update(nextRelease(items => { append(items.get('button'), 'button.tsx'); append(items.get('input'), 'input.tsx'); }), '--apply');
  assert.deepEqual([result.updated, result.added], [[BUTTON], []]);
  await assert.rejects(app.read(INPUT), { code: 'ENOENT' });
});

test('removed components and files from elsewhere are listed and left alone', async t => {
  const { app, update } = await installed(t, ['button']);
  const ledger = JSON.parse(await app.read('.werewolf/managed.json'));
  for (const file of ['src/components/ui/filter-bar.tsx', 'src/components/ui/hero.tsx']) {
    await app.write(file, 'old\n');
    ledger.files[file] = 'a'.repeat(64);
  }
  ledger.files['Sources/Generated/WerewolfButton.swift'] = { hash: 'b'.repeat(64), platform: 'ios' };
  await app.write('.werewolf/managed.json', ledger);
  const result = await update(core, '--apply');
  assert.deepEqual(paths(result.removed), ['src/components/ui/filter-bar.tsx']);
  assert.match(result.removed[0].replacement, /Input, Select and Button/);
  assert.deepEqual(result.notInCatalog, ['src/components/ui/hero.tsx']);
  assert.equal(await app.read('src/components/ui/filter-bar.tsx'), 'old\n');
});

for (const framework of ['vue', 'svelte', 'angular']) {
  test(`update follows the ${framework} catalog`, async t => {
    const { update } = await installed(t, ['button'], framework);
    assert.deepEqual((await update(core)).updated, [], 'a fresh install is up to date');
    const release = nextRelease(items => { items.get('button').files[0].content += '\n// next\n'; }, { framework });
    const { updated } = await update(release, '--apply');
    assert.equal(updated.length, 1);
    assert.match(updated[0], /components\/ui\/button/);
  });
}

test('a failed package install writes no component file', async t => {
  const { app, io } = await installed(t, ['button']);
  const before = await app.read(BUTTON);
  const release = nextRelease(items => { append(items.get('button'), 'button.tsx'); items.get('button').dependencies.push('left-pad@1.3.0'); });
  const { exitCode, result } = await runCli(['update', '--apply', '--json'], { ...io, core: release, installDependencies: async () => { throw new Error('offline'); } });
  assert.equal(exitCode, 1);
  assert.equal(result.diagnostics[0].code, 'WW_INSTALL');
  assert.equal(await app.read(BUTTON), before);
});

test('a package conflict names update, not add', async t => {
  const { io } = await installed(t, ['button']);
  const release = nextRelease(items => { append(items.get('button'), 'button.tsx'); items.get('button').dependencies.push('react@^99.0.0'); });
  const { exitCode, result } = await runCli(['update', '--json'], { ...io, core: release });
  assert.equal(exitCode, 2);
  assert.equal(result.diagnostics[0].code, 'WW_DEPENDENCY_CONFLICT');
  assert.match(result.diagnostics[0].message, /npx werewolf-ui update/);
});

test('preview needs init but no lockfile, and update takes no names', async t => {
  const empty = await consumer(t);
  const uninitialized = await runCli(['update', '--json'], { cwd: empty.root, core });
  assert.equal(uninitialized.result.diagnostics[0].code, 'WW_NOT_INITIALIZED');
  const { app, io, update } = await installed(t, ['button']);
  await fs.unlink(path.join(app.root, 'package-lock.json'));
  assert.deepEqual((await update(core)).updated, []);
  for (const argv of [['update', 'button'], ['update', '--overwrite', BUTTON], ['update', '--apply', '--apply']]) {
    const { exitCode, result } = await runCli([...argv, '--json'], io);
    assert.equal(exitCode, 2, argv.join(' '));
    assert.equal(result.diagnostics[0].code, 'WW_ARGUMENT');
  }
});

test('the text report says what happens to each file and how to apply it', async t => {
  const { app, io } = await installed(t, ['button', 'input']);
  await app.write(UTILS, await app.read(UTILS) + '// mine\n');
  const run = async (release, ...flags) => {
    let text = '';
    const stream = { write: chunk => { text += chunk; } };
    await runCli(['update', ...flags], { ...io, core: release, stdout: stream, stderr: stream });
    return text;
  };
  const release = nextRelease(items => { append(items.get('button'), 'button.tsx'); append(items.get('utils'), 'lib/utils.ts'); });
  const preview = await run(release);
  assert.match(preview, /^Werewolf 9\.9\.9: preview, nothing was written\.\n/);
  assert.match(preview, /Update 1 file you have not edited:\n {2}src\/components\/ui\/button\.tsx\n/);
  assert.match(preview, /Keep 1 file you edited or created[^\n]*\n {2}src\/lib\/utils\.ts \(used by button, input\)\n/);
  assert.match(preview, /npx werewolf-ui update --apply/);
  const applied = await run(release, '--apply');
  assert.match(applied, /^Werewolf 9\.9\.9: updated\.\n/);
  assert.doesNotMatch(applied, /--apply/);
  assert.match(await run(release), /^Werewolf 9\.9\.9: only files you edited are behind\.\nKeep 1 file[^\n]*\n {2}src\/lib\/utils\.ts \(used by button, input\)/);
  await app.write(UTILS, (await app.read(UTILS)).replace('// mine\n', '\n// next release\n'));
  assert.equal(await run(release), 'Werewolf 9.9.9: installed components are up to date.\n');
});
