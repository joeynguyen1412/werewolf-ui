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
      for (const s of ['danger', 'success', 'warning']) {
        at(`color-text-${s}`, `color-background-${s}`, 4.5);
        at(`color-text-on-${s}`, `color-${s}`, 4.5);
        at(`color-icon-on-${s}`, `color-${s}`, 4.5);
      }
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

// Achromatic inversion: a seed with OKLCH chroma < 0.02 that fails 3:1 on a mode's page becomes that mode's
// text-primary (shadcn neutral) instead of a lightness-nudged mid-grey. Chromatic seeds keep the old rule.
const strategyOf = (accent, grayTint = 0) => {
  const th = generateTheme({ accent, 'gray-tint': grayTint });
  return { light: th.accentInfo.light.strategy, dark: th.accentInfo.dark.strategy, theme: th };
};

test('achromatic #111111 light: exact seed, white text-on-accent', async () => {
  assert.equal(strategyOf('#111111').light, 'exact');
  const t = (await buildSeed('#111111')).light.tokens;
  assert.equal(t['color-accent'], '#111111');
  assert.equal(t['color-text-on-accent'], '#ffffff');
  assert.equal(t['color-icon-on-accent'], '#ffffff');
  assert.ok(wcagContrast(t['color-text-on-accent'], t['color-accent']) >= 4.5);
});

for (const [accent, grayTint] of [['#111111', 0], ['#000000', 0], ['#12161d', 0], ['#12161d', 0.75], ['#0c1019', 0]]) {
  test(`achromatic ${accent} (gray-tint ${grayTint}) dark: inverted to text-primary with #0a0a0a on it`, async () => {
    const chroma = oklch(accent).c ?? 0;
    assert.ok(chroma < 0.02, `fixture chroma ${chroma}`);
    const { dark, light, theme } = strategyOf(accent, grayTint);
    assert.equal(dark, 'inverted');
    assert.equal(light, 'exact');
    assert.equal(theme.tokens.dark.accent, theme.tokens.dark['text-primary'], 'same L/C/H as text-primary');
    assert.deepEqual(theme.checks.filter((c) => !c.pass), []);

    const t = (await buildSeed(accent, grayTint)).dark.tokens;
    assert.equal(t['color-accent'], t['color-text-primary']);
    assert.equal(t['color-focus-ring'], t['color-accent']);
    assert.equal(t['color-text-on-accent'], '#0a0a0a');
    assert.equal(t['color-icon-on-accent'], '#0a0a0a');
    assert.ok(wcagContrast(t['color-accent'], t['color-background-page']) >= 3);
    assert.ok(wcagContrast(t['color-focus-ring'], t['color-background-page']) >= 3);
    assert.ok(wcagContrast(t['color-text-on-accent'], t['color-accent']) >= 4.5);
    assert.ok(wcagContrast(t['color-text-accent'], t['color-background-surface']) >= 4.5);
    assert.ok(apca(t['color-text-accent'], t['color-background-surface']) >= 60);
    assert.ok(wcagContrast(t['color-text-accent'], t['color-accent-muted']) >= 4.5);
    assert.ok(wcagContrast(t['color-text-on-muted'], t['color-accent-muted']) >= 7);
  });
}

test('achromatic light seed #f5f5f5 light: inverted to light text-primary with white on it', () => {
  const { light, dark, theme } = strategyOf('#f5f5f5');
  assert.deepEqual([light, dark], ['inverted', 'exact']);
  const t = theme.tokens.light;
  assert.equal(t.accent, t['text-primary']);
  assert.equal(t['on-accent'].hex, '#ffffff');
  assert.deepEqual(theme.checks.filter((c) => !c.pass), []);
});

test('inverted accent follows gray-tint (tinted near-black, gray-tint 0.75)', () => {
  const { theme } = strategyOf('#12161d', 0.75);
  const a = theme.tokens.dark.accent;
  assert.ok(a.c > 0.01, `accent chroma ${a.c}`);
  assert.ok(Math.abs(a.h - oklch('#12161d').h) < 1);
});

test('dark chromatic seed #1e3a8a: lightness-adjusted, not inverted', async () => {
  const { light, dark } = strategyOf('#1e3a8a');
  assert.deepEqual([light, dark], ['exact', 'lightness-adjusted']);
  const t = (await buildSeed('#1e3a8a')).dark;
  assert.notEqual(t.tokens['color-accent'], t.tokens['color-text-primary']);
  assert.ok(Math.abs(oklch(t.tokens['color-accent']).h - oklch('#1e3a8a').h) < 1, 'hue must be kept');
  assert.equal(t.tokens['color-text-on-accent'], '#ffffff');
});

test('chroma just above 0.02 (#0e131c) does not invert', () => {
  const chroma = oklch('#0e131c').c;
  assert.ok(chroma > 0.02 && chroma < 0.0205, `fixture chroma ${chroma}`);
  const { dark, theme } = strategyOf('#0e131c');
  assert.equal(dark, 'lightness-adjusted');
  assert.notEqual(theme.tokens.dark.accent.hex, theme.tokens.dark['text-primary'].hex);
});

