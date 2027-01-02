import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build, readSeed } from '../src/build.mjs';
import { readBuiltTokens } from '../src/read.mjs';
import { chartOrderFromAlias } from '../src/resolve.mjs';
import { writeTokens } from '../src/write.mjs';
import { themeFor } from '../src/derive.mjs';
import { legacyOutputBytes } from './helpers/legacy-native.mjs';

const read = async relative => JSON.parse(await fs.readFile(new URL(relative, import.meta.url), 'utf8'));
const alias = await read('../../../tokens/alias.json');
const seed = readSeed(new URL('../../../tokens/seed.json', import.meta.url));
// Approved output snapshots: 2026-10-15 foundations, 2026-10-16 chart order, soft backgrounds, white marker border and SVG shadow utilities, 2026-10-20 ring-accent, 2026-10-26 material-clear and higher glass saturation, 2026-10-30 glass gloss on glossy Button, 2026-11-08 inline sizes, 2026-11-15 shadow-inset and the raised bevel, 2026-11-18 the bottom Sheet scrim and spring (web only), 2026-11-21 the corner-smoothing token and its web rule, reworked after review to smooth only radius-scale corners, 2026-11-29 the shortest rgba alpha that keeps the same 8-bit value (web only), 2026-12-01 icon-check-draw and icon-leave-scale (web only), 2026-12-13 material-even-edge and the material top edge variable (web only), 2026-12-18 the glass drop kept in dark only for a glass control (web only), 2026-12-19 size-panel-xl (640px) for wide bottom sheets, 2026-12-22 the near-white light seat and surface-picked, 2027-01-02 chart series descriptions without chart-palette.json (web/dark.css and web/light.css comments only), 2027-01-02 DTCG 2025.10 JSON export and resolver replacing json/dark.json and json/light.json.
const hashes = await read('./fixtures/build-sha256.json');
const allPlatforms = ['web', 'ios', 'android'];
async function output(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-write-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return path.join(root, 'output');
}

for (const [name, relative] of [['default', '../../../tokens/seed.json'], ['violet', '../../../tokens/fixtures/seed.violet.json']]) {
  test(`${name} output matches approved foundation bytes with the native sizing normalization`, async t => {
    const out = await output(t);
    const seedPath = new URL(relative, import.meta.url);
    const result = await writeTokens({ seed: readSeed(seedPath), alias, out, platforms: allPlatforms });
    assert.deepEqual(result, { out, files: Object.keys(hashes[name]) });
    for (const file of result.files) {
      const contents = await fs.readFile(path.join(out, file));
      assert.equal(createHash('sha256').update(legacyOutputBytes(file, contents)).digest('hex'), hashes[name][file], file);
      assert.ok(!contents.toString().includes('_derived'), file);
    }
    const wrapperOut = await output(t);
    assert.equal(await build({ seedPath, out: wrapperOut }), wrapperOut);
    for (const file of result.files) assert.deepEqual(await fs.readFile(path.join(wrapperOut, file)), await fs.readFile(path.join(out, file)), file);
  });
}

for (const platforms of [['web'], ['ios'], ['android'], ['ios', 'android'], ['web', 'android'], ['web', 'ios']]) {
  test(`only ${platforms.join(', ')} artifacts and JSON are emitted`, async t => {
    const out = await output(t);
    const result = await writeTokens({ seed, alias, out, platforms });
    assert.deepEqual(result.files, Object.keys(hashes.default).filter(file => file.startsWith('json/') || platforms.includes(file.split('/')[0])));
    assert.deepEqual((await fs.readdir(out)).sort(), [...platforms, 'json'].sort());
    for (const file of result.files) assert.equal(createHash('sha256').update(legacyOutputBytes(file, await fs.readFile(path.join(out, file)))).digest('hex'), hashes.default[file], file);
  });
}

test('invalid platforms and output paths fail before writing anything', async t => {
  for (const platforms of [undefined, null, [], 'web', ['web', 'web'], ['desktop'], ['web', 'WEB'], [null], ['toString']]) {
    const out = await output(t);
    await assert.rejects(writeTokens({ seed, alias, out, platforms }), /platforms/);
    await assert.rejects(fs.access(out), { code: 'ENOENT' });
  }
  for (const out of [undefined, null, '', ' ', 12]) {
    await assert.rejects(writeTokens({ seed, alias, out, platforms: allPlatforms }), /out/);
  }
});

