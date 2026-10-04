// Theme generator tests: contrast for the 6 Designer sample accents, seed exactness under the
// round-2 on-accent rule, and the CVD / CIEDE2000 floor for the first 4 chart series.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  wcagContrast, oklch, differenceCiede2000, filterDeficiencyProt, filterDeficiencyDeuter, filterDeficiencyTrit,
} from 'culori';
import Color from 'colorjs.io';
import { build } from '../src/build.mjs';
import { generateTheme } from '../src/theme.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const SAMPLES = ['#7c5cff', '#f54e00', '#0ea5e9', '#22c55e', '#eab308', '#111111'];
const HUES = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple'];
const MODES = ['dark', 'light'];
const apca = (fg, bg) => Math.abs(new Color(bg).contrast(new Color(fg), 'APCA'));

async function buildSeed(accent, grayTint = 0) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-theme-'));
  const seedPath = path.join(dir, 'seed.json');
  fs.writeFileSync(seedPath, JSON.stringify({ seed: {
    accent: { $value: accent }, 'gray-tint': { $value: grayTint },
    'radius-base': { $value: '8px' }, density: { $value: 'default' } } }));
  await build({ seedPath, out: path.join(dir, 'out') });
  return Object.fromEntries(MODES.map((m) => [m, JSON.parse(fs.readFileSync(path.join(dir, 'out/json', `${m}.json`), 'utf8'))]));
}

for (const accent of SAMPLES) {
  test(`sample accent ${accent}: zero contrast failures (generator + built output)`, async () => {
    const theme = generateTheme({ accent, 'gray-tint': 0 });
    const failed = theme.checks.filter((c) => !c.pass);
    assert.deepEqual(failed, [], `generator checks failed: ${JSON.stringify(failed)}`);

    const out = await buildSeed(accent);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      const at = (fg, bg, min, metric = 'wcag') => {
        const v = metric === 'wcag' ? wcagContrast(t[fg], t[bg]) : apca(t[fg], t[bg]);
        assert.ok(v >= min, `${accent} ${mode}: ${fg} on ${bg} ${metric} ${v.toFixed(2)} < ${min}`);
      };
      at('color-text-primary', 'color-background-surface', 7);
      at('color-text-secondary', 'color-background-surface', 4.5);
      at('color-text-tertiary', 'color-background-surface', 3);
      at('color-text-inverse', 'color-background-inverse', 7);
      at('color-accent', 'color-background-page', 3);
      at('color-focus-ring', 'color-background-page', 3);
      at('color-text-on-accent', 'color-accent', 4.5);
      at('color-icon-on-accent', 'color-accent', 4.5);
      at('color-text-accent', 'color-background-surface', 4.5);
      at('color-text-accent', 'color-background-surface', 60, 'apca');
      at('color-text-accent', 'color-accent-muted', 4.5);
      at('color-text-on-muted', 'color-accent-muted', 7);
      for (const h of HUES) {
        at(`color-${h}`, 'color-background-page', 3);
        at(`color-text-${h}`, `color-background-${h}`, 4.5);
        at(`color-text-${h}`, 'color-background-surface', 4.5);
        at(`color-text-${h}`, 'color-background-surface', 60, 'apca');
      }
      for (const s of ['danger', 'success', 'warning']) at(`color-text-${s}`, `color-background-${s}`, 4.5);
      assert.ok(['#ffffff', '#0a0a0a'].includes(t['color-text-on-accent']), `${mode}: on-accent ${t['color-text-on-accent']}`);
    }
  });
}

// Round-2 rule: on-accent tries white AND #0a0a0a, keeps those >= 4.5:1, picks the higher ratio.
// The seed is adjusted (lightness only) only if no on-color passes OR the seed is < 3:1 on the page.
const EXACT = { '#7c5cff': 4.56, '#f54e00': 5.63, '#0ea5e9': 7.14 };
for (const [accent, ratio] of Object.entries(EXACT)) {
  test(`seed ${accent}: near-black on-accent (${ratio}:1), exact wherever the seed is >= 3:1 on the page`, async () => {
    const out = await buildSeed(accent);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      const pageOk = wcagContrast(accent, t['color-background-page']) >= 3;
      assert.equal(t['color-text-on-accent'], '#0a0a0a', `${mode}: on-accent`);
      if (pageOk) {
        assert.equal(t['color-accent'], accent, `${mode}: accent must stay exact`);
        assert.equal(Number(wcagContrast('#0a0a0a', accent).toFixed(2)), ratio);
      } else {
        // Only #0ea5e9 in light mode: 2.77:1 on the white page < 3:1, so lightness moves; hue is kept.
        assert.equal(`${accent} ${mode}`, '#0ea5e9 light');
        assert.ok(wcagContrast(t['color-accent'], t['color-background-page']) >= 3);
        assert.ok(Math.abs(oklch(t['color-accent']).h - oklch(accent).h) < 1, 'hue must be kept');
      }
    }
  });
}

// Chart palette: CVD + CIEDE2000.
const VISION = { normal: (c) => c, protan: filterDeficiencyProt(1), deutan: filterDeficiencyDeuter(1), tritan: filterDeficiencyTrit(1) };
const de00 = differenceCiede2000();
const CHART = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/chart-palette.json'), 'utf8')).order;
const FIRST4_FLOOR = 10; // required; achieved 11.42 on OKLCH / 11.54 on shipped hex (yellow vs teal)

test('chart-palette.json matches the generator order (7 hues, no gray, red/green apart)', () => {
  for (const accent of SAMPLES) assert.deepEqual(generateTheme({ accent }).chart.order, CHART, accent);
  assert.equal(CHART.length, 7);
  assert.ok(!CHART.includes('gray'));
  assert.ok(Math.abs(CHART.indexOf('red') - CHART.indexOf('green')) > 1);
});

test(`first 4 chart series: min dE2000 >= ${FIRST4_FLOOR} under each CVD simulation, both modes`, async () => {
  let floor = Infinity;
  for (const accent of SAMPLES) {
    const out = await buildSeed(accent);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      const series = out[mode].chartPalette.slice(0, 4);
      assert.deepEqual(series, CHART.slice(0, 4).map((h) => `color-${h}`));
      for (const [vision, f] of Object.entries(VISION)) {
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
          const d = de00(f(t[series[i]]), f(t[series[j]]));
          floor = Math.min(floor, d);
          assert.ok(d >= FIRST4_FLOOR, `${accent} ${mode} ${vision}: ${series[i]} vs ${series[j]} dE00 ${d.toFixed(2)}`);
        }
      }
    }
  }
  console.log(`# achieved first-4 floor: dE00 ${floor.toFixed(2)}`);
});

test('icon tokens alias text tokens, matching alias.json (Designer decision: icons keep 4.5:1)', () => {
  const theme = generateTheme({ accent: '#0091ce' });
  for (const mode of ['light', 'dark']) {
    assert.equal(theme.refs[mode]['icon-primary'], 'text-primary', mode);
    assert.equal(theme.refs[mode]['icon-secondary'], 'text-secondary', mode);
    assert.equal(theme.tokens[mode]['icon-primary'], theme.tokens[mode]['text-primary'], mode);
    assert.equal(theme.tokens[mode]['icon-secondary'], theme.tokens[mode]['text-secondary'], mode);
  }
});
