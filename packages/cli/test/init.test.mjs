import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { planInit } from '../src/commands/init.mjs';
import { detectProject } from '../src/project.mjs';
import { applyWritePlan } from '../src/write-plan.mjs';
import { createCore } from '../../core/src/index.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const invoke = (app, args = [], io = {}) => runCli(['init', '--yes', '--json', ...args], { cwd: app.root, core, isTTY: false, ...io });
const snapshot = async root => {
  const files = {};
  for (const name of await fs.readdir(root, { recursive: true })) {
    const file = path.join(root, name);
    if ((await fs.lstat(file)).isFile()) files[name] = (await fs.readFile(file)).toString('base64');
  }
  return files;
};

for (const framework of ['vite', 'next']) {
  test(`init in ${framework} is idempotent and preserves existing agent instructions`, async t => {
    const app = await consumer(t, { framework });
    await app.write('AGENTS.md', '\uFEFF# App rules\r\nKeep existing rules.\r\n');
    const first = await invoke(app);
    assert.equal(first.exitCode, 0, JSON.stringify(first.result));
    assert.ok(first.result.data.changedFiles.includes('werewolf.json'));
    const rules = await app.read('AGENTS.md');
    assert.ok(rules.startsWith('\uFEFF# App rules\r\nKeep existing rules.\r\n'));
    assert.match(rules, /draft/);
    assert.match(rules, /npx werewolf-ui/);
    const config = JSON.parse(await app.read('werewolf.json'));
    const css = await app.read(config.css);
    assert.ok(css.indexOf('tailwindcss') < css.indexOf('werewolf.css'));
    assert.match(await app.read('.agents/skills/werewolf-design/SKILL.md'), /Werewolf/);
    assert.match(await app.read('.cursor/rules/werewolf.mdc'), /alwaysApply: true/);
    const before = await snapshot(app.root);
    const second = await invoke(app);
    assert.equal(second.exitCode, 0);
    assert.deepEqual(second.result.data.changedFiles, []);
    assert.deepEqual(await snapshot(app.root), before);
  });
}

test('existing customized DTCG seed keeps every byte and generates its theme', async t => {
  const app = await consumer(t);
  const seed = JSON.parse(await fs.readFile(new URL('../../../tokens/fixtures/seed.violet.json', import.meta.url), 'utf8'));
  seed.$extensions = { owner: 'app' };
  seed.seed.accent.$description = 'Custom accent';
  const bytes = '\uFEFF' + JSON.stringify(seed, null, 4).replaceAll('\n', '\r\n') + '\r\n';
  await app.write('tokens/seed.json', bytes);
  assert.equal((await invoke(app)).exitCode, 0);
  assert.equal(await app.read('tokens/seed.json'), bytes);
  assert.equal(await app.read('styles/werewolf.css'), core.generateTheme({ seed: { accent: '#7c5cff', 'gray-tint': 0.25, 'radius-base': '8px' } }).artifacts[0].content);
});

for (const invalid of ['{', '{"accent":"#111111"}', '{"seed":{"density":{"$value":"compact"}}}', '{"seed":{"accent":{"$type":"color","$value":"bad"}}}']) {
  test(`invalid seed errors without mutation: ${invalid}`, async t => {
    const app = await consumer(t);
    await app.write('tokens/seed.json', invalid);
    const before = await snapshot(app.root);
    const response = await invoke(app);
    assert.equal(response.exitCode, 2);
    assert.equal(response.result.diagnostics[0].code, 'WW_SEED');
    assert.deepEqual(await snapshot(app.root), before);
  });
}

test('missing styling import fails before file or dependency mutation', async t => {
  const app = await consumer(t);
  await app.write('src/index.css', '/* @import "tailwindcss"; */\n.example { content: "@import \\"tailwindcss\\";"; }\n');
  const before = await snapshot(app.root);
  let installs = 0;
  const response = await invoke(app, [], { installDependencies: () => installs++ });
  assert.equal(response.result.diagnostics[0].code, 'WW_CSS_IMPORT');
  assert.equal(response.exitCode, 2);
  assert.equal(installs, 0);
  assert.deepEqual(await snapshot(app.root), before);
});

