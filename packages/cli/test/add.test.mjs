import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { detectProject } from '../src/project.mjs';
import { planAdd, add } from '../src/commands/add.mjs';
import { WerewolfError } from '../../core/src/errors.mjs';
import { formatSeedToken } from '../../tokens/src/seed.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
async function initialized(t, framework = 'vite') {
  const app = await consumer(t, { framework });
  const io = { cwd: app.root, core, isTTY: false, env: {} };
  assert.equal((await runCli(['init', '--yes'], io)).exitCode, 0);
  return { app, io, project: await detectProject({ cwd: app.root }) };
}
async function manifestDependencies(app, specs) {
  const manifest = JSON.parse(await app.read('package.json'));
  for (const spec of specs) {
    const split = spec.lastIndexOf('@');
    manifest.dependencies[spec.slice(0, split)] = spec.slice(split + 1);
  }
  await app.write('package.json', manifest);
}

for (const framework of ['vite', 'next']) {
  test(`add resolves multiple names once and repeats without installs in ${framework}`, async t => {
    const { app, io, project } = await initialized(t, framework);
    const calls = [];
    io.installDependencies = async ({ specs }) => { calls.push(specs); await manifestDependencies(app, specs); return { installed: specs }; };
    const plan = await planAdd({ project, core, names: ['sheet', 'button', 'input', 'sheet'] });
    assert.deepEqual(plan.componentNames, ['button', 'dialog', 'sheet', 'input']);
    assert.ok(plan.dependencySpecs.includes('cn@0.4.0'));
    assert.ok(!plan.dependencySpecs.some(spec => /^(utils|tokens)(@|$)/.test(spec)));
    const first = await runCli(['add', 'sheet', 'button', 'input', 'sheet', '--yes', '--json'], io);
    assert.equal(first.exitCode, 0, JSON.stringify(first));
    assert.ok(first.result.data.changedFiles.includes('src/lib/utils.ts'));
    assert.match(await app.read('src/components/ui/sheet.tsx'), /@\/components\/ui\/dialog/);
    const second = await runCli(['add', 'sheet', 'button', 'input', '--yes'], io);
    assert.equal(second.exitCode, 0, JSON.stringify(second));
    assert.deepEqual(second.result.data.changedFiles, []);
    assert.equal(calls.length, 1);
  });
}

test('add preserves custom seed, edited theme and unrelated config, and refuses edited components', async t => {
  const { app, io } = await initialized(t);
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  seed.seed.accent = formatSeedToken('accent', '#7c5cff', seed.seed.accent);
  await app.write('tokens/seed.json', seed);
  await app.write('styles/werewolf.css', core.generateTheme({ seed: { accent: '#7c5cff' } }).artifacts[0].content + '\n/* consumer customization */\n');
  const preserved = await Promise.all(['tokens/seed.json', 'styles/werewolf.css', 'werewolf.json', 'src/index.css', 'AGENTS.md'].map(file => app.read(file)));
  let installs = 0;
  io.installDependencies = async ({ specs }) => { installs++; await manifestDependencies(app, specs); return { installed: specs }; };
  assert.equal((await runCli(['add', 'button', '--yes'], io)).exitCode, 0);
  assert.deepEqual(await Promise.all(['tokens/seed.json', 'styles/werewolf.css', 'werewolf.json', 'src/index.css', 'AGENTS.md'].map(file => app.read(file))), preserved);
  await app.write('src/components/ui/button.tsx', '// User-owned edit\n');
  const ledger = await app.read('.werewolf/managed.json');
  const conflict = await runCli(['add', 'button', 'input', '--yes', '--json'], io);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/components/ui/button.tsx'), '// User-owned edit\n');
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  assert.equal(installs, 1);
  await assert.rejects(app.read('src/components/ui/input.tsx'), { code: 'ENOENT' });
  assert.equal((await runCli(['add', 'button', '--overwrite', 'src/components/ui/button.tsx', '--yes'], io)).exitCode, 0);
});

test('missing generated CSS is rebuilt from the existing seed without changing it', async t => {
  const { app, io } = await initialized(t);
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  seed.seed.accent = formatSeedToken('accent', '#7c5cff', seed.seed.accent);
  await app.write('tokens/seed.json', seed);
  const before = await app.read('tokens/seed.json');
  await fs.unlink(path.join(app.root, 'styles/werewolf.css'));
  io.installDependencies = async () => ({ installed: [] });
  assert.equal((await runCli(['add', 'input'], io)).exitCode, 0);
  assert.equal(await app.read('tokens/seed.json'), before);
  assert.equal(await app.read('styles/werewolf.css'), core.generateTheme({ seed: { accent: '#7c5cff' } }).artifacts[0].content);
});

