import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { detectProject } from '../src/project.mjs';
import { planAdd } from '../src/commands/add.mjs';
import { remapComponentImports } from '../src/imports.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });

async function initialized(t, framework, kit) {
  const app = await consumer(t, { framework, kit });
  const io = { cwd: app.root, core, isTTY: false, env: {} };
  const init = await runCli(['init', '--yes', '--json'], io);
  assert.equal(init.exitCode, 0, JSON.stringify(init));
  return { app, io, project: await detectProject({ cwd: app.root }) };
}

test('a Svelte app on Vite and a SvelteKit app are detected without React', async t => {
  for (const [framework, aliases] of [
    ['svelte', { ui: '@/components/ui', lib: '@/lib', hooks: '@/hooks' }],
    ['sveltekit', { ui: '$lib/components/ui', lib: '$lib', hooks: '$lib/hooks' }],
  ]) {
    const app = await consumer(t, { framework });
    const project = await detectProject({ cwd: app.root });
    assert.equal(project.framework, framework);
    assert.equal(project.config.css, 'src/app.css');
    assert.equal(project.reactVersion, null);
    assert.equal(project.svelteVersion, '^5.0.0');
    assert.deepEqual(project.config.aliases, aliases);
  }
});

test('a Svelte app needs Svelte 5', async t => {
  const app = await consumer(t, { framework: 'svelte' });
  const manifest = JSON.parse(await app.read('package.json'));
  manifest.devDependencies.svelte = '^4.2.0';
  await app.write('package.json', manifest);
  await assert.rejects(detectProject({ cwd: app.root }), (error) => /svelte/.test(error.message));
});

test('a SvelteKit app without svelte-kit sync is told to run it', async t => {
  const app = await consumer(t, { framework: 'sveltekit' });
  await t.test('missing generated config', async () => {
    const fs = await import('node:fs/promises');
    await fs.rm(`${app.root}/.svelte-kit`, { recursive: true });
    await assert.rejects(detectProject({ cwd: app.root }), (error) => /svelte-kit sync/.test(error.message));
  });
});

test('remapComponentImports rewrites the script imports of a Svelte component and leaves the markup alone', () => {
  const source = [
    '<script lang="ts">',
    '  import { cn } from "@/registry/werewolf/lib/utils"',
    '  import { LabelRow } from "@/registry/werewolf/svelte/ui/label"',
    '  import { useInitial } from "@/registry/werewolf/svelte/lib/presence.svelte"',
    '  import { buttonVariants } from "."',
    '</script>',
    '',
    '<a href="@/registry/werewolf/lib/utils">x</a>',
  ].join('\n');
  const out = remapComponentImports({ source, aliases: { ui: '$lib/components/ui', lib: '$lib', hooks: '$lib/hooks' } });
  assert.match(out, /from "\$lib\/utils"/);
  assert.match(out, /from "\$lib\/components\/ui\/label"/);
  assert.match(out, /from "\$lib\/presence\.svelte"/);
  assert.match(out, /from "\."/);
  assert.match(out, /href="@\/registry\/werewolf\/lib\/utils"/);
});