test('CSS comments, BOM, CRLF and unrelated rules survive insertion exactly', async t => {
  const app = await consumer(t);
  const prefix = '\uFEFF/* Keep @import "tailwindcss"; here */\r\n@import url("tailwindcss"); /* keep comment */\r\n';
  const suffix = '@import "./other.css";\r\n.example { content: "semi;colon"; }\r\n';
  await app.write('src/index.css', prefix + suffix);
  assert.equal((await invoke(app)).exitCode, 0);
  assert.equal(await app.read('src/index.css'), prefix + '@import "../styles/werewolf.css";\r\n' + suffix);
});

test('configured paths produce one relative import and preserve compatible config bytes', async t => {
  const app = await consumer(t);
  const bytes = '\uFEFF{ "schemaVersion": 1, "seed": "theme/seed.json", "output": "src/theme/wolf.css" }\r\n';
  await app.write('werewolf.json', bytes);
  await app.write('src/index.css', '@import "tailwindcss";\n@import "./theme/wolf.css";\n');
  assert.equal((await invoke(app)).exitCode, 0);
  assert.equal(await app.read('werewolf.json'), bytes);
  assert.equal(await app.read('src/index.css'), '@import "tailwindcss";\n@import "./theme/wolf.css";\n');
  assert.ok(await app.read('theme/seed.json'));
});

test('non-TTY conflicts and --yes preserve edited generated files', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app)).exitCode, 0);
  await app.write('styles/werewolf.css', '/* user edits */\n');
  const before = await snapshot(app.root);
  let confirms = 0;
  const response = await invoke(app, [], { confirm: () => confirms++ });
  assert.equal(response.exitCode, 1);
  assert.equal(response.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.match(response.result.diagnostics[0].message, /styles\/werewolf.css/);
  assert.equal(confirms, 0);
  assert.deepEqual(await snapshot(app.root), before);
});

test('pre-existing unmanaged skill and cursor rule conflict rather than replace', async t => {
  const app = await consumer(t);
  await app.write('.agents/skills/werewolf-design/SKILL.md', 'Custom rules\n');
  await app.write('.cursor/rules/werewolf.mdc', 'Custom cursor rules\n');
  const before = await snapshot(app.root);
  assert.equal((await invoke(app)).result.diagnostics[0].code, 'WW_CONFLICT');
  assert.deepEqual(await snapshot(app.root), before);
});

test('init updates its own block while preserving surrounding instructions', async t => {
  const app = await consumer(t);
  await app.write('AGENTS.md', '# Rules\n<!-- werewolf:start -->\nOld managed content\n<!-- werewolf:end -->\nFooter rules\n');
  assert.equal((await invoke(app)).exitCode, 0);
  const rules = await app.read('AGENTS.md');
  assert.ok(rules.startsWith('# Rules\n<!-- werewolf:start -->'));
  assert.ok(rules.endsWith('<!-- werewolf:end -->\nFooter rules\n'));
  assert.ok(!rules.includes('Old managed content'));
});

test('malformed or duplicate managed blocks conflict without mutation', async t => {
  const app = await consumer(t);
  await app.write('AGENTS.md', '<!-- werewolf:start -->\nDo not erase me\n');
  const before = await snapshot(app.root);
  assert.equal((await invoke(app)).result.diagnostics[0].code, 'WW_CONFLICT');
  assert.deepEqual(await snapshot(app.root), before);
});

test('seed changed after plan is a read conflict before CSS commit', async t => {
  const app = await consumer(t);
  const project = await detectProject({ cwd: app.root });
  const plan = await planInit({ project, core });
  await app.write('tokens/seed.json', '{"seed":{}}');
  const before = await snapshot(app.root);
  await assert.rejects(applyWritePlan({ project, plan }), { code: 'WW_CONFLICT' });
  assert.deepEqual(await snapshot(app.root), before);
});

