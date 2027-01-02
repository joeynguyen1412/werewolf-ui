import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { planInit } from '../src/commands/init.mjs';
import { detectProject } from '../src/project.mjs';
import { applyWritePlan } from '../src/write-plan.mjs';
import { createCore } from '../../core/src/index.mjs';
import { formatSeedToken, parseSeedDocument } from '../../tokens/src/seed.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const invoke = (app, args = [], io = {}) => runCli(['init', '--yes', '--json', ...args], { cwd: app.root, core, isTTY: false, env: {}, ...io });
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
    assert.deepEqual(config.platforms, ['web']);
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

for (const invalid of [
  '{',
  '{"accent":"#111111"}',
  '{"seed":{"density":{"$value":"compact"}}}',
  '{"seed":{"accent":{"$type":"color","$value":"bad"}}}',
  '{"seed":{"accent":{"$type":"color","$value":"#7c5cff"}}}',
  '{"seed":{"radius-base":{"$type":"string","$value":"default"}}}',
]) {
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

test('init lists every unmet requirement in one diagnostic and writes nothing', async t => {
  const app = await consumer(t);
  await app.write('package.json', { name: 'consumer-fixture', private: true, type: 'module', devDependencies: { vite: '^6.0.0' } });
  await app.write('tsconfig.json', { compilerOptions: {} });
  await app.write('src/index.css', 'body { margin: 0; }\n');
  const before = await snapshot(app.root);
  const response = await invoke(app);
  assert.equal(response.exitCode, 2);
  assert.equal(response.result.diagnostics.length, 1);
  const [diagnostic] = response.result.diagnostics;
  assert.equal(diagnostic.code, 'WW_PROJECT_REQUIREMENTS');
  assert.deepEqual(diagnostic.details.failures.map(failure => failure.code), ['WW_PROJECT_VERSION', 'WW_PROJECT_VERSION', 'WW_CSS_IMPORT', 'WW_PROJECT_ALIAS']);
  assert.match(diagnostic.details.failures[0].message, /react/);
  assert.match(diagnostic.details.failures[1].message, /tailwindcss/);
  for (const failure of diagnostic.details.failures) assert.ok(diagnostic.message.includes(`- ${failure.code}: ${failure.message}`));
  let errors = '';
  const text = await runCli(['init', '--yes'], { cwd: app.root, core, isTTY: false, env: {}, stdout: { write: () => {} }, stderr: { write: value => errors += value } });
  assert.equal(text.exitCode, 2);
  assert.match(errors, /^WW_PROJECT_REQUIREMENTS: 4 project requirements are not met/);
  assert.equal(errors.match(/^- WW_/gm).length, 4);
  assert.deepEqual(await snapshot(app.root), before);
});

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
  seed.seed.accent = formatSeedToken('accent', '#7c5cff', seed.seed.accent);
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
  assets.seed.seed.accent = formatSeedToken('accent', '#7c5cff', assets.seed.seed.accent);
  assets.skill.files['SKILL.md'] = 'Selected package rules';
  assert.notEqual(core.getInitAssets().skill.files['SKILL.md'], assets.skill.files['SKILL.md']);
  const selectedCore = { ...core, getInitAssets: () => structuredClone(assets) };
  assert.equal((await invoke(app, [], { core: selectedCore })).exitCode, 0);
  assert.equal(await app.read('.agents/skills/werewolf-design/SKILL.md'), 'Selected package rules');
  assert.equal(await app.read('.agents/skills/werewolf-design/references/type.md'), assets.skill.files['references/type.md']);
  assert.equal(parseSeedDocument(JSON.parse(await app.read('tokens/seed.json'))).accent, '#7c5cff');
});

