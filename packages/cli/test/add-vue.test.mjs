import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { detectProject } from '../src/project.mjs';
import { planAdd } from '../src/commands/add.mjs';
import { remapVueImports } from '../src/imports.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const aliases = { ui: '@/components/ui', lib: '@/lib', hooks: '@/hooks' };

async function initialized(t, framework) {
  const app = await consumer(t, { framework });
  const io = { cwd: app.root, core, isTTY: false, env: {} };
  const init = await runCli(['init', '--yes', '--json'], io);
  assert.equal(init.exitCode, 0, JSON.stringify(init));
  return { app, io, project: await detectProject({ cwd: app.root }) };
}

test('a Vue app on Vite and a Nuxt app are detected without React', async t => {
  for (const [framework, css] of [['vue', 'src/style.css'], ['nuxt', 'app/assets/css/main.css']]) {
    const app = await consumer(t, { framework });
    const project = await detectProject({ cwd: app.root });
    assert.equal(project.framework, framework);
    assert.equal(project.config.css, css);
    assert.equal(project.reactVersion, null);
    assert.equal(project.vueVersion, '^3.5.0');
  }
});

test('a Vue app needs Vue 3', async t => {
  const app = await consumer(t, { framework: 'vue' });
  const manifest = JSON.parse(await app.read('package.json'));
  manifest.dependencies.vue = '^2.7.0';
  await app.write('package.json', manifest);
  await assert.rejects(detectProject({ cwd: app.root }), (error) => /vue/.test(error.message));
});

test('remapVueImports rewrites the script imports and leaves the template alone', () => {
  const source = [
    '<script setup lang="ts">',
    'import { cn } from "@/registry/werewolf/lib/utils"',
    'import { LabelRow } from "@/registry/werewolf/vue/ui/label"',
    'import { useIndicatorBox } from "@/registry/werewolf/vue/lib/indicator"',
    'import { buttonVariants } from "."',
    '</script>',
    '',
    '<template>',
    '  <a href="@/registry/werewolf/lib/utils">x</a>',
    '</template>',
  ].join('\n');
  const out = remapVueImports({ source, aliases });
  assert.match(out, /from "@\/lib\/utils"/);
  assert.match(out, /from "@\/components\/ui\/label"/);
  assert.match(out, /from "@\/lib\/indicator"/);
  assert.match(out, /from "\."/);
  assert.match(out, /href="@\/registry\/werewolf\/lib\/utils"/);
});

for (const framework of ['vue', 'nuxt']) {
  test(`add installs the Vue components in a ${framework} app`, async t => {
    const { app, io, project } = await initialized(t, framework);
    const plan = await planAdd({ project, core, names: ['switch', 'button'] });
    assert.deepEqual(plan.componentNames.sort(), ['button', 'label', 'switch', 'tooltip']);
    for (const spec of ['reka-ui@^2.12.0', '@tabler/icons-vue@^3.60.0', 'class-variance-authority@^0.7.1', 'cn@0.4.0']) assert.ok(plan.dependencySpecs.includes(spec), spec);
    assert.ok(!plan.dependencySpecs.some(spec => spec.includes('react')), plan.dependencySpecs.join(' '));
    io.installDependencies = async ({ specs }) => ({ installed: specs });
    const result = await runCli(['add', 'switch', '--yes', '--json'], io);
    assert.equal(result.exitCode, 0, JSON.stringify(result));
    const base = framework === 'nuxt' ? 'app' : 'src';
    const files = result.result.data.changedFiles;
    for (const file of ['components/ui/switch/Switch.vue', 'components/ui/switch/index.ts', 'components/ui/label/Label.vue', 'components/ui/tooltip/Tooltip.vue', 'lib/utils.ts', 'lib/field-surface.ts']) {
      assert.ok(files.includes(`${base}/${file}`), `${file} in ${files.join(', ')}`);
    }
    assert.ok(!files.some(file => /\.tsx$/.test(file)), files.join(', '));
    // The Vue agent-control, on the framework-free agent-core, never the React one.
    const agentControl = await app.read(`${base}/lib/agent-control.ts`);
    assert.match(agentControl, /from "vue"/);
    assert.match(agentControl, /from "@\/lib\/agent-core"/);
    assert.doesNotMatch(agentControl, /react/i);
    assert.doesNotMatch(await app.read(`${base}/lib/agent-core.ts`), /from "(vue|react)/);
    const component = await app.read(`${base}/components/ui/switch/Switch.vue`);
    assert.match(component, /from "@\/lib\/utils"/);
    assert.match(component, /from "@\/components\/ui\/label"/);
    assert.doesNotMatch(component, /@\/registry\//);
  });
}

test('a component with no Vue version yet says so', async t => {
  const { project } = await initialized(t, 'vue');
  // Every component has a Vue version, so this catalog leaves one out.
  const manifest = JSON.parse(await fs.readFile(new URL('../../core/data/manifest.json', import.meta.url), 'utf8'));
  manifest.frameworks.vue.items = manifest.frameworks.vue.items.filter(item => item.name !== 'chart');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-catalog-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify(manifest));
  const partial = await createCore({ dataUrl: pathToFileURL(path.join(dir, 'manifest.json')) });
  await assert.rejects(planAdd({ project, core: partial, names: ['chart'] }), { code: 'WW_COMPONENT', message: 'chart has no Vue version yet.' });
});
