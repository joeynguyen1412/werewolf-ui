import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { detectProject } from '../src/project.mjs';
import { planAdd } from '../src/commands/add.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });

async function initialized(t) {
  const app = await consumer(t, { framework: 'angular' });
  const io = { cwd: app.root, core, isTTY: false, env: {}, installDependencies: async ({ specs }) => ({ installed: specs }) };
  const init = await runCli(['init', '--yes', '--json'], io);
  assert.equal(init.exitCode, 0, JSON.stringify(init));
  return { app, io, project: await detectProject({ cwd: app.root }) };
}

test('an Angular app is detected without React', async t => {
  const app = await consumer(t, { framework: 'angular' });
  const project = await detectProject({ cwd: app.root });
  assert.equal(project.framework, 'angular');
  assert.equal(project.config.css, 'src/styles.css');
  assert.equal(project.reactVersion, null);
  assert.equal(project.angularVersion, '^22.0.0');
  assert.deepEqual(project.config.aliases, { ui: '@/components/ui', lib: '@/lib', hooks: '@/hooks' });
});

test('an Angular app needs Angular 21 or 22', async t => {
  const app = await consumer(t, { framework: 'angular' });
  const manifest = JSON.parse(await app.read('package.json'));
  for (const [range, supported] of [['^21.2.0', true], ['>=21.0.0 <23.0.0', true], ['^20.3.0', false], ['^23.0.0', false]]) {
    manifest.dependencies['@angular/core'] = range;
    await app.write('package.json', manifest);
    const detected = detectProject({ cwd: app.root });
    if (supported) assert.equal((await detected).framework, 'angular');
    else await assert.rejects(detected, error => error.code === 'WW_PROJECT_VERSION' && /@angular\/core version 21 or 22/.test(error.message));
  }
});

test('a new Angular app, which has no import alias, is told what to add', async t => {
  const app = await consumer(t, { framework: 'angular' });
  await app.write('tsconfig.json', '/* made by ng new */\n{ "compilerOptions": { "strict": true }, "files": [], "references": [{ "path": "./tsconfig.app.json" }] }');
  await app.write('tsconfig.app.json', { extends: './tsconfig.json', include: ['src/**/*.ts'] });
  await assert.rejects(detectProject({ cwd: app.root }), error => error.code === 'WW_PROJECT_ALIAS' && error.message.includes('"paths": { "@/*": ["./src/*"] }'));
});

test('add installs the Angular components, one file each, with what they import', async t => {
  const { app, io, project } = await initialized(t);
  const plan = await planAdd({ project, core, names: ['checkbox', 'button'] });
  assert.deepEqual(plan.componentNames.sort(), ['button', 'checkbox', 'label', 'tooltip']);
  for (const spec of ['@floating-ui/dom@^1.8.0', '@tabler/icons-angular@^3.62.0', 'class-variance-authority@^0.7.1', 'cn@0.4.0']) assert.ok(plan.dependencySpecs.includes(spec), `${spec} in ${plan.dependencySpecs.join(' ')}`);
  // Angular's own packages are the app's to choose.
  assert.ok(!plan.dependencySpecs.some(spec => /react|vue|svelte|@angular\/|^rxjs/.test(spec)), plan.dependencySpecs.join(' '));

  const result = await runCli(['add', 'checkbox', '--yes', '--json'], io);
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  const files = result.result.data.changedFiles;
  for (const file of ['src/components/ui/checkbox.ts', 'src/components/ui/label.ts', 'src/components/ui/tooltip.ts', 'src/lib/overlay.ts', 'src/lib/part.ts', 'src/lib/utils.ts', 'src/lib/agent-core.ts']) assert.ok(files.includes(file), `${file} in ${files.join(', ')}`);
  assert.ok(!files.some(file => /\.(?:tsx|vue|svelte)$/.test(file)), files.join(', '));
  for (const file of files.filter(file => file.endsWith('.ts'))) {
    const source = await app.read(file);
    assert.doesNotMatch(source, /@\/registry\/|from "(?:react|vue|svelte)/, file);
    for (const [, specifier] of source.matchAll(/from "@\/([^"]+)"/g)) assert.ok(files.includes(`src/${specifier}.ts`), `${file} imports ${specifier}`);
  }
});

test('every Angular component installs with everything it imports', async t => {
  const { project } = await initialized(t);
  const names = fs.readdirSync(new URL('../../../registry/werewolf/angular/ui/', import.meta.url)).map(file => file.replace(/\.ts$/, ''));
  const plan = await planAdd({ project, core, names });
  const files = new Map(plan.writes.files.filter(file => file.path.startsWith('src/') && file.path.endsWith('.ts')).map(file => [file.path, file.after.toString()]));
  for (const [file, source] of files) for (const [, specifier] of source.matchAll(/from "@\/([^"]+)"/g)) assert.ok(files.has(`src/${specifier}.ts`), `${file} imports ${specifier}`);
});

test('add agent-bridge installs the Angular AgentBridge', async t => {
  const { app, io } = await initialized(t);
  const result = await runCli(['add', 'agent-bridge', '--yes', '--json'], io);
  assert.equal(result.exitCode, 0, JSON.stringify(result));
  assert.ok(result.result.data.changedFiles.includes('src/lib/agent-bridge.ts'), result.result.data.changedFiles.join(', '));
  const bridge = await app.read('src/lib/agent-bridge.ts');
  for (const specifier of ['@/lib/agent-control', '@/lib/agent-core']) assert.ok(bridge.includes(`from "${specifier}"`), bridge);
});
