import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nativeNames } from '../../../scripts/native-components.mjs';
import { buildData, writeCatalog } from '../scripts/build-data.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { publicType } from '../src/native/mapping/naming.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { buildRegistry } from '../src/registry.mjs';
import { REFERENCE_FILES } from '../src/skill-files.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));

async function repositoryFixture(t) {
  const fixture = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-data-'));
  t.after(() => fs.rm(fixture, { recursive: true, force: true }));
  for (const relative of ['registry.json', 'registry', 'components', 'tokens', 'skills/werewolf-design',
    'apps/docs/lib/usage.ts', 'packages/cli/package.json']) {
    const destination = path.join(fixture, relative);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.cp(path.join(root, relative), destination, { recursive: true });
  }
  return fixture;
}

test('data build derives the component inventory and public version from repository sources', async () => {
  const manifest = await buildData();
  const registry = JSON.parse(await fs.readFile(path.join(root, 'registry.json'), 'utf8'));
  const cli = JSON.parse(await fs.readFile(path.join(root, 'packages/cli/package.json'), 'utf8'));
  assert.equal(manifest.dataVersion, cli.version);
  assert.deepEqual(manifest.items.filter(item => item.type === 'registry:ui').map(item => item.name),
    registry.items.filter(item => item.type === 'registry:ui').map(item => item.name));
  const button = manifest.items.find(item => item.name === 'button');
  assert.deepEqual(button.registryDependencies, ['utils', 'tokens']);
  assert.ok(manifest.tokens.defaults.dark['color-accent']);
  assert.equal(manifest.tokens.chart, undefined);
  assert.ok(!JSON.stringify(manifest.tokens.defaults).includes('_derived'));
  assert.match(manifest.skill.files['references/size-loading.md'], /### 17\. Element sizes/);
  assert.match(manifest.skill.files['references/refine.md'], /#### bolder/);
  assert.match(manifest.skill.files['references/refine.md'], /#### quieter/);
  assert.match(manifest.skill.files['references/refine.md'], /#### polish/);
  assert.equal(manifest.skill.files['evals/cases.json'], undefined);
  assert.equal(manifest.rules, undefined);
  assert.deepEqual(manifest.bindingProperties, JSON.parse(await fs.readFile(path.join(root, 'components/binding-properties.json'), 'utf8')));
  const joined = await buildData({ joinSkill: true });
  assert.deepEqual(Object.keys(joined.skill.files), ['SKILL.md']);
  assert.match(joined.skill.files['SKILL.md'], /### 31\. /);
  const sections = joined.skill.files['SKILL.md'].match(/^## .+$/gm).map(line => line.slice(3));
  assert.deepEqual(sections, ['The one idea', 'Start from the closest example', 'Type', 'Spacing and alignment', 'Surfaces',
    'Motion and state', 'Size', 'Loading', 'Opacity', 'Glass', 'Layout', 'Identity and detail', 'Screens',
    'Native', 'Before you hand UI back', 'What you see, what you do', 'Four default AI looks', 'Review with fresh eyes', 'Refinement', 'Hand the work over']);
  assert.doesNotMatch(joined.skill.files['SKILL.md'], /references\//);
  assert.deepEqual(await buildData(), manifest);
});

for (const issue of ['duplicate', 'cycle', 'dependency', 'source', 'spec', 'orphan', 'binding']) {
  test(`data build rejects a repository with invalid ${issue}`, async t => {
    const fixture = await repositoryFixture(t);
    const filename = path.join(fixture, 'registry.json');
    const registry = JSON.parse(await fs.readFile(filename, 'utf8'));
    const button = registry.items.find(item => item.name === 'button');
    if (issue === 'duplicate') registry.items.push(button);
    if (issue === 'cycle') registry.items[0].registryDependencies = ['@werewolf/button'];
    if (issue === 'dependency') button.registryDependencies.push('@werewolf/missing');
    if (issue === 'source') button.files[0].path = 'registry/werewolf/ui/missing.tsx';
    if (issue === 'spec') await fs.rm(path.join(fixture, 'components/button.spec.json'));
    if (issue === 'orphan') registry.items = registry.items.filter(item => item.name !== 'button');
    if (issue === 'binding') {
      const specFile = path.join(fixture, 'components/button.spec.json');
      const spec = JSON.parse(await fs.readFile(specFile, 'utf8'));
      spec.tokens.base.root.color = 'color-does-not-exist';
      await fs.writeFile(specFile, JSON.stringify(spec));
    }
    await fs.writeFile(filename, JSON.stringify(registry));
    await assert.rejects(buildData({ root: fixture }), { code: 'WW_ASSETS' });
  });
}

test('shared registry builder retains dependency names before publication and changes only URLs on publication', () => {
  const source = buildRegistry({ root });
  const published = buildRegistry({ root, base: 'https://registry.example' });
  assert.deepEqual(source.registry, published.registry);
  for (let i = 0; i < source.items.length; i++) {
    assert.deepEqual(source.items[i].files, published.items[i].files);
    assert.deepEqual(published.items[i].registryDependencies,
      source.items[i].registryDependencies?.map(dependency => dependency.replace('@werewolf/', 'https://registry.example/r/') + '.json'));
  }
});

const NATIVE_PILOTS = nativeNames();
const NATIVE_RUNTIME = ['WerewolfBreadcrumbRuntime', 'WerewolfCalendarGrid', 'WerewolfCalendarMath', 'WerewolfChatRuntime', 'WerewolfCitationRuntime', 'WerewolfCollapsibleRuntime', 'WerewolfColorPickerRuntime', 'WerewolfCopyButtonRuntime', 'WerewolfEmojiData', 'WerewolfEmojiPickerRuntime', 'WerewolfLogoData', 'WerewolfLogoRuntime', 'WerewolfMessageActionsRuntime', 'WerewolfPhoneInputRuntime', 'WerewolfFonts', 'WerewolfIcons', 'WerewolfLayers', 'WerewolfListRuntime', 'WerewolfMeter', 'WerewolfModifiers', 'WerewolfPageRuntime', 'WerewolfPaginationRuntime', 'WerewolfRatingRuntime', 'WerewolfSortableListRuntime', 'WerewolfSpinnerArc', 'WerewolfStrings', 'WerewolfTheme', 'WerewolfTimeColumns', 'WerewolfToaster', 'WerewolfChartModel', 'WerewolfChartGeometry', 'WerewolfChartPalette', 'WerewolfChartFormat', 'WerewolfChartInteraction', 'WerewolfChartAccessibility', 'WerewolfPlot', 'WerewolfRangeMath', 'WerewolfSliderRuntime', 'WerewolfTableRuntime', 'WerewolfTokenizerRuntime', 'WerewolfToolCallRuntime'].sort();
const ANDROID_ONLY_RUNTIME = ['WerewolfBackdropBlur', 'WerewolfContextMenuRuntime'];
const NATIVE_PLATFORMS = [
  ['ios', '.swift', emitSwift],
  ['android', '.kt', emitKotlin],
];

test('data build writes generated native pilots and runtime for ios and android', async t => {
  const manifest = await buildData();
  for (const [platform, extension, emit] of NATIVE_PLATFORMS) {
    const group = manifest.native[platform];
    const componentPaths = NATIVE_PILOTS.map(name => `${platform}/${publicType(name)}${extension}`);
    const runtimeNames = platform === 'android' ? [...NATIVE_RUNTIME, ...ANDROID_ONLY_RUNTIME].sort() : NATIVE_RUNTIME;
    const runtimePaths = runtimeNames.map(name => `${platform}/${name}${extension}`);
    assert.deepEqual(group.components.map(file => file.path), componentPaths);
    assert.deepEqual(group.runtime.map(file => file.path), runtimePaths);
    for (const name of NATIVE_PILOTS) {
      const spec = manifest.items.find(item => item.name === name).spec;
      const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
      checkNativeSpec(spec, options);
      const emitted = emit(resolveSpec(spec, options), { version: manifest.dataVersion });
      const file = group.components.find(entry => entry.path === `${platform}/${publicType(name)}${extension}`);
      assert.equal(file.content, emitted.content);
      assert.match(file.content, new RegExp(`^// Generated file, must not be edited by hand\\. Source: components/${name}\\.spec\\.json \\(werewolf-ui ${manifest.dataVersion}\\)\\.\\n`));
    }
    for (const file of group.runtime) {
      const source = await fs.readFile(path.join(root, 'packages/core/src/native/runtime', platform, path.posix.basename(file.path)), 'utf8');
      assert.equal(file.content, source);
      assert.match(file.content, /^\/\/ Werewolf native runtime\. Hand-written, independent of the seed\.\n/);
    }
  }
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-native-catalog-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  await writeCatalog(manifest, directory);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(directory, 'manifest.json'), 'utf8')).native, manifest.native);
  for (const [platform] of NATIVE_PLATFORMS) {
    for (const file of [...manifest.native[platform].components, ...manifest.native[platform].runtime]) {
      assert.equal(await fs.readFile(path.join(directory, 'native', ...file.path.split('/')), 'utf8'), file.content);
    }
  }
});

test('data build validates packaged seed defaults with the core contract', async t => {
  const fixture = await repositoryFixture(t);
  const filename = path.join(fixture, 'tokens/seed.json');
  const seed = JSON.parse(await fs.readFile(filename, 'utf8'));
  seed.seed['gray-tint'].$value = '0.25';
  await fs.writeFile(filename, JSON.stringify(seed));
  await assert.rejects(buildData({ root: fixture }), { code: 'WW_SEED', exitCode: 2 });
});

test('every skill reference link resolves and every reference is linked from SKILL.md', async () => {
  const manifest = await buildData();
  const files = manifest.skill.files;
  const skillMd = files['SKILL.md'];
  for (const ref of REFERENCE_FILES) {
    assert.ok(skillMd.includes(`\`${ref}\``), `SKILL.md is missing route link to ${ref}`);
  }
  for (const [name, content] of Object.entries(files)) {
    for (const [, target] of content.matchAll(/`(references\/[a-z0-9-]+\.md)`/g)) {
      assert.ok(Object.hasOwn(files, target), `${name} links to unknown reference ${target}`);
    }
  }
});