// Chromatic seeds are untouched by the inversion rule. Values recorded from main before the rule existed.
test('#0091ce unchanged in both modes', async () => {
  const { light, dark } = strategyOf('#0091ce');
  assert.deepEqual([light, dark], ['exact', 'exact']);
  const out = await buildSeed('#0091ce');
  const pick = (m) => ['accent', 'text-on-accent', 'accent-muted', 'text-accent', 'text-on-muted', 'focus-ring']
    .map((k) => out[m].tokens[`color-${k}`]);
  assert.deepEqual(pick('light'), ['#0091ce', '#0a0a0a', '#def2ff', '#0074a6', '#00557b', '#0091ce']);
  assert.deepEqual(pick('dark'), ['#0091ce', '#0a0a0a', '#112430', '#4ebfff', '#9ad7ff', '#0091ce']);
});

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

// On-status foregrounds (2026-10-04): color-text-on-<status> / color-icon-on-<status> for the danger, success
// and warning solids only. Same rule as on-accent: white or #0a0a0a, whichever has the higher contrast on the
// solid, and it must reach 4.5:1. The solids themselves are not changed for it.
const STATUS = { danger: 'red', success: 'green', warning: 'yellow' };
const ON = ['#ffffff', '#0a0a0a'];
const wcag21 = (a, b) => new Color(a).contrast(new Color(b), 'WCAG21'); // colorjs.io cross-check of culori
const GRAY_TINTS = [0, 0.25, 0.5, 0.75, 1];
const FIXTURE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/fixtures/seed.violet.json'), 'utf8')).seed;

test('on-status: >= 4.5:1, higher of white / #0a0a0a, icon = text, for every sample seed x gray-tint, both modes', () => {
  const seeds = [...new Set([FIXTURE.accent.$value, ...SAMPLES])];
  let worst = { r: Infinity };
  for (const accent of seeds) for (const grayTint of GRAY_TINTS) {
    const theme = generateTheme({ accent, 'gray-tint': grayTint });
    assert.deepEqual(theme.checks.filter((c) => !c.pass), [], `${accent} gray-tint ${grayTint}`);
    for (const mode of MODES) {
      const t = theme.tokens[mode];
      for (const [s, hue] of Object.entries(STATUS)) {
        const where = `${accent} gray-tint ${grayTint} ${mode} ${s}`;
        const solid = t[s].hex, on = t[`text-on-${s}`].hex;
        assert.equal(solid, t[hue].hex, `${where}: color-${s} must stay the ${hue} solid`);
        assert.ok(ON.includes(on), `${where}: on-color ${on}`);
        assert.equal(t[`icon-on-${s}`], t[`text-on-${s}`], `${where}: icon-on must reference text-on`);
        assert.equal(theme.refs[mode][`icon-on-${s}`], `text-on-${s}`);
        const [rOn, rOther] = [on, ON.find((x) => x !== on)].map((x) => wcag21(x, solid));
        assert.ok(rOn >= rOther, `${where}: ${on} ${rOn.toFixed(2)} is not the higher contrast (other ${rOther.toFixed(2)})`);
        assert.ok(rOn >= 4.5, `${where}: colorjs WCAG21 ${rOn.toFixed(2)} < 4.5`);
        assert.ok(wcagContrast(on, solid) >= 4.5, `${where}: culori ${wcagContrast(on, solid).toFixed(2)} < 4.5`);
        if (rOn < worst.r) worst = { r: rOn, where, on, solid };
      }
    }
  }
  console.log(`# lowest on-status ratio: ${worst.r.toFixed(2)}:1 (${worst.on} on ${worst.solid}, ${worst.where})`);
});

test('on-status: violet fixture build, values pinned and status solids unchanged', async () => {
  const out = await buildSeed(FIXTURE.accent.$value, FIXTURE['gray-tint'].$value);
  // Solids recorded from main before the on-status tokens existed (must not move).
  const SOLIDS = { dark: { danger: '#e72c35', success: '#17a750', warning: '#edb417' },
                   light: { danger: '#e72c35', success: '#17a750', warning: '#bc8d00' } };
  for (const mode of MODES) {
    const t = out[mode].tokens;
    for (const s of Object.keys(STATUS)) {
      assert.equal(t[`color-${s}`], SOLIDS[mode][s], `${mode}: color-${s}`);
      assert.equal(t[`color-${s}`], t[`color-${STATUS[s]}`], `${mode}: color-${s} = color-${STATUS[s]}`);
      assert.equal(t[`color-text-on-${s}`], '#0a0a0a', `${mode}: color-text-on-${s}`);
      assert.equal(t[`color-icon-on-${s}`], '#0a0a0a', `${mode}: color-icon-on-${s}`);
      assert.ok(wcag21(t[`color-text-on-${s}`], t[`color-${s}`]) >= 4.5);
    }
  }
});