test('public init -> theme -> add preserves customization and refuses edited components', async t => {
  const { app, io } = await initialized(t);
  io.installDependencies = async ({ specs }) => { await manifestDependencies(app, specs); return { installed: specs }; };
  const themed = await runCli(['theme', '--accent', '#7c5cff', '--gray-tint', '0.25', '--radius-base', '6px', '--yes', '--json'], io);
  assert.equal(themed.exitCode, 0, JSON.stringify(themed));
  const before = await Promise.all(['tokens/seed.json', 'styles/werewolf.css'].map(file => app.read(file)));
  assert.equal((await runCli(['add', 'button', 'input', 'dialog', '--yes'], io)).exitCode, 0);
  await app.write('src/components/ui/button.tsx', await app.read('src/components/ui/button.tsx') + '\n// Consumer-owned edit\n');
  assert.deepEqual((await runCli(['init', '--yes'], io)).result.data.changedFiles, []);
  assert.equal((await runCli(['add', 'button', '--yes'], io)).result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal((await runCli(['add', 'dialog', '--yes'], io)).result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal((await runCli(['add', 'input', '--yes'], io)).exitCode, 0);
  assert.deepEqual(await Promise.all(['tokens/seed.json', 'styles/werewolf.css'].map(file => app.read(file))), before);
  assert.match(await app.read('src/components/ui/button.tsx'), /Consumer-owned edit/);
});

for (const file of [null, 'tokens/seed.json', '.werewolf/managed.json']) {
  test(`uninitialized or partial init (${file}) fails with init remediation`, async t => {
    const app = file ? (await initialized(t)).app : await consumer(t);
    if (file) await fs.unlink(path.join(app.root, file));
    let installs = 0;
    const response = await runCli(['add', 'button', '--yes'], { cwd: app.root, core, installDependencies: async () => { installs++; } });
    assert.equal(response.result.diagnostics[0].code, 'WW_NOT_INITIALIZED');
    assert.match(response.result.diagnostics[0].message, /npx werewolf-ui init/);
    assert.equal(installs, 0);
    await assert.rejects(app.read('src/components/ui/button.tsx'), { code: 'ENOENT' });
  });
}

test('add agent-bridge writes the provider next to utils, with no package to install', async t => {
  const { app, io } = await initialized(t);
  io.installDependencies = async ({ specs }) => { await manifestDependencies(app, specs); return { installed: specs }; };
  const result = await runCli(['add', 'agent-bridge', '--yes', '--json'], io);
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  assert.deepEqual(result.result.data.componentNames, ['agent-bridge']);
  assert.ok(result.result.data.changedFiles.includes('src/lib/agent-bridge.ts'));
  assert.match(await app.read('src/lib/agent-bridge.ts'), /from "@\/lib\/agent-control"/);
});

test('unknown name fails before any write or dependency installation', async t => {
  const { app, io } = await initialized(t);
  io.installDependencies = async () => assert.fail('must preflight');
  const result = await runCli(['add', 'input', 'unknown', '--yes'], io);
  assert.equal(result.exitCode, 2);
  assert.equal(result.result.diagnostics[0].code, 'WW_COMPONENT');
  await assert.rejects(app.read('src/lib/utils.ts'), { code: 'ENOENT' });
});

test('exact dependency pins conflict with consumer versions before installation', async t => {
  const { app, io } = await initialized(t);
  await manifestDependencies(app, ['cn@0.3.0']);
  io.installDependencies = async () => assert.fail('must preflight');
  const result = await runCli(['add', 'button'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_DEPENDENCY_CONFLICT');
  assert.match(result.result.diagnostics[0].message, /cn.*0\.4\.0/);
  await assert.rejects(app.read('src/lib/utils.ts'), { code: 'ENOENT' });
});

test('manager failure reports actual manifest and lockfile changes and commits no components', async t => {
  const { app, io } = await initialized(t);
  const ledger = await app.read('.werewolf/managed.json');
  io.installDependencies = async ({ specs }) => {
    await manifestDependencies(app, specs);
    await app.write('package-lock.json', { lockfileVersion: 3, changed: true });
    throw new WerewolfError('WW_INSTALL', 'npm installation failed: fixture failure', { details: { stderr: 'actionable fixture' } });
  };
  const result = await runCli(['add', 'button', '--json'], io);
  assert.equal(result.exitCode, 1);
  assert.equal(result.result.diagnostics[0].code, 'WW_INSTALL');
  assert.deepEqual(result.result.diagnostics[0].details.dependencyChanges, ['package.json', 'package-lock.json']);
  assert.equal(result.result.diagnostics[0].details.stderr, 'actionable fixture');
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(app.read('src/lib/utils.ts'), { code: 'ENOENT' });
});

test('preflight rejects physical collisions and unmanaged overwrite paths before manager', async t => {
  const { app, io } = await initialized(t);
  io.installDependencies = async () => assert.fail('must preflight');
  const result = await runCli(['add', 'button', '--overwrite', 'tokens/seed.json'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_WRITE_PLAN');
  await fs.mkdir(path.join(app.root, 'src/components/ui'), { recursive: true });
  await fs.mkdir(path.join(app.root, 'src/lib'), { recursive: true });
  await fs.symlink(path.join(app.root, 'src/lib'), path.join(app.root, 'src/components/ui/button.tsx'));
  const linked = await runCli(['add', 'button'], io);
  assert.equal(linked.result.diagnostics[0].code, 'WW_PATH');
});

test('failed file commit rolls back component files, retains installed dependencies and reports them', async t => {
  const { app, project } = await initialized(t);
  const ledger = await app.read('.werewolf/managed.json');
  let renames = 0;
  await assert.rejects(add({ project, core, names: ['button'] }, {
    installDependencies: async ({ specs }) => { await manifestDependencies(app, specs); return { installed: specs }; },
    fs: { ...fs, rename: async (...args) => { if (++renames === 2) throw new Error('fixture rename failed'); return fs.rename(...args); } },
  }), error => {
    assert.equal(error.code, 'WW_WRITE');
    assert.deepEqual(error.details.dependencyChanges, ['package.json']);
    assert.ok(error.details.installedDependencies.includes('cn@0.4.0'));
    return true;
  });
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(app.read('src/lib/utils.ts'), { code: 'ENOENT' });
});

test('all catalog components produce confined unique destinations with remapped source', async t => {
  const { project } = await initialized(t);
  const names = [];
  let cursor;
  do {
    const page = core.listComponents({ limit: 50, cursor });
    names.push(...page.items.map(item => item.name));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  const plan = await planAdd({ project, core, names });
  assert.equal(plan.componentNames.length, names.length);
  assert.equal(new Set(plan.writes.files.map(file => file.path)).size, plan.writes.files.length);
  for (const file of plan.writes.files.filter(file => file.ownership === 'component')) {
    assert.ok(!file.after.toString().includes('@/registry/werewolf/'), file.path);
    assert.ok(file.path.startsWith('src/'), file.path);
  }
});

test('configured aliases and hook destinations apply to component source', async t => {
  const { app, io } = await initialized(t);
  const config = JSON.parse(await app.read('werewolf.json'));
  config.aliases = { ui: '~/controls', lib: '~/shared', hooks: '~/hooks' };
  config.directories = { ui: 'src/controls', lib: 'src/shared', hooks: 'src/hooks' };
  await app.write('werewolf.json', config);
  await app.write('tsconfig.json', { compilerOptions: { paths: { '~/*': ['./src/*'] } } });
  io.core = { ...core, resolveComponents: () => ({ componentNames: ['example'], items: [
    { name: 'hook', dependencies: [], files: [{ path: 'registry/werewolf/hooks/use-example.ts', type: 'registry:hooks', content: 'export const useExample = () => 1;\n' }] },
    { name: 'example', dependencies: [], files: [{ path: 'registry/werewolf/ui/example.tsx', type: 'registry:ui', content: '"use client";\nimport { useExample } from "@/registry/werewolf/hooks/use-example";\nexport const Example = () => <div>{useExample()}</div>;\n' }] },
  ] }) };
  io.installDependencies = async () => assert.fail('no dependencies requested');
  assert.equal((await runCli(['add', 'example'], io)).exitCode, 0);
  assert.match(await app.read('src/controls/example.tsx'), /"use client";\nimport \{ useExample \} from "~\/hooks\/use-example"/);
  assert.match(await app.read('src/hooks/use-example.ts'), /export const useExample/);
});

test('different packaged bytes conflict even when the ledger records the existing component', async t => {
  const { app, io } = await initialized(t);
  io.installDependencies = async ({ specs }) => { await manifestDependencies(app, specs); return { installed: specs }; };
  assert.equal((await runCli(['add', 'button'], io)).exitCode, 0);
  const before = await app.read('src/components/ui/button.tsx');
  io.core = { ...core, resolveComponents: request => {
    const result = core.resolveComponents(request);
    result.items.find(item => item.name === 'button').files[0].content += '\n// Packaged update\n';
    return result;
  } };
  io.installDependencies = async () => assert.fail('must preflight');
  assert.equal((await runCli(['add', 'button', '--yes'], io)).result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/components/ui/button.tsx'), before);
});

test('an install-time edit is guarded before staged files commit', async t => {
  const { app, io } = await initialized(t);
  io.installDependencies = async ({ specs }) => {
    await manifestDependencies(app, specs);
    await app.write('styles/werewolf.css', '/* concurrent user edit */');
    return { installed: specs };
  };
  const result = await runCli(['add', 'button'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.deepEqual(result.result.diagnostics[0].details.dependencyChanges, ['package.json']);
  assert.equal(await app.read('styles/werewolf.css'), '/* concurrent user edit */');
  await assert.rejects(app.read('src/lib/utils.ts'), { code: 'ENOENT' });
});

test('missing app theme import fails before manager without hidden initialization', async t => {
  const { app, io } = await initialized(t);
  await app.write('src/index.css', '@import "tailwindcss";\n');
  io.installDependencies = async () => assert.fail('must preflight');
  const result = await runCli(['add', 'button'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_CSS_IMPORT');
  assert.match(result.result.diagnostics[0].message, /npx werewolf-ui init/);
  assert.equal(await app.read('src/index.css'), '@import "tailwindcss";\n');
});

test('add validates options and applies explicit cwd', async t => {
  const { app, io } = await initialized(t);
  for (const args of [[], ['button', '--unknown'], ['button', '--cwd'], ['button', '--overwrite'], ['button', '--seed', 'seed.json']]) {
    assert.equal((await runCli(['add', ...args], io)).result.diagnostics[0].code, 'WW_ARGUMENT');
  }
  const result = await runCli(['add', '--cwd', app.root, 'input', '--yes', '--json'], { cwd: '/', core, installDependencies: async () => ({ installed: [] }) });
  assert.equal(result.exitCode, 0, JSON.stringify(result));
});

test('Windows-style stored paths preserve the theme import during add', async t => {
  const app = await consumer(t);
  await app.write('werewolf.json', { schemaVersion: 1, css: 'src\\index.css', seed: 'tokens\\seed.json', output: 'styles\\werewolf.css' });
  const io = { cwd: app.root, core, installDependencies: async () => ({ installed: [] }) };
  assert.equal((await runCli(['init'], io)).exitCode, 0);
  const result = await runCli(['add', 'input'], io);
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  assert.equal(await app.read('src/index.css'), '@import "tailwindcss";\n@import "../styles/werewolf.css";\n');
});

test('human install failures report changed paths and package-manager error detail', async t => {
  const { app, io } = await initialized(t);
  let stdout = '';
  let stderr = '';
  io.stdout = { write: value => stdout += value };
  io.stderr = { write: value => stderr += value };
  io.installDependencies = async () => {
    await app.write('package-lock.json', { changed: true });
    throw new WerewolfError('WW_INSTALL', 'npm installation failed: exit code 7.', { details: { stderr: 'actionable installer failure' } });
  };
  assert.equal((await runCli(['add', 'button'], io)).exitCode, 1);
  assert.equal(stdout, '');
  assert.match(stderr, /package-lock\.json/);
  assert.match(stderr, /actionable installer failure/);
});

test('an install-time ancestor retarget is refused even with identical missing bytes', async t => {
  const { app, io } = await initialized(t);
  await fs.mkdir(path.join(app.root, 'src/components'), { recursive: true });
  await fs.mkdir(path.join(app.root, 'src/first'));
  await fs.mkdir(path.join(app.root, 'src/second'));
  await fs.symlink('../first', path.join(app.root, 'src/components/ui'));
  io.installDependencies = async ({ specs }) => {
    await fs.unlink(path.join(app.root, 'src/components/ui'));
    await fs.symlink('../second', path.join(app.root, 'src/components/ui'));
    return { installed: specs };
  };
  const result = await runCli(['add', 'button'], io);
  assert.equal(result.result.diagnostics[0].code, 'WW_PATH');
  await assert.rejects(app.read('src/second/button.tsx'), { code: 'ENOENT' });
  await assert.rejects(app.read('src/lib/utils.ts'), { code: 'ENOENT' });
});

for (const [directory, name] of [['.github/instructions', 'werewolf.instructions.md'], ['.claude/skills/werewolf-design', 'SKILL.md'], ['.clinerules', 'werewolf.md']]) {
  test(`add refuses component target ${directory}/${name} reserved for agent rules`, async t => {
    const { project } = await initialized(t);
    const selected = { ...project, config: { ...project.config, directories: { ...project.config.directories, ui: directory } } };
    const selectedCore = { ...core, resolveComponents: () => ({ componentNames: ['probe'],
      items: [{ name: 'probe', files: [{ path: `registry/werewolf/ui/${name}`, type: 'registry:ui', content: 'export {};\n' }] }] }) };
    await assert.rejects(planAdd({ project: selected, core: selectedCore, names: ['probe'] }),
      error => error.code === 'WW_PROJECT_CONFIG' && error.exitCode === 2 && error.message.includes(name));
  });
}