function withChartEntries(hues) {
  const copy = structuredClone(alias);
  for (let i = 1; i <= 8; i++) delete copy.color.chart[String(i)];
  for (const group of [copy.color.background.chart, copy.color.background['chart-strong'], copy.color.text['on-chart']]) {
    for (let i = 1; i <= 8; i++) delete group[String(i)];
  }
  hues.forEach((hue, i) => {
    const n = String(i + 1);
    copy.color.chart[n] = { $type: 'color', $value: `{color.${hue}}` };
    copy.color.background.chart[n] = { $type: 'color', $value: `{color.background.${hue}}` };
    copy.color.background['chart-strong'][n] = { $type: 'color', $value: `{_derived.hue.${hue}.strong}` };
    copy.color.text['on-chart'][n] = { $type: 'color', $value: `{_derived.hue.${hue}.on-solid}` };
  });
  return copy;
}

test('malformed aliases and chart data fail before creating output', async t => {
  const missing = structuredClone(alias);
  missing.color.accent.$value = '{_derived.missing}';
  const cycle = structuredClone(alias);
  cycle.color.accent.$value = '{color.accent}';
  const literal = structuredClone(alias);
  literal.color.accent.$value = '#111111';
  const legacyDefault = structuredClone(alias);
  legacyDefault.color.border.DEFAULT = legacyDefault.color.border.$root ?? legacyDefault.color.border.DEFAULT;
  delete legacyDefault.color.border.$root;
  const emptyChart = withChartEntries([]);
  const dupChart = structuredClone(alias);
  dupChart.color.chart['2'].$value = dupChart.color.chart['1'].$value;
  const unknownHueChart = structuredClone(alias);
  unknownHueChart.color.chart['1'].$value = '{color.unknown}';
  const nonContiguousChart = structuredClone(alias);
  delete nonContiguousChart.color.chart['2'];
  const tooManyChart = structuredClone(alias);
  tooManyChart.color.chart['9'] = { $type: 'color', $value: '{color.gray}' };
  const nonRefChart = structuredClone(alias);
  nonRefChart.color.chart['1'].$value = '#ff0000';
  for (const badAlias of [null, {}, [], missing, cycle, literal, emptyChart, dupChart, unknownHueChart, nonContiguousChart, tooManyChart, nonRefChart]) {
    const out = await output(t);
    await assert.rejects(writeTokens({ seed, alias: badAlias, out, platforms: allPlatforms }));
    await assert.rejects(fs.access(out), { code: 'ENOENT' });
  }
  {
    const out = await output(t);
    await assert.rejects(writeTokens({ seed, alias: legacyDefault, out, platforms: allPlatforms }), /\$root/);
    await assert.rejects(fs.access(out), { code: 'ENOENT' });
  }
});

test('contrast failures preserve existing files and leave no new artifacts', async t => {
  const out = await output(t);
  await fs.mkdir(out);
  await fs.writeFile(path.join(out, 'keep.txt'), 'existing');
  const check = themeFor(seed).checks[0];
  const original = { ...check };
  t.after(() => Object.assign(check, original));
  check.pass = false;
  check.value = 0;
  await assert.rejects(writeTokens({ seed, alias, out, platforms: allPlatforms }), /contrast\/gamut check\(s\) failed/);
  assert.deepEqual(await fs.readdir(out), ['keep.txt']);
  assert.equal(await fs.readFile(path.join(out, 'keep.txt'), 'utf8'), 'existing');
});

test('concurrent builds isolate chart options and do not mutate supplied data', async t => {
  const first = await output(t);
  const second = await output(t);
  const firstAlias = withChartEntries(['blue', 'green']);
  const secondAlias = withChartEntries(['red', 'yellow']);
  const before = structuredClone({ seed, alias, firstAlias, secondAlias });
  await Promise.all([
    writeTokens({ seed, alias: firstAlias, out: first, platforms: allPlatforms }),
    writeTokens({ seed: { ...seed, accent: '#7c5cff' }, alias: secondAlias, out: second, platforms: allPlatforms }),
  ]);
  for (const [out, chartHues] of [[first, ['blue', 'green']], [second, ['red', 'yellow']]]) {
    const palette = chartHues.map((_, i) => `colorChart${i + 1}`);
    assert.match(await fs.readFile(path.join(out, 'ios/WerewolfDark.swift'), 'utf8'), new RegExp(`chartPalette:.*\\[${palette.join(', ')}\\]`));
    assert.match(await fs.readFile(path.join(out, 'android/WerewolfLight.kt'), 'utf8'), new RegExp(`chartPalette = listOf\\(${palette.join(', ')}\\)`));
    const json = readBuiltTokens(path.join(out, 'json'), { theme: 'dark' });
    assert.deepEqual(json.chartPalette, chartHues.map((_, i) => `color-chart-${i + 1}`));
    for (const [i, hue] of chartHues.entries()) {
      assert.equal(json.tokens[`color-chart-${i + 1}`], json.tokens[`color-${hue}`]);
      assert.equal(json.tokens[`color-background-chart-${i + 1}`], json.tokens[`color-background-${hue}`]);
    }
  }
  assert.deepEqual({ seed, alias, firstAlias, secondAlias }, before);
});