for (const [framework, base, lib] of [['svelte', 'src', '@/lib'], ['sveltekit', 'src/lib', '$lib']]) {
  test(`add installs the Svelte components in a ${framework} app`, async t => {
    const { app, io, project } = await initialized(t, framework);
    const plan = await planAdd({ project, core, names: ['checkbox', 'button'] });
    assert.deepEqual(plan.componentNames.sort(), ['button', 'checkbox', 'label', 'tooltip']);
    for (const spec of ['bits-ui@^2.24.3', '@tabler/icons-svelte-runes@^3.61.0', 'class-variance-authority@^0.7.1', 'cn@0.4.0']) assert.ok(plan.dependencySpecs.includes(spec), spec);
    assert.ok(!plan.dependencySpecs.some(spec => /react|vue/.test(spec)), plan.dependencySpecs.join(' '));
    io.installDependencies = async ({ specs }) => ({ installed: specs });
    const result = await runCli(['add', 'checkbox', '--yes', '--json'], io);
    assert.equal(result.exitCode, 0, JSON.stringify(result));
    const ui = `${base}/components/ui`;
    const libDir = framework === 'sveltekit' ? base : `${base}/lib`;
    const files = result.result.data.changedFiles;
    for (const file of [`${ui}/checkbox/Checkbox.svelte`, `${ui}/checkbox/index.ts`, `${ui}/label/Label.svelte`, `${ui}/tooltip/Tooltip.svelte`, `${libDir}/utils.ts`, `${libDir}/field-surface.ts`, `${libDir}/presence.svelte.ts`]) {
      assert.ok(files.includes(file), `${file} in ${files.join(', ')}`);
    }
    assert.ok(!files.some(file => /\.tsx$|\.vue$/.test(file)), files.join(', '));
    // The Svelte agent-control, on the framework-free agent-core, never the React one.
    const agentControl = await app.read(`${libDir}/agent-control.ts`);
    assert.match(agentControl, /from "svelte"/);
    assert.ok(agentControl.includes(`from "${lib}/agent-core"`), agentControl);
    assert.doesNotMatch(agentControl, /react/i);
    assert.doesNotMatch(await app.read(`${libDir}/agent-core.ts`), /from "(svelte|vue|react)/);
    const component = await app.read(`${ui}/checkbox/Checkbox.svelte`);
    assert.ok(component.includes(`from "${lib}/utils"`), component);
    assert.ok(component.includes(`from "${lib}/presence.svelte"`), component);
    assert.doesNotMatch(component, /@\/registry\//);
  });
}

test('add brings the Svelte helpers and the parts a component imports', async t => {
  const { app, io } = await initialized(t, 'sveltekit');
  io.installDependencies = async ({ specs }) => ({ installed: specs });
  const result = await runCli(['add', 'tabs', 'alert-dialog', 'field', '--yes', '--json'], io);
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  const files = result.result.data.changedFiles;
  for (const file of ['src/lib/indicator.svelte.ts', 'src/lib/roving-focus.ts', 'src/lib/components/ui/tabs/TabsList.svelte', 'src/lib/components/ui/dialog/DialogTitle.svelte', 'src/lib/components/ui/button/Button.svelte', 'src/lib/components/ui/alert-dialog/AlertDialogAction.svelte', 'src/lib/reveal.svelte', 'src/lib/components/ui/field/text.svelte.ts']) {
    assert.ok(files.includes(file), `${file} in ${files.join(', ')}`);
  }
  const fieldError = await app.read('src/lib/components/ui/field/FieldError.svelte');
  assert.ok(fieldError.includes('from "$lib/reveal.svelte"'), fieldError);
});

test('add agent-bridge installs the Svelte AgentBridge', async t => {
  const { app, io } = await initialized(t, 'sveltekit');
  io.installDependencies = async ({ specs }) => ({ installed: specs });
  const result = await runCli(['add', 'agent-bridge', '--yes', '--json'], io);
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  assert.ok(result.result.data.changedFiles.includes('src/lib/agent-bridge.svelte'), result.result.data.changedFiles.join(', '));
  const bridge = await app.read('src/lib/agent-bridge.svelte');
  assert.ok(bridge.includes('from "$lib/agent-control"'), bridge);
  assert.ok(bridge.includes('from "$lib/agent-core"'), bridge);
});

test('a SvelteKit 3 app takes its aliases from the imports of package.json', async t => {
  const app = await consumer(t, { framework: 'sveltekit', kit: 3 });
  const project = await detectProject({ cwd: app.root });
  assert.equal(project.framework, 'sveltekit');
  assert.deepEqual(project.config.aliases, { ui: '#lib/components/ui', lib: '#lib', hooks: '#lib/hooks' });
  assert.deepEqual(project.config.directories, { ui: 'src/lib/components/ui', lib: 'src/lib', hooks: 'src/lib/hooks' });
});

test('add names the files it imports in a SvelteKit 3 app', async t => {
  const { app, io } = await initialized(t, 'sveltekit', 3);
  io.installDependencies = async ({ specs }) => ({ installed: specs });
  const result = await runCli(['add', 'checkbox', 'chart', 'agent-bridge', '--yes', '--json'], io);
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  const component = await app.read('src/lib/components/ui/checkbox/Checkbox.svelte');
  for (const specifier of ['#lib/utils.js', '#lib/presence.svelte.js', '#lib/components/ui/label/index.js']) assert.ok(component.includes(`from "${specifier}"`), `${specifier} in ${component}`);
  // package.json imports are exact: TypeScript adds neither an extension nor index to them.
  const files = result.result.data.changedFiles.filter(file => /^src\/lib\/.*\.(ts|svelte)$/.test(file));
  for (const file of files) {
    for (const [, specifier] of (await app.read(file)).matchAll(/["'](#lib\/[^"']+)["']/g)) {
      const target = specifier.replace('#lib/', 'src/lib/').replace(/\.js$/, '.ts');
      assert.ok(files.includes(target), `${file} imports ${specifier}`);
    }
  }
});

test('a SvelteKit 3 app that keeps an alias or paths of its own uses it', async t => {
  const app = await consumer(t, { framework: 'sveltekit', kit: 3 });
  await app.write('node_modules/$app/tsconfig.json', { compilerOptions: { paths: { $lib: ['../../src/lib'], '$lib/*': ['../../src/lib/*'] } } });
  const kept = await detectProject({ cwd: app.root });
  assert.deepEqual(kept.config.aliases, { ui: '$lib/components/ui', lib: '$lib', hooks: '$lib/hooks' });
  assert.equal(kept.config.directories.ui, 'src/lib/components/ui');
  await app.write('node_modules/$app/tsconfig.json', { compilerOptions: { paths: {} } });
  await app.write('tsconfig.json', { extends: '$app/tsconfig', compilerOptions: { paths: { '@/*': ['./src/*'] } } });
  const own = await detectProject({ cwd: app.root });
  assert.deepEqual(own.config.directories, { ui: 'src/components/ui', lib: 'src/lib', hooks: 'src/hooks' });
});

test('a SvelteKit 3 app without svelte-kit sync is told to run it', async t => {
  const app = await consumer(t, { framework: 'sveltekit', kit: 3 });
  await fs.rm(`${app.root}/node_modules`, { recursive: true });
  await assert.rejects(detectProject({ cwd: app.root }), error => /svelte-kit sync/.test(error.message));
});

test('a SvelteKit app made with the Tailwind add-on keeps its CSS in src/routes/layout.css', async t => {
  const app = await consumer(t, { framework: 'sveltekit', kit: 3 });
  await fs.rm(`${app.root}/src/app.css`);
  await app.write('src/routes/layout.css', "@import 'tailwindcss';\n");
  assert.equal((await detectProject({ cwd: app.root })).config.css, 'src/routes/layout.css');
});

test('a component with no Svelte version yet says so', async t => {
  const { project } = await initialized(t, 'svelte');
  // Every component has a Svelte version, so this catalog leaves one out.
  const manifest = JSON.parse(await fs.readFile(new URL('../../core/data/manifest.json', import.meta.url), 'utf8'));
  manifest.frameworks.svelte.items = manifest.frameworks.svelte.items.filter(item => item.name !== 'chart');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-catalog-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify(manifest));
  const partial = await createCore({ dataUrl: pathToFileURL(path.join(dir, 'manifest.json')) });
  await assert.rejects(planAdd({ project, core: partial, names: ['chart'] }), { code: 'WW_COMPONENT', message: 'chart has no Svelte version yet.' });
});