test('agent installation paths cannot escape through symlinks', async t => {
  const app = await consumer(t);
  const outside = await consumer(t);
  await fs.symlink(outside.root, path.join(app.root, '.agents'), 'dir');
  assert.equal((await invoke(app)).result.diagnostics[0].code, 'WW_PATH');
  await assert.rejects(fs.access(path.join(app.root, 'werewolf.json')), { code: 'ENOENT' });
  await assert.rejects(fs.access(path.join(outside.root, 'skills')), { code: 'ENOENT' });
});

test('test mode returns an envelope silently; injected streams serialize once', async t => {
  const app = await consumer(t);
  let output = '';
  let errors = '';
  const response = await invoke(app, [], { stdout: { write: value => output += value }, stderr: { write: value => errors += value } });
  assert.equal(response.exitCode, 0);
  assert.deepEqual(JSON.parse(output), response.result);
  assert.equal(output.split('\n').length, 2);
  assert.equal(errors, '');
});

test('existing seed changes regenerate only unedited managed output', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app)).exitCode, 0);
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  seed.seed.accent.$value = '#7c5cff';
  await app.write('tokens/seed.json', seed);
  const seedBytes = await app.read('tokens/seed.json');
  const response = await invoke(app);
  assert.equal(response.exitCode, 0);
  assert.deepEqual(response.result.data.changedFiles, ['styles/werewolf.css', '.werewolf/managed.json']);
  assert.equal(await app.read('tokens/seed.json'), seedBytes);
  assert.equal(await app.read('styles/werewolf.css'), core.generateTheme({ seed: { accent: '#7c5cff' } }).artifacts[0].content);
});

test('explicit overwrite selects only generated paths; --yes alone never does', async t => {
  const app = await consumer(t);
  await invoke(app);
  await app.write('styles/werewolf.css', 'Edited output');
  assert.equal((await invoke(app, ['--overwrite', 'styles/werewolf.css'])).exitCode, 0);
  assert.equal(await app.read('styles/werewolf.css'), core.generateTheme({ seed: {} }).artifacts[0].content);
  const before = await snapshot(app.root);
  assert.equal((await invoke(app, ['--overwrite', 'tokens/seed.json'])).exitCode, 2);
  assert.deepEqual(await snapshot(app.root), before);
});

test('selected package assets are isolated copies used by init', async t => {
  const app = await consumer(t);
  const assets = core.getInitAssets();
  assets.seed.seed.accent.$value = '#7c5cff';
  assets.rules = 'Selected package rules';
  assert.notEqual(core.getInitAssets().rules, assets.rules);
  const selectedCore = { ...core, getInitAssets: () => structuredClone(assets) };
  assert.equal((await invoke(app, [], { core: selectedCore })).exitCode, 0);
  assert.equal(await app.read('.agents/skills/werewolf-design/SKILL.md'), assets.rules);
  assert.equal(JSON.parse(await app.read('tokens/seed.json')).seed.accent.$value, '#7c5cff');
});

test('incompatible or unknown config and conflicting overrides never mutate files', async t => {
  const app = await consumer(t);
  for (const config of [{ schemaVersion: 2 }, { schemaVersion: 1, unknown: true }, { schemaVersion: 1, output: 'styles/custom.css' }]) {
    await app.write('werewolf.json', config);
    const before = await snapshot(app.root);
    const response = await invoke(app, ['--output', 'styles/different.css']);
    assert.ok([1, 2].includes(response.exitCode));
    assert.deepEqual(await snapshot(app.root), before);
  }
});

for (const text of [
  '@import "tailwindcss";\n@import "../styles/werewolf.css";\n@import "../styles/werewolf.css";',
  '@import "../styles/werewolf.css";\n@import "tailwindcss";',
  '@import "tailwindcss";\n@import "../styles/werewolf.css" screen;',
  '@layer utilities { @import "tailwindcss"; }',
]) {
  test(`ambiguous CSS import fails without mutation: ${text}`, async t => {
    const app = await consumer(t);
    await app.write('src/index.css', text);
    const before = await snapshot(app.root);
    assert.equal((await invoke(app)).result.diagnostics[0].code, 'WW_CSS_IMPORT');
    assert.deepEqual(await snapshot(app.root), before);
  });
}