for (const fixture of ['../../../tokens/seed.json', '../../../tokens/fixtures/seed.violet.json']) {
  test(`native constants use decided touch dimensions and preserve other format contracts (${fixture})`, async t => {
    const out = await output(t);
    const choices = readSeed(new URL(fixture, import.meta.url));
    const before = structuredClone(choices);
    await writeTokens({ seed: choices, alias, out, platforms: allPlatforms });
    for (const mode of ['Dark', 'Light']) {
      const swift = await fs.readFile(path.join(out, `ios/Werewolf${mode}.swift`), 'utf8');
      const kotlin = await fs.readFile(path.join(out, `android/Werewolf${mode}.kt`), 'utf8');
      for (const [name, expected] of [['sizeElementSm', 28], ['sizeElementMd', 36], ['sizeElementLg', 44], ['sizeElementXl', 48], ['sizeTargetMin', 44], ['fontSizeInput', 16]]) {
        assert.ok(swift.includes(`    public static let ${name}: CGFloat = ${expected}\n`), `${mode} ${name}`);
        assert.ok(kotlin.includes(`    val ${name} = ${expected}.${name === 'fontSizeInput' ? 'sp' : 'dp'}\n`), `${mode} ${name}`);
      }
      assert.match(swift, /public enum Werewolf(Dark|Light)/);
      assert.match(kotlin, /package dev\.werewolfui\.tokens/);
      const element = fixture.endsWith('seed.json') ? 14 : 8;
      assert.match(swift, new RegExp(`radiusElement: CGFloat = ${element}\\n`));
      assert.match(kotlin, new RegExp(`radiusElement = ${element}\\.dp\\n`));
      assert.match(swift, /fontSizeMd: CGFloat = 16\n/);
      assert.match(kotlin, /fontSizeMd = 16\.sp\n/);
      for (const [name, leading] of [['lineHeightXs', 16], ['lineHeightSm', 20], ['lineHeightMd', 24], ['lineHeightLg', 28], ['lineHeightXl', 28], ['bodyLeading', 20], ['heading1Leading', 38], ['heading2Leading', 30], ['heading3Leading', 24], ['displayLeading', 44]]) {
        assert.ok(swift.includes(`    public static let ${name}: CGFloat = ${leading}\n`), `${mode} ${name} points`);
        assert.ok(kotlin.includes(`    val ${name} = ${leading}.sp\n`), `${mode} ${name} sp`);
      }
      assert.match(swift, /durationFast: TimeInterval = 0\.16\n/);
      assert.match(kotlin, /durationFastMs = 160\n/);
      const palette = chartOrderFromAlias(alias).map((_, i) => `colorChart${i + 1}`).join(', ');
      assert.ok(swift.includes(`chartPalette: [Color] = [${palette}]`));
      assert.ok(kotlin.includes(`chartPalette = listOf(${palette})`));
      assert.ok(!swift.includes('_derived') && !kotlin.includes('_derived'));
      assert.ok(!swift.includes('shadowMed') && !kotlin.includes('shadowMed'));
      const json = readBuiltTokens(path.join(out, 'json'), { theme: mode.toLowerCase() });
      assert.equal(json.tokens['size-element-md'], '32px');
      assert.equal(json.tokens['font-size-input'], '14px');
    }
    assert.deepEqual(choices, before);
  });
}

test('web-only tokens (safe area insets, z-index, the bottom Sheet scrim and spring) stay out of Swift and Kotlin; panel widths ship to native', async t => {
  const out = await output(t);
  const result = await writeTokens({ seed, alias, out, platforms: allPlatforms });
  for (const file of result.files.filter(f => /\.(swift|kt)$/.test(f))) {
    const text = await fs.readFile(path.join(out, file), 'utf8');
    assert.doesNotMatch(text, /zIndex|spacingSafe|safe-area|env\(|ScrimSheet|[sS]pring|linear\(/, file);
    assert.match(text, /sizePanelSidebar/, file);
  }
  const werewolfCss = await fs.readFile(path.join(out, 'web/werewolf.css'), 'utf8');
  for (const token of ['z-index-overlay', 'spacing-safe-bottom', 'color-overlay-scrim-sheet', 'ease-spring']) {
    assert.match(werewolfCss, new RegExp(token), 'web/werewolf.css');
  }
  const resolvedDark = readBuiltTokens(path.join(out, 'json'), { theme: 'dark' }).tokens;
  for (const token of ['z-index-overlay', 'spacing-safe-bottom', 'color-overlay-scrim-sheet', 'ease-spring']) {
    assert.ok(token in resolvedDark, `json dark missing ${token}`);
  }
});