test('an old single skill file is replaced and the references are added', async t => {
  const app = await consumer(t);
  const old = 'Old single skill\n';
  await app.write('.agents/skills/werewolf-design/SKILL.md', old);
  await app.write('.werewolf/managed.json', JSON.stringify({ schemaVersion: 1, files: {
    '.agents/skills/werewolf-design/SKILL.md': createHash('sha256').update(old).digest('hex'),
  } }, null, 2) + '\n');
  const response = await invoke(app);
  assert.equal(response.exitCode, 0, JSON.stringify(response.result));
  const skill = core.getInitAssets().skill.files;
  assert.equal(await app.read('.agents/skills/werewolf-design/SKILL.md'), skill['SKILL.md']);
  assert.equal(await app.read('.agents/skills/werewolf-design/references/surfaces.md'), skill['references/surfaces.md']);
  const again = await invoke(app);
  assert.deepEqual(again.result.data.changedFiles, []);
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

const AGENT_FILES = ['CLAUDE.md', '.claude/skills/werewolf-design/SKILL.md', '.github/instructions/werewolf.instructions.md',
  '.windsurf/rules/werewolf.md', 'GEMINI.md', '.clinerules/werewolf.md', '.cursor/rules/werewolf.mdc'];
const AGENT_ORDER = ['claude', 'copilot', 'windsurf', 'gemini', 'cline', 'cursor', 'codex', 'jules', 'amp', 'other'];
const exists = (app, file) => fs.access(path.join(app.root, file)).then(() => true, () => false);

test('no flag and nothing detected writes exactly the previous default files and hints at --agent', async t => {
  const app = await consumer(t);
  const response = await invoke(app);
  assert.equal(response.exitCode, 0, JSON.stringify(response.result));
  assert.deepEqual(response.result.data.changedFiles, ['werewolf.json', 'tokens/seed.json', 'styles/werewolf.css',
    '.agents/skills/werewolf-design/SKILL.md',
    '.agents/skills/werewolf-design/references/type.md',
    '.agents/skills/werewolf-design/references/spacing.md',
    '.agents/skills/werewolf-design/references/surfaces.md',
    '.agents/skills/werewolf-design/references/motion.md',
    '.agents/skills/werewolf-design/references/size-loading.md',
    '.agents/skills/werewolf-design/references/glass.md',
    '.agents/skills/werewolf-design/references/layout.md',
    '.agents/skills/werewolf-design/references/identity.md',
    '.agents/skills/werewolf-design/references/review.md',
    '.agents/skills/werewolf-design/references/refine.md',
    '.agents/skills/werewolf-design/references/native.md',
    '.cursor/rules/werewolf.mdc', 'src/index.css', 'AGENTS.md', '.werewolf/managed.json']);
  assert.deepEqual(response.result.data.agents, { selected: ['cursor'], source: 'default', sources: { cursor: 'default' }, detected: { env: [], marker: [], signals: [] } });
  assert.ok(response.result.data.files.every(file => file.action === (file.path === 'src/index.css' ? 'updated' : 'created')));
  assert.deepEqual(response.result.data.conflicts, []);
  assert.match(response.result.data.hints[0], /--agent/);
  const project = await detectProject({ cwd: app.root });
  for (const file of response.result.data.changedFiles.filter(file => file !== 'werewolf.json' && file !== 'tokens/seed.json' && file !== 'src/index.css')) {
    const plan = await planInit({ project, core });
    assert.ok(plan.files.find(entry => entry.path === file).after.equals(await fs.readFile(path.join(app.root, file))), file);
  }
  for (const file of AGENT_FILES.filter(file => file !== '.cursor/rules/werewolf.mdc')) assert.equal(await exists(app, file), false, file);
});

test('--agent all writes every agent file and a second run changes zero bytes', async t => {
  const app = await consumer(t);
  const first = await invoke(app, ['--agent', 'all']);
  assert.equal(first.exitCode, 0, JSON.stringify(first.result));
  assert.equal(first.result.data.agents.source, 'flag');
  assert.deepEqual(first.result.data.agents.selected, ['claude', 'copilot', 'windsurf', 'gemini', 'cline', 'cursor', 'codex', 'jules', 'amp']);
  for (const file of AGENT_FILES) assert.ok(await exists(app, file), file);
  assert.equal(await exists(app, '.github/copilot-instructions.md'), false);
  assert.ok(first.result.data.hints.some(hint => /context\.fileName/.test(hint)));
  const before = await snapshot(app.root);
  const second = await invoke(app, ['--agent', 'all']);
  assert.equal(second.exitCode, 0);
  assert.deepEqual(second.result.data.changedFiles, []);
  assert.ok(second.result.data.files.every(file => file.action === 'unchanged'));
  assert.deepEqual(await snapshot(app.root), before);
});

test('--agent accepts comma lists and repeats', async t => {
  const app = await consumer(t);
  const response = await invoke(app, ['--agent', 'gemini,cline', '--agent', 'claude']);
  assert.equal(response.exitCode, 0, JSON.stringify(response.result));
  assert.deepEqual(response.result.data.agents.selected, ['claude', 'gemini', 'cline']);
  assert.equal(await exists(app, '.cursor/rules/werewolf.mdc'), false);
});

test('agent frontmatter and pointer files use the documented formats', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app, ['--agent', 'all'])).exitCode, 0);
  assert.match(await app.read('.github/instructions/werewolf.instructions.md'), /^---\napplyTo: "\*\*"\n---\n/);
  assert.match(await app.read('.windsurf/rules/werewolf.md'), /^---\ntrigger: always_on\n---\n/);
  assert.match(await app.read('.cursor/rules/werewolf.mdc'), /^---\n[\s\S]*alwaysApply: true\n---\n/);
  const cline = await app.read('.clinerules/werewolf.md');
  assert.ok(!cline.startsWith('---'));
  assert.match(cline, /AGENTS\.md/);
  const skill = await app.read('.claude/skills/werewolf-design/SKILL.md');
  assert.match(skill, /^---\nname: werewolf-design\ndescription: \S/);
  assert.equal(skill, await app.read('.agents/skills/werewolf-design/SKILL.md'));
  assert.match(await app.read('CLAUDE.md'), /<!-- werewolf:start -->\n@AGENTS\.md\n<!-- werewolf:end -->/);
  assert.match(await app.read('GEMINI.md'), /<!-- werewolf:start -->\n@\.\/AGENTS\.md\n<!-- werewolf:end -->/);
});

