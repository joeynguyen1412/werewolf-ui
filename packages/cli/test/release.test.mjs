import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolveManagerCommand } from '../src/package-manager.mjs';
import { nativeTypeNames } from '../../../scripts/native-components.mjs';

test('release pack excludes stale build files and includes the complete offline executable graph', async t => {
  const stale = new URL('../dist/release-stale-fixture.txt', import.meta.url);
  await fs.writeFile(stale, 'This file must never ship.');
  t.after(() => fs.rm(stale, { force: true }));
  const command = await resolveManagerCommand('npm');
  const { stdout } = await promisify(execFile)(command.executable,
    [...command.prefix, 'pack', '--dry-run', '--json', '--ignore-scripts', '-w', 'werewolf-ui'],
    { cwd: fileURLToPath(new URL('../../../', import.meta.url)), timeout: 30000 });
  const [packed] = JSON.parse(stdout);
  const nativeNames = [...nativeTypeNames(), 'WerewolfBreadcrumbRuntime', 'WerewolfCalendarGrid', 'WerewolfCalendarMath', 'WerewolfChatRuntime', 'WerewolfCitationRuntime', 'WerewolfCollapsibleRuntime', 'WerewolfColorPickerRuntime', 'WerewolfCopyButtonRuntime', 'WerewolfEmojiData', 'WerewolfEmojiPickerRuntime', 'WerewolfLogoData', 'WerewolfLogoRuntime', 'WerewolfMessageActionsRuntime', 'WerewolfPhoneInputRuntime', 'WerewolfFonts', 'WerewolfIcons', 'WerewolfLayers', 'WerewolfListRuntime', 'WerewolfMeter', 'WerewolfModifiers', 'WerewolfPageRuntime', 'WerewolfPaginationRuntime', 'WerewolfRatingRuntime', 'WerewolfSortableListRuntime', 'WerewolfSpinnerArc', 'WerewolfStrings', 'WerewolfTheme', 'WerewolfTimeColumns', 'WerewolfToaster', 'WerewolfChartModel', 'WerewolfChartGeometry', 'WerewolfChartPalette', 'WerewolfChartFormat', 'WerewolfChartInteraction', 'WerewolfChartAccessibility', 'WerewolfPlot', 'WerewolfRangeMath', 'WerewolfSliderRuntime', 'WerewolfTableRuntime', 'WerewolfTokenizerRuntime', 'WerewolfToolCallRuntime'].sort();
  const androidNames = [...nativeNames, 'WerewolfBackdropBlur', 'WerewolfContextMenuRuntime'].sort();
  const nativeFiles = [
    ...androidNames.map(name => `data/native/android/${name}.kt`),
    ...nativeNames.map(name => `data/native/ios/${name}.swift`),
  ];
  assert.deepEqual(packed.files.map(file => file.path).sort(), [
    'LICENSE', 'README.md', 'data/manifest.json', 'dist/THIRD-PARTY-NOTICES.txt',
    'dist/cli.mjs', 'dist/core.mjs', 'dist/lint.mjs', 'dist/package-manager.mjs',
    'dist/paths.mjs', 'dist/project.mjs', 'package.json',
    ...nativeFiles,
  ].sort());
  const metadata = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
  for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    for (const [name, version] of Object.entries(metadata[group] ?? {})) {
      assert.ok(!name.startsWith('@werewolf-ui/') && !version.startsWith('workspace:'), name);
    }
  }
  assert.equal(metadata.private, undefined, 'Joey approves publishing 0.1.0-alpha.0.');
  assert.equal(metadata.version, '0.2.5');
  // Trusted publishing rejects a package whose repository differs from the publishing workflow's repository.
  assert.deepEqual(metadata.repository, { type: 'git', url: 'git+https://github.com/joeynguyen1412/werewolf-ui.git', directory: 'packages/cli' });
});
