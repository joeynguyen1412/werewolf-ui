// Theme generator tests: contrast for the 6 Designer sample accents, seed exactness under the
// round-2 on-accent rule, and the CVD / CIEDE2000 floor for the first 4 chart series.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  wcagContrast, oklch, differenceCiede2000, filterDeficiencyProt, filterDeficiencyDeuter, filterDeficiencyTrit, parse, formatHex,
} from 'culori';
import Color from 'colorjs.io';
import { build } from '../src/build.mjs';
import { readBuiltTokens } from '../src/read.mjs';
import { chartOrderFromAlias } from '../src/resolve.mjs';
import { generateTheme, HUES as HUE_SEEDS, make, wcag as wcagOf } from '../src/theme.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const SAMPLES = ['#7c5cff', '#f54e00', '#0ea5e9', '#22c55e', '#eab308', '#111111'];
const HUES = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
const MODES = ['dark', 'light'];
const apca = (fg, bg) => Math.abs(new Color(bg).contrast(new Color(fg), 'APCA'));

async function buildSeed(accent, grayTint = 0) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-theme-'));
  const seedPath = path.join(dir, 'seed.json');
  fs.writeFileSync(seedPath, JSON.stringify({ seed: {
    accent: { $value: accent }, 'gray-tint': { $value: grayTint },
    'radius-base': { $value: '8px' } } }));
  await build({ seedPath, out: path.join(dir, 'out') });
  return Object.fromEntries(MODES.map((m) => [m, readBuiltTokens(path.join(dir, 'out/json'), { theme: m })]));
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
        at(`color-text-on-${h}`, `color-${h}`, 4.5);
        at(`color-text-${h}`, 'color-background-surface', 4.5);
        at(`color-text-${h}`, 'color-background-surface', 60, 'apca');
      }
      // Edges that identify a control or a hue chip: 3:1 on every background (DECISIONS 2026-10-05).
      for (const b of ['color-border-control', ...HUES.map((h) => `color-border-${h}`)])
        for (const bg of ['page', 'surface', 'raised', 'sunken']) at(b, `color-background-${bg}`, 3);
      for (const s of ['danger', 'success', 'warning', 'info']) {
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
// text-primary instead of a lightness-nudged mid-grey. Chromatic seeds keep the old rule.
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

// Chromatic seeds are untouched by the inversion rule. Values recorded from main before the rule existed; the light
// focus-ring moved to #008dc8 because the neutral v2 light page (#f4f3f2) is darker than white.
test('#0091ce keeps its exact accent in both modes', async () => {
  const { light, dark } = strategyOf('#0091ce');
  assert.deepEqual([light, dark], ['exact', 'exact']);
  const out = await buildSeed('#0091ce');
  const pick = (m) => ['accent', 'text-on-accent', 'accent-muted', 'text-accent', 'text-on-muted', 'focus-ring']
    .map((k) => out[m].tokens[`color-${k}`]);
  assert.deepEqual(pick('light'), ['#0091ce', '#0a0a0a', '#c8e0f1', '#006794', '#003f5d', '#0091ce']);
  assert.deepEqual(pick('dark'), ['#0091ce', '#0a0a0a', '#112430', '#4ebfff', '#9ad7ff', '#0091ce']);
});

// Chart palette: CVD + CIEDE2000.
const VISION = { normal: (c) => c, protan: filterDeficiencyProt(1), deutan: filterDeficiencyDeuter(1), tritan: filterDeficiencyTrit(1) };
const de00 = differenceCiede2000();
const ALIAS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/alias.json'), 'utf8'));
const CHART = chartOrderFromAlias(ALIAS);
const FIRST4_FLOOR = 10; // required; achieved 10.52 on OKLCH and shipped hex with red last

test('alias.json color.chart matches the generator order (8 hues, no gray, red last, red/green apart)', () => {
  for (const accent of SAMPLES) assert.deepEqual(generateTheme({ accent }).chart.order, CHART, accent);
  assert.equal(CHART.length, 8);
  assert.ok(!CHART.includes('gray'));
  assert.equal(CHART.at(-1), 'red');
  assert.ok(Math.abs(CHART.indexOf('red') - CHART.indexOf('green')) > 1);
});

test('red stays last across sample accents and gray tints', () => {
  assert.equal(CHART.at(-1), 'red');
  for (const accent of SAMPLES) for (const grayTint of [0, 0.5, 1]) {
    const order = generateTheme({ accent, 'gray-tint': grayTint }).chart.order;
    assert.equal(order.at(-1), 'red', `${accent} tint ${grayTint}`);
    assert.ok(!order.slice(0, 3).includes('red'));
  }
});

test('chart series 1 is never red, for every sample accent', () => {
  assert.notEqual(CHART[0], 'red');
  for (const accent of SAMPLES) assert.notEqual(generateTheme({ accent }).chart.order[0], 'red', accent);
});

// WCAG 3:1 for graphics, every chart hue against the surfaces it is drawn on. Hue solids are tuned to 3:1 on the page
// only, so some miss on the tinted surfaces in light mode; series 1 (the single-series color) must pass everywhere.
const CHART_BGS = ['page', 'surface'];
const CHART_BELOW_3 = { light: [], dark: [] }; // Every chart series reaches 3:1 on page and surface in both modes.
test('chart colors vs surfaces: 3:1 for series 1, known list below 3:1, both modes', async () => {
  const out = await buildSeed(SAMPLES[0]);
  const report = [];
  for (const mode of MODES) {
    const t = out[mode].tokens;
    const below = [];
    for (const hue of CHART) {
      const ratios = CHART_BGS.map((b) => wcagContrast(t[`color-${hue}`], t[`color-background-${b}`]));
      report.push(`${mode} ${hue} ${ratios.map((r, i) => `${CHART_BGS[i]} ${r.toFixed(2)}`).join(' ')}`);
      if (Math.min(...ratios) < 3) below.push(hue);
    }
    assert.ok(!below.includes(CHART[0]), `${mode}: series 1 ${CHART[0]} under 3:1`);
    assert.deepEqual(below.sort(), [...CHART_BELOW_3[mode]].sort(), `${mode}: hues under 3:1 changed`);
  }
  console.log(report.map((l) => `# ${l}`).join('\n'));
});

test('chart series 1 reaches 3:1 on page and surface and is never yellow, for every sample accent', () => {
  for (const accent of SAMPLES) {
    const theme = generateTheme({ accent });
    const first = theme.chart.order[0];
    for (const mode of ['light', 'dark']) for (const b of CHART_BGS)
      assert.ok(wcagContrast(theme.tokens[mode][first].hex, theme.tokens[mode][`background-${b}`].hex) >= 3, `${accent} ${mode} ${first} on ${b}`);
    assert.notEqual(first, 'yellow', accent);
  }
});

test('alias.json color.chart.$description states the generator floor for series 5-8, red included', () => {
  const desc = ALIAS.color.chart.$description;
  const steps = generateTheme({ accent: SAMPLES[0] }).chart.orderingSteps.filter((s) => s.series >= 5);
  assert.deepEqual(steps.map((s) => s.series), [5, 6, 7, 8]);
  assert.equal(steps.at(-1).hue, 'red');
  assert.ok(desc.includes(`Series 5-8 drop to ${steps.map((s) => s.minWorstDE00ToPrevious.toFixed(2)).join(' / ')}`), desc);
});

test('chart series 5 and 6 keep a worst-case dE00 of at least 4.4 to the series before them', () => {
  for (const accent of SAMPLES) {
    const steps = generateTheme({ accent }).chart.orderingSteps.filter((s) => s.series === 5 || s.series === 6);
    for (const s of steps) assert.ok(s.minWorstDE00ToPrevious >= 4.4, `${accent} series ${s.series} ${s.hue} ${s.minWorstDE00ToPrevious}`);
  }
});

test(`first 4 chart series: min dE2000 >= ${FIRST4_FLOOR} under each CVD simulation, both modes`, async () => {
  let floor = Infinity;
  for (const accent of SAMPLES) {
    const out = await buildSeed(accent);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      const series = out[mode].chartPalette.slice(0, 4);
      assert.deepEqual(series, CHART.slice(0, 4).map((_, i) => `color-chart-${i + 1}`));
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

// On-status foregrounds (2026-10-04): color-text-on-<status> / color-icon-on-<status> for the status solids. Same
// rule as on-accent: white or #0a0a0a, whichever has the higher contrast on the solid, and it must reach 4.5:1.
// success and warning stay their hue solid. danger and info (2026-10-09) are their hue darkened, hue and chroma kept,
// to the lightest 0.0025 L step where white reaches 4.5:1, so their on-color is white.
const STATUS = { danger: 'red', success: 'green', warning: 'yellow', info: 'blue' };
const WHITE_ON = ['danger', 'info'];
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
        if (WHITE_ON.includes(s)) {
          assert.equal(on, '#ffffff', `${where}: on-color must be white`);
          // Hue and chroma kept, only darker, and only by the smallest step: one step lighter fails white 4.5:1.
          assert.equal(t[s].h, t[hue].h, `${where}: hue`);
          assert.ok(t[s].l <= t[hue].l, `${where}: may only get darker`);
          // The generator's own color and contrast functions (worst case of the oklch value and its hex fallback).
          if (t[s].l < t[hue].l) assert.ok(wcagOf(make(1, 0, 0), make(t[s].l + 0.0025, HUE_SEEDS[hue].c, t[s].h)) < 4.5, `${where}: one step lighter also passes, so it overshoots`);
        } else {
          assert.equal(solid, t[hue].hex, `${where}: color-${s} must stay the ${hue} solid`);
        }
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

test('on-status: violet fixture build, values pinned', async () => {
  const out = await buildSeed(FIXTURE.accent.$value, FIXTURE['gray-tint'].$value);
  // success and warning: recorded from main before the on-status tokens existed. Light warning moved from #bc8d00 to
  // #b28600 on 2026-12-04: it still darkens only to reach 3:1, now on the darker v2 light page. danger: #e72c35
  // until 2026-10-09 (white 4.36:1, #0a0a0a 4.53:1), now darkened for white. info: new, from blue #127eee.
  const SOLIDS = { dark: { danger: '#e42732', success: '#17a750', warning: '#edb417', info: '#0075e2' },
                   light: { danger: '#e42732', success: '#06a24b', warning: '#b58800', info: '#0075e2' } };
  const ONS = { danger: '#ffffff', success: '#0a0a0a', warning: '#0a0a0a', info: '#ffffff' };
  for (const mode of MODES) {
    const t = out[mode].tokens;
    for (const s of Object.keys(STATUS)) {
      assert.equal(t[`color-${s}`], SOLIDS[mode][s], `${mode}: color-${s}`);
      if (!WHITE_ON.includes(s)) assert.equal(t[`color-${s}`], t[`color-${STATUS[s]}`], `${mode}: color-${s} = color-${STATUS[s]}`);
      assert.equal(t[`color-text-on-${s}`], ONS[s], `${mode}: color-text-on-${s}`);
      assert.equal(t[`color-icon-on-${s}`], ONS[s], `${mode}: color-icon-on-${s}`);
      assert.ok(wcag21(t[`color-text-on-${s}`], t[`color-${s}`]) >= 4.5);
    }
  }
});

test('white on every danger and info fill state is >= 4.5:1: at rest, hover, pressed, and the glossy danger ends, every sample seed x gray-tint, both modes', async () => {
  let worst = { r: Infinity };
  for (const accent of [...new Set([FIXTURE.accent.$value, ...SAMPLES])]) for (const grayTint of [0, 0.5, 1]) {
    const out = await buildSeed(accent, grayTint);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      for (const s of WHITE_ON) {
        const fill = t[`color-${s}`];
        const states = [['rest', fill], ...['hover', 'pressed'].map((st) => [st, blend(t[`color-overlay-${st}-on-${s}`], fill)])];
        if (s === 'danger') {
          for (const layer of ['highlight', 'shade']) {
            const end = blend(t[`color-overlay-${layer}-on-danger`], fill);
            states.push([`gloss ${layer}`, end], ...['hover', 'pressed'].map((st) => [`gloss ${layer} + ${st}`, blend(t[`color-overlay-${st}-on-danger`], end)]));
          }
        }
        for (const [state, bg] of states) {
          const where = `${accent} gray-tint ${grayTint} ${mode} ${s} ${state}`;
          const r = wcag21('#ffffff', bg);
          assert.ok(r >= 4.5 && wcagContrast('#ffffff', bg) >= 4.5, `${where}: white on ${bg} = ${r.toFixed(2)} < 4.5`);
          if (r < worst.r) worst = { r, where };
        }
      }
    }
  }
  console.log(`# lowest white on a danger or info fill: ${worst.r.toFixed(2)}:1 (${worst.where})`);
});

// Hover, pressed, disabled and glass. Compositing is redone here from the built hex values (sRGB, like a browser),
// independent of the generator's own helper.
const blend = (over, under) => {
  const o = parse(over), u = parse(under), a = o.alpha ?? 1;
  return formatHex({ mode: 'rgb', r: o.r * a + u.r * (1 - a), g: o.g * a + u.g * (1 - a), b: o.b * a + u.b * (1 - a) });
};
const L = (hex) => oklch(parse(hex)).l;
const CONTENT_SOLIDS = { accent: 'color-text-on-accent', danger: 'color-text-on-danger', success: 'color-text-on-success', warning: 'color-text-on-warning', info: 'color-text-on-info' };
const SOLID_DELTA_L = { hover: 0.05, pressed: 0.1 };

test('solid hover/pressed overlays: visible change, on-color keeps 4.5:1, every sample seed x gray-tint, both modes', async () => {
  let weakest = { d: Infinity };
  for (const accent of SAMPLES) for (const grayTint of [0, 0.5, 1]) {
    const out = await buildSeed(accent, grayTint);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      for (const [s, on] of Object.entries(CONTENT_SOLIDS)) {
        const alphas = {};
        for (const [state, min] of Object.entries(SOLID_DELTA_L)) {
          const where = `${accent} gray-tint ${grayTint} ${mode} ${state} on ${s}`;
          const layer = t[`color-overlay-${state}-on-${s}`];
          assert.match(layer, /^#(ffffff|000000)[0-9a-f]{2}$/, `${where}: layer must be white or black with alpha, got ${layer}`);
          const shown = blend(layer, t[`color-${s}`]);
          const d = Math.abs(L(shown) - L(t[`color-${s}`]));
          assert.ok(d >= min - 0.002, `${where}: lightness change ${d.toFixed(3)} < ${min}`);
          assert.ok(wcagContrast(t[on], shown) >= 4.5, `${where}: ${on} on ${shown} = ${wcagContrast(t[on], shown).toFixed(2)} < 4.5`);
          alphas[state] = parseInt(layer.slice(7), 16);
          if (state === 'hover' && d < weakest.d) weakest = { d, where };
        }
        assert.ok(alphas.pressed > alphas.hover, `${accent} ${mode} ${s}: pressed must be stronger than hover`);
        assert.equal(t[`color-overlay-hover-on-${s}`].slice(0, 7), t[`color-overlay-pressed-on-${s}`].slice(0, 7), `${accent} ${mode} ${s}: hover and pressed go the same direction`);
      }
    }
  }
  console.log(`# weakest solid hover: lightness change ${weakest.d.toFixed(3)} (${weakest.where})`);
});

test('default seed #111111: accent hover darkens the near-white dark accent and lightens the near-black light accent', async () => {
  const out = await buildSeed('#111111');
  assert.match(out.dark.tokens['color-overlay-hover-on-accent'], /^#000000/);
  assert.match(out.light.tokens['color-overlay-hover-on-accent'], /^#ffffff/);
  // The generic overlays are what made the default solid button look dead: about 1.01:1 change in both modes.
  for (const mode of MODES) {
    const t = out[mode].tokens;
    const generic = blend(t['color-overlay-hover'], t['color-accent']);
    assert.ok(Math.abs(L(generic) - L(t['color-accent'])) < 0.02, `${mode}: generic hover on accent was expected to be near invisible`);
  }
});

// Glossy Button: the solid under a white highlight at the top and a black shade at the bottom.
const GLOSSY_SOLIDS = { accent: 'color-text-on-accent', danger: 'color-text-on-danger' };
const GLOSS_MAX_ALPHA = { usual: 0x33, boosted: 0x4d }; // 0.2, 0.3
const GLOSS_MIN_DELTA_L = 0.05;

test('gloss layers on accent and danger: white highlight, black shade, at most 0.2 alpha unless the sheen needs more, on-color keeps 4.5:1 at both ends and under hover and pressed, every sample seed x gray-tint, both modes', async () => {
  let weakest = { d: Infinity };
  for (const accent of SAMPLES) for (const grayTint of [0, 0.5, 1]) {
    const out = await buildSeed(accent, grayTint);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      for (const [s, on] of Object.entries(GLOSSY_SOLIDS)) {
        const where = `${accent} gray-tint ${grayTint} ${mode} ${s}`;
        const fill = t[`color-${s}`];
        const highlight = t[`color-overlay-highlight-on-${s}`];
        const shade = t[`color-overlay-shade-on-${s}`];
        assert.match(highlight, /^#ffffff[0-9a-f]{2}$/, `${where}: highlight must be white with alpha, got ${highlight}`);
        assert.match(shade, /^#000000[0-9a-f]{2}$/, `${where}: shade must be black with alpha, got ${shade}`);
        for (const layer of [highlight, shade]) {
          assert.ok(parseInt(layer.slice(7), 16) <= GLOSS_MAX_ALPHA.boosted, `${where}: ${layer} is stronger than 0.3 alpha`);
          const end = blend(layer, fill);
          const shown = [['at rest', end], ...['hover', 'pressed'].map((state) => [state, blend(t[`color-overlay-${state}-on-${s}`], end)])];
          for (const [state, bg] of shown) {
            const r = wcagContrast(t[on], bg);
            assert.ok(r >= 4.5, `${where}: ${on} on ${s} + ${layer} ${state} = ${r.toFixed(2)} < 4.5`);
          }
        }
        // The sheen has to read: the top of the button is visibly lighter than the bottom.
        const d = L(blend(highlight, fill)) - L(blend(shade, fill));
        assert.ok(d >= GLOSS_MIN_DELTA_L, `${where}: gloss lightness change ${d.toFixed(3)} < ${GLOSS_MIN_DELTA_L}`);
        // Past 0.2 only as far as the sheen needs: it then stops just above the minimum.
        const boosted = [highlight, shade].some((layer) => parseInt(layer.slice(7), 16) > GLOSS_MAX_ALPHA.usual);
        if (boosted) assert.ok(d < GLOSS_MIN_DELTA_L + 0.02, `${where}: boosted past 0.2 although the sheen already reads (${d.toFixed(3)})`);
        if (d < weakest.d) weakest = { d, where };
      }
    }
  }
  console.log(`# weakest gloss: lightness change ${weakest.d.toFixed(3)} (${weakest.where})`);
});

test('default seed #111111: the accent gloss runs at full strength in both modes', async () => {
  const out = await buildSeed('#111111');
  for (const mode of MODES) {
    const t = out[mode].tokens;
    assert.equal(t['color-overlay-highlight-on-accent'], '#ffffff33', `${mode}: highlight`);
    assert.equal(t['color-overlay-shade-on-accent'], '#00000033', `${mode}: shade`);
  }
});

test('orange seed #fb6e00, dark: dark text costs the accent its shade, so the highlight grows past 0.2 until the sheen reads', async () => {
  const t = (await buildSeed('#fb6e00')).dark.tokens;
  assert.equal(t['color-text-on-accent'], '#0a0a0a');
  assert.equal(t['color-overlay-shade-on-accent'], '#00000000');
  const alpha = parseInt(t['color-overlay-highlight-on-accent'].slice(7), 16);
  assert.ok(alpha > GLOSS_MAX_ALPHA.usual && alpha <= GLOSS_MAX_ALPHA.boosted, `highlight alpha ${alpha}`);
  const d = L(blend(t['color-overlay-highlight-on-accent'], t['color-accent'])) - L(t['color-accent']);
  assert.ok(d >= GLOSS_MIN_DELTA_L, `lightness change ${d.toFixed(3)}`);
});

// Glass (spec 2026-10-09): each material fill keeps primary and secondary text at 4.5:1 over a pure black and a pure
// white backdrop, blur not counted, and its alpha is the exact minimum rounded up to 0.05.
const MATERIAL_FILLS = { thin: 'color-background-surface', thick: 'color-background-raised', refract: 'color-background-raised' };
const MATERIAL_TEXTS = ['color-text-primary', 'color-text-secondary'];
// Lowest alpha (0.0001 steps) of `tint` at which every text keeps 4.5:1 over black and white, unrounded compositing.
const exactMinAlpha = (tint, texts) => {
  const c = parse(tint);
  const over = (a, v) => formatHex({ mode: 'rgb', r: c.r * a + v * (1 - a), g: c.g * a + v * (1 - a), b: c.b * a + v * (1 - a) });
  for (let a = 0; a <= 1; a = Math.round((a + 0.0001) * 1e4) / 1e4) {
    if (texts.every((fg) => [0, 1].every((v) => wcagContrast(fg, over(a, v)) >= 4.5))) return a;
  }
  return 1;
};
// The 0.05 step a fill must sit on: the exact minimum rounded up. The generator checks each step at the 8-bit alpha
// below it (0.85 -> 216/255), so a minimum within one 8-bit step of a 0.05 mark may take the next step.
const stepsFor = (a) => {
  const up = Math.min(1, Math.ceil(a * 20 - 1e-9) / 20);
  return Math.floor(up * 255) / 255 - a < 1.5 / 255 ? [up, Math.min(1, Math.round((up + 0.05) * 100) / 100)] : [up];
};

test('material: primary and secondary text 4.5:1 over a black and a white backdrop, every sample seed x gray-tint, both modes', async () => {
  for (const accent of SAMPLES) for (const grayTint of [0, 0.5, 1]) {
    const out = await buildSeed(accent, grayTint);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      for (const [level, base] of Object.entries(MATERIAL_FILLS)) {
        const fill = t[`color-background-material-${level}`];
        assert.match(fill, /^#[0-9a-f]{8}$/, `${accent} ${mode}: material-${level} must be translucent, got ${fill}`);
        assert.equal(fill.slice(0, 7), t[base], `${accent} ${mode}: material-${level} is ${base} with alpha`);
        for (const backdrop of ['#000000', '#ffffff']) {
          const shown = blend(fill, backdrop);
          for (const fg of MATERIAL_TEXTS) {
            const r = wcagContrast(t[fg], shown);
            assert.ok(r >= 4.5, `${accent} ${mode}: ${fg} on material-${level} over ${backdrop} = ${r.toFixed(2)} < 4.5`);
          }
        }
        // The alpha is the exact minimum rounded up to the next 0.05, nothing more.
        const alpha = parseInt(fill.slice(7), 16) / 255;
        const a = exactMinAlpha(t[base], MATERIAL_TEXTS.map((k) => t[k]));
        const step = Math.round(alpha * 20) / 20;
        assert.ok(stepsFor(a).includes(step), `${accent} ${mode}: material-${level} alpha ${alpha.toFixed(3)}, exact minimum ${a}`);
      }
      assert.equal(t['color-background-material-refract'], t['color-background-material-thick'], `${mode}: refract = thick`);
    }
  }
});

test('material: default seed values (v2 Obsidian & Matte Ceramic Stone)', async () => {
  const out = await buildSeed('#111111', 0);
  const want = {
    light: { thin: '#ffffffd9', thick: '#ffffffd9', clear: '#ffffff33', chrome: '#fcfcfc80', edge: '#0000000f', highlight: '#ffffff80' },
    dark: { thin: '#141416e6', thick: '#1f1f22f2', clear: '#1f1f2280', chrome: '#6e6e6e59', edge: '#00000033', highlight: '#ffffff45' },
  };
  for (const mode of MODES) {
    const t = out[mode].tokens;
    assert.equal(t['color-background-material-thin'], want[mode].thin, `${mode} thin`);
    assert.equal(t['color-background-material-thick'], want[mode].thick, `${mode} thick`);
    assert.equal(t['color-background-material-clear'], want[mode].clear, `${mode} clear`);
    assert.equal(t['color-background-material-chrome'], want[mode].chrome, `${mode} chrome`);
    assert.equal(t['color-border-material-edge'], want[mode].edge, `${mode} edge`);
    assert.equal(t['color-overlay-highlight-on-material'], want[mode].highlight, `${mode} highlight`);
    assert.equal(t['blur-material-thin'], '8px');
    assert.equal(t['blur-material-thick'], '16px');
    assert.equal(t['blur-material-refract'], '3px');
    assert.equal(t['blur-material-clear'], '1px');
    assert.equal(t['blur-material-chrome'], '3px');
    assert.deepEqual(['thin', 'thick', 'refract', 'clear', 'chrome'].map((l) => Number(t[`saturate-material-${l}`])), [1.6, 1.8, 1.8, 2, 1.8]);
    for (const n of Object.keys(t)) {
      assert.ok(!n.startsWith('opacity-material'), `${mode}: ${n} must not ship (alpha is baked into the material colors)`);
      assert.ok(!/glass/.test(n), `${mode}: old glass token ${n} still ships`);
      if (n.startsWith('blur-material')) assert.ok(parseFloat(t[n]) <= 20, `${n} above the 20px cap`);
    }
  }
});

test('disabled: its own fill, apart from page, surface and raised; icon-disabled = text-disabled', async () => {
  const out = await buildSeed('#7c5cff', 0.25);
  for (const mode of MODES) {
    const t = out[mode].tokens;
    const fill = t['color-background-disabled'];
    for (const layer of ['page', 'surface', 'raised']) {
      assert.ok(Math.abs(L(fill) - L(t[`color-background-${layer}`])) >= 0.02, `${mode}: disabled fill too close to ${layer}`);
    }
    assert.equal(t['color-icon-disabled'], t['color-text-disabled']);
    assert.notEqual(fill, t['color-text-disabled']);
  }
});

test('soft pairs stay >= 4.5:1 under the hover and pressed overlays (soft buttons, clickable tags), every sample seed x gray-tint', async () => {
  let worst = { r: Infinity };
  for (const accent of SAMPLES) for (const grayTint of [0, 0.5, 1]) {
    const out = await buildSeed(accent, grayTint);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      for (const hue of [...HUES, 'danger', 'success', 'warning', 'info']) {
        for (const state of ['hover', 'pressed']) {
          const shown = blend(t[`color-overlay-${state}`], t[`color-background-${hue}`]);
          const r = wcagContrast(t[`color-text-${hue}`], shown);
          assert.ok(r >= 4.5, `${accent} gray-tint ${grayTint} ${mode}: text-${hue} on background-${hue} + ${state} = ${r.toFixed(2)} < 4.5`);
          if (r < worst.r) worst = { r, where: `${accent} gray-tint ${grayTint} ${mode} ${hue} ${state}` };
        }
      }
    }
  }
  console.log(`# lowest soft pair under an overlay: ${worst.r.toFixed(2)}:1 (${worst.where})`);
});

test('pink seed is inside sRGB, so its solid ships unclipped', () => {
  const { l, c, h } = HUE_SEEDS.pink;
  assert.ok(new Color('oklch', [l, c, h]).inGamut('srgb'));
});

// material-clear (2026-10-26): primary text keeps 4.5:1 over every page background, every hue (solid and soft) and
// every 50/50 mix of two of them, for every sample seed and gray-tint. It never claims black or white backdrops.
test('material-clear: primary text 4.5:1 over the Werewolf backdrops and their mixes, every sample seed x gray-tint, both modes', async () => {
  const hues = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
  for (const accent of SAMPLES) for (const grayTint of [0, 0.5, 1]) {
    const out = await buildSeed(accent, grayTint);
    for (const mode of MODES) {
      const t = out[mode].tokens;
      const fill = t['color-background-material-clear'];
      assert.match(fill, /^#[0-9a-f]{8}$/, `${accent} ${mode}: material-clear must be translucent, got ${fill}`);
      assert.equal(fill.slice(0, 7), t['color-background-raised'], `${accent} ${mode}: material-clear is background-raised with alpha`);
      assert.ok(parseInt(fill.slice(7), 16) < parseInt(t['color-background-material-thick'].slice(7), 16), `${accent} ${mode}: clear is more see-through than thick`);
      const base = [...['page', 'surface', 'raised', 'sunken'].map((k) => t[`color-background-${k}`]), ...hues.flatMap((h) => [t[`color-${h}`], t[`color-background-${h}`]])];
      const backdrops = [...base, ...base.flatMap((a, i) => base.slice(i + 1).map((b) => blend(`${a}80`, b)))];
      for (const backdrop of backdrops) {
        const r = wcagContrast(t['color-text-primary'], blend(fill, backdrop));
        assert.ok(r >= 4.5, `${accent} ${grayTint} ${mode}: text-primary on material-clear over ${backdrop} = ${r.toFixed(2)} < 4.5`);
      }
    }
  }
});