for (const [marker, agent, isDirectory] of [
  ['CLAUDE.md', 'claude'], ['.claude', 'claude', true], ['.github/instructions', 'copilot', true], ['.github/copilot-instructions.md', 'copilot'],
  ['.windsurf', 'windsurf', true], ['.windsurfrules', 'windsurf'], ['.devin/rules', 'windsurf', true], ['GEMINI.md', 'gemini'], ['.gemini', 'gemini', true],
  ['.clinerules', 'cline', true], ['.cline', 'cline', true], ['.cursor', 'cursor', true], ['.cursorrules', 'cursor'],
]) {
  test(`marker ${marker} detects ${agent}`, async t => {
    const app = await consumer(t);
    if (isDirectory) await fs.mkdir(path.join(app.root, marker), { recursive: true });
    else await app.write(marker, '# Existing\n');
    const response = await invoke(app);
    assert.equal(response.exitCode, 0, JSON.stringify(response.result));
    assert.deepEqual(response.result.data.agents.selected, [...new Set([agent, 'cursor'])].sort((a, b) => AGENT_ORDER.indexOf(a) - AGENT_ORDER.indexOf(b)));
    assert.equal(response.result.data.agents.source, 'marker');
    assert.equal(response.result.data.agents.sources[agent], 'marker');
    assert.ok(await exists(app, '.cursor/rules/werewolf.mdc'), 'Cursor rule is kept without --agent');
    assert.match(response.result.data.hints[0], /--agent/);
  });
}

for (const [name, value, agent, confidence] of [['CLAUDE_CODE_CHILD_SESSION', '1', 'claude', 'docs'], ['CLAUDECODE', '1', 'claude', 'docs'],
  ['GEMINI_CLI', '1', 'gemini', 'docs'], ['CURSOR_AGENT', '1', 'cursor', 'docs'], ['CODEX_THREAD_ID', 'abc', 'codex', 'source'],
  ['CODEX_SESSION_ID', 'abc', 'codex', 'source'], ['AI_AGENT', 'github_copilot_vscode_agent', 'copilot', 'source'],
  ['CLINE_ACTIVE', 'true', 'cline', 'source']]) {
  test(`environment variable ${name} detects ${agent}`, async t => {
    const app = await consumer(t);
    const response = await invoke(app, [], { env: { [name]: value } });
    assert.equal(response.exitCode, 0, JSON.stringify(response.result));
    const selected = AGENT_ORDER.filter(id => id === agent || id === 'cursor');
    assert.deepEqual(response.result.data.agents, { selected, source: 'env',
      sources: Object.fromEntries([[agent, 'env'], ...(agent === 'cursor' ? [] : [['cursor', 'default']])]),
      detected: { env: [agent], marker: [], signals: [{ agent, signal: name, confidence }] } });
    assert.ok(await exists(app, '.cursor/rules/werewolf.mdc'));
  });
}

for (const env of [{ WINDSURF_CASCADE_TERMINAL: '1' }, { CURSOR_TRACE_ID: 'abc' }, { CLINE_ACTIVE: '1' }, { AI_AGENT: 'other' }, { CLAUDECODE: '' }]) {
  test(`unconfirmed or partial signal ${Object.keys(env)[0]} falls back to the default`, async t => {
    const app = await consumer(t);
    const response = await invoke(app, [], { env });
    assert.equal(response.result.data.agents.source, 'default');
  });
}

test('--agent other writes AGENTS.md and the skill only', async t => {
  const app = await consumer(t);
  const response = await invoke(app, ['--agent', 'other']);
  assert.equal(response.exitCode, 0);
  assert.deepEqual(response.result.data.agents.selected, ['other']);
  for (const file of AGENT_FILES) assert.equal(await exists(app, file), false, file);
  assert.ok(await exists(app, 'AGENTS.md'));
});