test('comment-looking bytes inside a quoted import are not treated as comments', async t => {
  const app = await consumer(t);
  const css = '@import "tailwindcss";\n@import "https://example.invalid/a/*keep*/b.css";\n';
  await app.write('src/index.css', css);
  assert.equal((await invoke(app)).exitCode, 0);
  assert.equal(await app.read('src/index.css'), css.replace('\n', '\n@import "../styles/werewolf.css";\n'));
});

test('imports after a style rule are rejected before generating unusable CSS', async t => {
  const app = await consumer(t);
  await app.write('src/index.css', '.example { display: block; }\n@import "tailwindcss";\n');
  const before = await snapshot(app.root);
  assert.equal((await invoke(app)).result.diagnostics[0].code, 'WW_CSS_IMPORT');
  assert.deepEqual(await snapshot(app.root), before);
});

test('CLI argument errors, explicit cwd and no dependency subprocess', async t => {
  const app = await consumer(t);
  for (const args of [['--unknown'], ['--css'], ['--css', 'src/index.css', '--css', 'src/index.css'], ['--overwrite']]) {
    assert.equal((await invoke(app, args)).result.diagnostics[0].code, 'WW_ARGUMENT');
  }
  let installs = 0;
  const response = await runCli(['init', '--cwd', app.root, '--yes', '--json'], { cwd: '/', core, isTTY: false, installDependencies: () => installs++ });
  assert.equal(response.exitCode, 0);
  assert.equal(installs, 0);
});

test('reserved config targets cannot replace agent files or config', async t => {
  const app = await consumer(t);
  const before = await snapshot(app.root);
  const response = await invoke(app, ['--output', 'AGENTS.md']);
  assert.equal(response.exitCode, 2);
  assert.equal(response.result.diagnostics[0].code, 'WW_PROJECT_CONFIG');
  assert.deepEqual(await snapshot(app.root), before);
});

test('Windows-style config paths use portable relative imports and remain idempotent', async t => {
  const app = await consumer(t);
  await app.write('werewolf.json', { schemaVersion: 1, css: 'src\\index.css', seed: 'tokens\\seed.json', output: 'styles\\werewolf.css' });
  assert.equal((await invoke(app)).exitCode, 0);
  assert.equal(await app.read('src/index.css'), '@import "tailwindcss";\n@import "../styles/werewolf.css";\n');
  assert.deepEqual((await invoke(app)).result.data.changedFiles, []);
});

test('inline block markers fail closed rather than removing unrelated instruction text', async t => {
  const app = await consumer(t);
  await app.write('AGENTS.md', 'Keep this <!-- werewolf:start --> note\nInstructions\n<!-- werewolf:end --> footer');
  const before = await snapshot(app.root);
  assert.equal((await invoke(app)).result.diagnostics[0].code, 'WW_CONFLICT');
  assert.deepEqual(await snapshot(app.root), before);
});

test('invalid UTF-8 surrounding bytes are refused instead of being rewritten', async t => {
  const app = await consumer(t);
  await fs.writeFile(path.join(app.root, 'AGENTS.md'), Buffer.from([0xff, 0x0a]));
  const before = await snapshot(app.root);
  assert.equal((await invoke(app)).result.diagnostics[0].code, 'WW_CONFLICT');
  assert.deepEqual(await snapshot(app.root), before);
});

test('an existing bare relative theme import is not duplicated', async t => {
  const app = await consumer(t);
  await app.write('werewolf.json', { schemaVersion: 1, output: 'src/theme/werewolf.css' });
  const css = '@import "tailwindcss";\n@import "theme/werewolf.css";\n';
  await app.write('src/index.css', css);
  assert.equal((await invoke(app)).exitCode, 0);
  assert.equal(await app.read('src/index.css'), css);
});

test('a single quote in a double-quoted theme path stays idempotent', async t => {
  const app = await consumer(t);
  await app.write('werewolf.json', { schemaVersion: 1, output: "styles/app's theme.css" });
  assert.equal((await invoke(app)).exitCode, 0);
  const second = await invoke(app);
  assert.equal(second.exitCode, 0, JSON.stringify(second.result));
  assert.deepEqual(second.result.data.changedFiles, []);
});