test('conflicts under --yes --json exit non-zero, list every path and write nothing', async t => {
  const app = await consumer(t);
  await app.write('.clinerules/werewolf.md', 'Mine\n');
  await app.write('.cursor/rules/werewolf.mdc', 'Mine\n');
  const before = await snapshot(app.root);
  const response = await invoke(app, ['--agent', 'cline,cursor']);
  assert.equal(response.exitCode, 1);
  assert.deepEqual(response.result.diagnostics[0].details.conflicts.map(item => item.path).sort(), ['.clinerules/werewolf.md', '.cursor/rules/werewolf.mdc']);
  assert.deepEqual(await snapshot(app.root), before);
});

test('--agent replaces detection; without it env and markers add to Cursor', async t => {
  const app = await consumer(t);
  await app.write('GEMINI.md', '# Gemini\n');
  const fromEnv = await invoke(app, [], { env: { CLAUDECODE: '1' } });
  assert.equal(fromEnv.result.data.agents.source, 'env');
  assert.deepEqual(fromEnv.result.data.agents.selected, ['claude', 'gemini', 'cursor']);
  assert.deepEqual(fromEnv.result.data.agents.sources, { claude: 'env', gemini: 'marker', cursor: 'default' });
  const fromFlag = await invoke(app, ['--agent', 'cline'], { env: { CLAUDECODE: '1' } });
  assert.equal(fromFlag.result.data.agents.source, 'flag');
  assert.deepEqual(fromFlag.result.data.agents.selected, ['cline']);
  assert.ok(await exists(app, 'CLAUDE.md'), 'files of unselected agents are never deleted');
});

for (const value of ['foo', 'claude,foo', ',']) {
  test(`invalid --agent ${value} exits 2 and writes nothing`, async t => {
    const app = await consumer(t);
    const before = await snapshot(app.root);
    const response = await invoke(app, ['--agent', value]);
    assert.equal(response.exitCode, 2);
    assert.equal(response.result.diagnostics[0].code, 'WW_PROJECT_CONFIG');
    assert.deepEqual(await snapshot(app.root), before);
  });
}

test('CLAUDE.md user content gets only the block with BOM and CRLF preserved', async t => {
  const app = await consumer(t);
  const user = '\uFEFF# Claude rules\r\nKeep these.\r\n';
  await app.write('CLAUDE.md', user);
  assert.equal((await invoke(app, ['--agent', 'claude'])).exitCode, 0);
  assert.equal(await app.read('CLAUDE.md'), user + '\r\n<!-- werewolf:start -->\r\n@AGENTS.md\r\n<!-- werewolf:end -->\r\n');
  assert.deepEqual((await invoke(app, ['--agent', 'claude'])).result.data.changedFiles, []);
});

test('CLAUDE.md that already imports AGENTS.md gets no block', async t => {
  const app = await consumer(t);
  const user = '# Claude\n@AGENTS.md\n';
  await app.write('CLAUDE.md', user);
  const response = await invoke(app, ['--agent', 'claude']);
  assert.equal(response.exitCode, 0);
  assert.equal(await app.read('CLAUDE.md'), user);
  assert.ok(response.result.data.skippedFiles.includes('CLAUDE.md'));
});

for (const file of ['CLAUDE.md', 'GEMINI.md']) {
  test(`broken markers in ${file} conflict and name the file`, async t => {
    const app = await consumer(t);
    await app.write(file, '<!-- werewolf:start -->\nKeep me\n');
    const before = await snapshot(app.root);
    const response = await invoke(app, ['--agent', 'claude,gemini']);
    assert.equal(response.result.diagnostics[0].code, 'WW_CONFLICT');
    assert.match(response.result.diagnostics[0].message, new RegExp(file.replace('.', '\\.')));
    assert.deepEqual(await snapshot(app.root), before);
  });
}

test('pre-existing agent pointer files outside the ledger conflict', async t => {
  const app = await consumer(t);
  await app.write('.github/instructions/werewolf.instructions.md', 'Mine\n');
  const before = await snapshot(app.root);
  const response = await invoke(app, ['--agent', 'copilot']);
  assert.equal(response.exitCode, 1);
  assert.equal(response.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.match(JSON.stringify(response.result.diagnostics), /werewolf\.instructions\.md/);
  assert.deepEqual(await snapshot(app.root), before);
});

test('edited generated agent file conflicts with --yes; --overwrite writes it', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app, ['--agent', 'windsurf'])).exitCode, 0);
  const expected = await app.read('.windsurf/rules/werewolf.md');
  await app.write('.windsurf/rules/werewolf.md', 'Edited\n');
  const conflict = await invoke(app, ['--agent', 'windsurf']);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('.windsurf/rules/werewolf.md'), 'Edited\n');
  assert.equal((await invoke(app, ['--agent', 'windsurf', '--overwrite', '.windsurf/rules/werewolf.md'])).exitCode, 0);
  assert.equal(await app.read('.windsurf/rules/werewolf.md'), expected);
});

test('ledger-owned unmodified agent files update in place', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app, ['--agent', 'claude'])).exitCode, 0);
  const assets = core.getInitAssets();
  const next = structuredClone(assets);
  next.skill.files['SKILL.md'] += '\nNew rule.\n';
  const selectedCore = { ...core, getInitAssets: () => structuredClone(next) };
  const response = await invoke(app, ['--agent', 'claude'], { core: selectedCore });
  assert.equal(response.exitCode, 0, JSON.stringify(response.result));
  assert.ok(response.result.data.changedFiles.includes('.claude/skills/werewolf-design/SKILL.md'));
  assert.match(await app.read('.claude/skills/werewolf-design/SKILL.md'), /New rule\./);
});

test('an existing .devin directory receives the windsurf rule under .devin/rules', async t => {
  const app = await consumer(t);
  await fs.mkdir(path.join(app.root, '.devin'));
  assert.equal((await invoke(app, ['--agent', 'windsurf'])).exitCode, 0);
  assert.match(await app.read('.devin/rules/werewolf.md'), /^---\ntrigger: always_on\n---\n/);
  assert.equal(await exists(app, '.windsurf/rules/werewolf.md'), false);
});

for (const [flag, target] of [['--output', 'CLAUDE.md'], ['--output', '.github/instructions/werewolf.instructions.md'], ['--css', 'GEMINI.md'], ['--css', '.clinerules/werewolf.md']]) {
  test(`${flag} ${target} cannot replace an agent file`, async t => {
    const app = await consumer(t);
    if (flag === '--css') await app.write(target, '@import "tailwindcss";\n');
    const before = await snapshot(app.root);
    const response = await invoke(app, [flag, target]);
    assert.equal(response.exitCode, 2);
    assert.equal(response.result.diagnostics[0].code, 'WW_PROJECT_CONFIG');
    assert.deepEqual(await snapshot(app.root), before);
  });
}

test('--yes --json never prompts and lists agents and files', async t => {
  const app = await consumer(t);
  let prompts = 0;
  let output = '';
  const response = await invoke(app, ['--agent', 'gemini'], { isTTY: true, confirm: () => prompts++, prompt: () => prompts++,
    stdout: { write: value => output += value }, stderr: { write: () => {} } });
  assert.equal(response.exitCode, 0);
  assert.equal(prompts, 0);
  const document = JSON.parse(output);
  assert.deepEqual(document.data.agents.selected, ['gemini']);
  assert.equal(document.data.agents.source, 'flag');
  assert.ok(document.data.changedFiles.includes('GEMINI.md'));
  assert.ok(Array.isArray(document.data.skippedFiles));
});

test('--agent is only accepted by init', async t => {
  const app = await consumer(t);
  const response = await runCli(['theme', '--accent', '#7c5cff', '--agent', 'claude', '--yes', '--json'], { cwd: app.root, core, env: {} });
  assert.equal(response.result.diagnostics[0].code, 'WW_ARGUMENT');
});

for (const marker of ['.github/copilot-instructions.md', '.claude', '.gemini']) {
  test(`existing ${marker} without --agent still writes the Cursor rule and the --agent hint`, async t => {
    const app = await consumer(t);
    if (marker.endsWith('.md')) await app.write(marker, '# Mine\n');
    else await fs.mkdir(path.join(app.root, marker));
    const response = await invoke(app);
    assert.equal(response.exitCode, 0, JSON.stringify(response.result));
    assert.ok(response.result.data.agents.selected.includes('cursor'));
    assert.ok(await exists(app, '.cursor/rules/werewolf.mdc'));
    assert.match(response.result.data.hints[0], /--agent/);
    if (marker.endsWith('.md')) assert.equal(await app.read(marker), '# Mine\n');
  });
}

test('a previously initialized repo refreshes ledger-owned files and blocks of unselected agents', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app, ['--agent', 'cursor,gemini,windsurf'])).exitCode, 0);
  const ledger = JSON.parse(await app.read('.werewolf/managed.json'));
  await app.write('.cursor/rules/werewolf.mdc', 'Old managed rule\n');
  await app.write('.windsurf/rules/werewolf.md', 'Old windsurf rule\n');
  ledger.files['.cursor/rules/werewolf.mdc'] = createHash('sha256').update('Old managed rule\n').digest('hex');
  ledger.files['.windsurf/rules/werewolf.md'] = createHash('sha256').update('Old windsurf rule\n').digest('hex');
  await app.write('.werewolf/managed.json', ledger);
  await app.write('GEMINI.md', '# Gemini\n<!-- werewolf:start -->\nold\n<!-- werewolf:end -->\n');
  const response = await invoke(app, ['--agent', 'claude'], { env: { CLAUDECODE: '1' } });
  assert.equal(response.exitCode, 0, JSON.stringify(response.result));
  assert.match(await app.read('.cursor/rules/werewolf.mdc'), /alwaysApply: true/);
  assert.match(await app.read('.windsurf/rules/werewolf.md'), /trigger: always_on/);
  assert.equal(await app.read('GEMINI.md'), '# Gemini\n<!-- werewolf:start -->\n@./AGENTS.md\n<!-- werewolf:end -->\n');
  assert.ok(await exists(app, 'CLAUDE.md'));
  const again = await invoke(app, [], { env: { CLAUDECODE: '1' } });
  assert.deepEqual(again.result.data.changedFiles, []);
});

test('an edited ledger-owned file of an unselected agent conflicts instead of being replaced', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app, ['--agent', 'cline'])).exitCode, 0);
  await app.write('.clinerules/werewolf.md', 'My edits\n');
  const response = await invoke(app, ['--agent', 'claude']);
  assert.equal(response.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('.clinerules/werewolf.md'), 'My edits\n');
});

test('init works in an empty directory, supports theme, and upgrades when a web app is scaffolded', async t => {
  const root = await fs.mkdtemp(path.join(path.dirname((await consumer(t)).root), 'werewolf-empty-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const app = { root, read: file => fs.readFile(path.join(root, file), 'utf8'), write: (file, data) => fs.writeFile(path.join(root, file), typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n') };

  const first = await invoke(app, ['--agent', 'gemini']);
  assert.equal(first.exitCode, 0, JSON.stringify(first.result));
  assert.ok(first.result.data.changedFiles.includes('werewolf.json'));
  assert.ok(first.result.data.changedFiles.includes('tokens/seed.json'));
  assert.ok(first.result.data.changedFiles.includes('styles/werewolf.css'));
  assert.ok(first.result.data.changedFiles.includes('GEMINI.md'));
  assert.match(await app.read('AGENTS.md'), /npx werewolf-ui/);
  assert.match(await app.read('.agents/skills/werewolf-design/SKILL.md'), /Werewolf/);
  assert.deepEqual(JSON.parse(await app.read('werewolf.json')), { schemaVersion: 1, seed: 'tokens/seed.json', output: 'styles/werewolf.css', colorMode: 'light', platforms: ['web'] });

  const second = await invoke(app, ['--agent', 'gemini']);
  assert.equal(second.exitCode, 0);
  assert.deepEqual(second.result.data.changedFiles, []);

  const themed = await runCli(['theme', '--accent', '#7c5cff', '--yes', '--json'], { cwd: root, core, isTTY: false, env: {} });
  assert.equal(themed.exitCode, 0, JSON.stringify(themed.result));
  assert.equal(parseSeedDocument(JSON.parse(await app.read('tokens/seed.json'))).accent, '#7c5cff');

  const template = await consumer(t, { framework: 'vite' });
  await app.write('package.json', await template.read('package.json'));
  await app.write('package-lock.json', await template.read('package-lock.json'));
  await app.write('tsconfig.json', await template.read('tsconfig.json'));
  await fs.mkdir(path.join(root, 'src'), { recursive: true });
  await app.write('src/index.css', '@import "tailwindcss";\n');

  const upgraded = await invoke(app, ['--agent', 'gemini']);
  assert.equal(upgraded.exitCode, 0, JSON.stringify(upgraded.result));
  const detected = await detectProject({ cwd: root });
  assert.equal(detected.framework, 'vite');
  assert.equal(detected.config.css, 'src/index.css');
  assert.match(await app.read('src/index.css'), /werewolf\.css/);
  assert.equal(parseSeedDocument(JSON.parse(await app.read('tokens/seed.json'))).accent, '#7c5cff');
});

test('init works in a non-React package.json directory without failing requirements', async t => {
  const app = await consumer(t);
  await fs.rm(path.join(app.root, 'tsconfig.json'));
  await fs.rm(path.join(app.root, 'src'), { recursive: true, force: true });
  await app.write('package.json', { name: 'spec-only-repo', private: true });
  const response = await invoke(app, ['--agent', 'gemini']);
  assert.equal(response.exitCode, 0, JSON.stringify(response.result));
  assert.ok(response.result.data.changedFiles.includes('GEMINI.md'));
  assert.ok(response.result.data.changedFiles.includes('styles/werewolf.css'));
});

test('init without --hook hints at --hook and writes no hook manifests; --hook installs Claude and Cursor hooks', async t => {
  const app = await consumer(t);
  const first = await invoke(app, ['--agent', 'claude,cursor']);
  assert.equal(first.exitCode, 0, JSON.stringify(first.result));
  assert.equal(await exists(app, '.claude/settings.json'), false);
  assert.equal(await exists(app, '.cursor/hooks.json'), false);
  assert.ok(first.result.data.hints.some(hint => /npx werewolf-ui init --hook/.test(hint)));
  assert.equal(JSON.parse(await app.read('.werewolf/managed.json')).hooks, undefined);

  const hooked = await invoke(app, ['--agent', 'claude,cursor', '--hook']);
  assert.equal(hooked.exitCode, 0, JSON.stringify(hooked.result));
  assert.ok(hooked.result.data.changedFiles.includes('.claude/settings.json'));
  assert.ok(hooked.result.data.changedFiles.includes('.cursor/hooks.json'));
  assert.ok(!hooked.result.data.hints.some(hint => /npx werewolf-ui init --hook/.test(hint)));

  const claude = JSON.parse(await app.read('.claude/settings.json'));
  assert.deepEqual(claude, {
    hooks: {
      PostToolUse: [{ matcher: 'Edit|Write', hooks: [{ type: 'command', command: 'npx werewolf-ui hook' }] }],
    },
  });
  const cursor = JSON.parse(await app.read('.cursor/hooks.json'));
  assert.deepEqual(cursor, {
    version: 1,
    hooks: {
      postToolUse: [{ matcher: '^Write$', command: 'npx werewolf-ui hook' }],
    },
  });
  const ledger = JSON.parse(await app.read('.werewolf/managed.json'));
  assert.deepEqual(ledger.hooks['.claude/settings.json'], claude.hooks.PostToolUse[0]);
  assert.deepEqual(ledger.hooks['.cursor/hooks.json'], cursor.hooks.postToolUse[0]);

  const repeat = await invoke(app, ['--agent', 'claude,cursor', '--hook']);
  assert.equal(repeat.exitCode, 0);
  assert.deepEqual(repeat.result.data.changedFiles, []);
});

test('init --hook preserves existing settings and unrelated hooks in both manifests', async t => {
  const app = await consumer(t);
  await app.write('.claude/settings.json', '\uFEFF' + JSON.stringify({
    permissions: { allow: ['Read'] },
    hooks: {
      PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo pre' }] }],
      PostToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo post' }] }],
    },
  }, null, 2).replaceAll('\n', '\r\n') + '\r\n');
  await app.write('.cursor/hooks.json', JSON.stringify({
    version: 1,
    hooks: {
      postToolUse: [{ matcher: '^Bash$', command: 'echo cursor-bash' }],
      stop: [{ command: 'echo done' }],
    },
  }, null, 2) + '\n');

  const response = await invoke(app, ['--agent', 'claude,cursor', '--hook']);
  assert.equal(response.exitCode, 0, JSON.stringify(response.result));

  const rawClaude = await app.read('.claude/settings.json');
  assert.ok(rawClaude.startsWith('\uFEFF'));
  assert.ok(rawClaude.includes('\r\n'));
  const claude = JSON.parse(rawClaude.slice(1));
  assert.deepEqual(claude.permissions, { allow: ['Read'] });
  assert.equal(claude.hooks.PreToolUse.length, 1);
  assert.equal(claude.hooks.PostToolUse.length, 2);
  assert.equal(claude.hooks.PostToolUse[0].matcher, 'Bash');
  assert.equal(claude.hooks.PostToolUse[1].matcher, 'Edit|Write');

  const cursor = JSON.parse(await app.read('.cursor/hooks.json'));
  assert.equal(cursor.version, 1);
  assert.deepEqual(cursor.hooks.stop, [{ command: 'echo done' }]);
  assert.equal(cursor.hooks.postToolUse.length, 2);
  assert.equal(cursor.hooks.postToolUse[0].matcher, '^Bash$');
  assert.equal(cursor.hooks.postToolUse[1].command, 'npx werewolf-ui hook');
});

test('init --hook refuses malformed hook manifests with WW_CONFLICT without mutation', async t => {
  for (const [file, content] of [['.claude/settings.json', '{ invalid json'], ['.cursor/hooks.json', '[]'], ['.claude/settings.json', '{"hooks": {"PostToolUse": "bad"}}']]) {
    const app = await consumer(t);
    await app.write(file, content);
    const before = await snapshot(app.root);
    const response = await invoke(app, ['--agent', 'claude,cursor', '--hook']);
    assert.equal(response.exitCode, 1, file);
    assert.equal(response.result.diagnostics[0].code, 'WW_CONFLICT', file);
    assert.deepEqual(await snapshot(app.root), before);
  }
});

test('repeat init --hook refreshes only its own recorded entry and respects manual removal when --hook is omitted', async t => {
  const app = await consumer(t);
  assert.equal((await invoke(app, ['--agent', 'claude,cursor', '--hook'])).exitCode, 0);

  // Simulate an older recorded entry alongside a user entry; repeat init --hook refreshes only its own entry.
  const oldClaudeEntry = { matcher: 'Write', hooks: [{ type: 'command', command: 'npx werewolf-ui hook --old' }] };
  const userClaudeEntry = { matcher: 'Bash', hooks: [{ type: 'command', command: 'echo user' }] };
  await app.write('.claude/settings.json', JSON.stringify({
    hooks: { PostToolUse: [userClaudeEntry, oldClaudeEntry] },
  }, null, 2) + '\n');
  const ledger = JSON.parse(await app.read('.werewolf/managed.json'));
  ledger.hooks['.claude/settings.json'] = oldClaudeEntry;
  await app.write('.werewolf/managed.json', ledger);

  const refreshed = await invoke(app, ['--agent', 'claude,cursor', '--hook']);
  assert.equal(refreshed.exitCode, 0, JSON.stringify(refreshed.result));
  const claude = JSON.parse(await app.read('.claude/settings.json'));
  assert.deepEqual(claude.hooks.PostToolUse, [
    userClaudeEntry,
    { matcher: 'Edit|Write', hooks: [{ type: 'command', command: 'npx werewolf-ui hook' }] },
  ]);

  // Manual removal of the Werewolf hook entry is respected by repeat init without --hook.
  await app.write('.claude/settings.json', JSON.stringify({ hooks: { PostToolUse: [userClaudeEntry] } }, null, 2) + '\n');
  await fs.rm(path.join(app.root, '.cursor/hooks.json'));

  const withoutHook = await invoke(app, ['--agent', 'claude,cursor']);
  assert.equal(withoutHook.exitCode, 0, JSON.stringify(withoutHook.result));
  assert.deepEqual(JSON.parse(await app.read('.claude/settings.json')), { hooks: { PostToolUse: [userClaudeEntry] } });
  assert.equal(await exists(app, '.cursor/hooks.json'), false);
  assert.ok(withoutHook.result.data.hints.some(hint => /npx werewolf-ui init --hook/.test(hint)));

  // Passing --hook again re-installs both hooks.
  const reinstalled = await invoke(app, ['--agent', 'claude,cursor', '--hook']);
  assert.equal(reinstalled.exitCode, 0, JSON.stringify(reinstalled.result));
  assert.equal(JSON.parse(await app.read('.claude/settings.json')).hooks.PostToolUse.length, 2);
  assert.equal(await exists(app, '.cursor/hooks.json'), true);

  // Other commands updating managed.json (e.g. theme) preserve recorded hooks.
  const themed = await runCli(['theme', '--accent', '#7c5cff', '--yes', '--json'], { cwd: app.root, core, isTTY: false, env: {} });
  assert.equal(themed.exitCode, 0, JSON.stringify(themed.result));
  const afterTheme = JSON.parse(await app.read('.werewolf/managed.json'));
  assert.ok(afterTheme.hooks['.claude/settings.json']);
  assert.ok(afterTheme.hooks['.cursor/hooks.json']);
});

test('existing werewolf.json without platforms stays valid and unchanged on web init', async t => {
  const app = await consumer(t);
  const legacy = JSON.stringify({ schemaVersion: 1, framework: 'vite', packageManager: 'npm', css: 'src/index.css', seed: 'tokens/seed.json', output: 'styles/werewolf.css', colorMode: 'dark' }, null, 2) + '\n';
  await app.write('werewolf.json', legacy);
  const first = await invoke(app);
  assert.equal(first.exitCode, 0, JSON.stringify(first.result));
  assert.equal(await app.read('werewolf.json'), legacy);
  const second = await invoke(app);
  assert.equal(second.exitCode, 0, JSON.stringify(second.result));
  assert.deepEqual(second.result.data.changedFiles, []);
});
