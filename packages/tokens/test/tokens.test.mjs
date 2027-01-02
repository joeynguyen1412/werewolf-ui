import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { wcagContrast, parse, formatHex } from 'culori';
import { build, readSeed as readSeedFile } from '../src/build.mjs';
import { readBuiltTokens } from '../src/read.mjs';
import { derivedTokens } from '../src/derive.mjs';
import { chartOrderFromAlias } from '../src/resolve.mjs';
import { formatSeedDocument } from '../src/seed.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const alias = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/alias.json'), 'utf8'));
const HUES = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
const CHART = chartOrderFromAlias(alias);
const STATUS = ['danger', 'success', 'warning', 'info'];
// Status solids that take white text and icons (DECISIONS 2026-10-09).
const WHITE_ON = ['danger', 'info'];
// Hard cases on purpose: yellow and near-black accents.
const SEEDS = { violet: '#7c5cff', blue: '#2563eb', green: '#16a34a', orange: '#f97316', yellow: '#facc15', nearblack: '#111111' };

// A layer with alpha over an opaque fill, composited in sRGB like a browser.
function blend(over, under) {
  const o = parse(over), u = parse(under), a = o.alpha ?? 1;
  return formatHex({ mode: 'rgb', r: o.r * a + u.r * (1 - a), g: o.g * a + u.g * (1 - a), b: o.b * a + u.b * (1 - a) });
}

function walk(obj, fn, p = []) {
  if (obj && typeof obj === 'object' && '$value' in obj) return fn(obj, p);
  for (const [k, v] of Object.entries(obj ?? {})) if (!k.startsWith('$') || k === '$root') walk(v, fn, [...p, k]);
}

test('alias.json uses $root for root tokens and has no legacy DEFAULT keys', () => {
  assert.ok('$value' in alias.color.border.$root);
  assert.ok('$value' in alias.color.accent.$root);
  assert.equal(alias.color.border.DEFAULT, undefined);
  assert.equal(alias.color.accent.DEFAULT, undefined);
});

test('alias.json holds references only, no raw values', () => {
  walk(alias, (t, p) => assert.match(String(t.$value), /^\{[^}]+\}$/, `${p.join('.')} is not a reference`));
});

// A tool that reads the two files together takes the type from either end of a reference, so both ends must agree.
test('every alias.json token declares the same $type as the _derived token it references', () => {
  for (const mode of ['light', 'dark']) {
    const derived = derivedTokens({ accent: '#111111', 'gray-tint': 0, 'radius-base': 'default' }, mode);
    walk(alias, (t, p) => {
      // A few alias tokens reference another alias token instead of _derived.
      const keys = t.$value.slice(1, -1).split('.');
      const target = keys.reduce((node, key) => node?.[key], keys[0] === '_derived' ? derived : alias);
      assert.equal(t.$type, target?.$type, `${mode} ${p.join('.')} -> ${t.$value}`);
    });
  }
});

test('on-status tokens mirror on-accent: text and icon reference the same _derived value', () => {
  assert.equal(alias.color.text['on-accent'].$value, alias.color.icon['on-accent'].$value);
  for (const s of STATUS) {
    assert.equal(alias.color.text[`on-${s}`].$value, `{_derived.status.${s}.on-solid}`);
    assert.equal(alias.color.icon[`on-${s}`].$value, alias.color.text[`on-${s}`].$value);
  }
});

test('chart background, strong and on-chart tokens follow the hue order in alias.color.chart', () => {
  CHART.forEach((hue, i) => {
    const n = String(i + 1);
    assert.equal(alias.color.chart[n].$value, `{color.${hue}}`);
    assert.equal(alias.color.background.chart[n].$value, `{color.background.${hue}}`);
    assert.equal(alias.color.background['chart-strong'][n].$value, `{_derived.hue.${hue}.strong}`);
    assert.equal(alias.color.text['on-chart'][n].$value, `{_derived.hue.${hue}.on-solid}`);
  });
});

for (const [name, accent] of Object.entries(SEEDS)) {
  test(`build + contrast for accent ${name} (${accent})`, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-'));
    const seedPath = path.join(dir, 'seed.json');
    fs.writeFileSync(seedPath, JSON.stringify(formatSeedDocument({
      accent, 'gray-tint': 0.25, 'radius-base': '8px',
    })));
    await build({ seedPath, out: path.join(dir, 'out') });

    for (const mode of ['dark', 'light']) {
      const { tokens: t, chartPalette } = readBuiltTokens(path.join(dir, 'out/json'), { theme: mode });
      const cr = (fg, bg) => wcagContrast(t[fg], t[bg]);
      const core = ['page', 'surface', 'raised', 'sunken', 'inverse', 'seat-top', 'seat-bottom', 'picked-top', 'picked-bottom', 'well', 'track', 'knob'].map((k) => `color-background-${k}`)
        .concat(['primary', 'secondary', 'tertiary', 'disabled', 'inverse'].map((k) => `color-text-${k}`))
        .concat(['color-icon-primary', 'color-icon-secondary', 'color-border', 'color-border-strong', 'color-border-control', 'color-focus-ring'])
        .concat(['hover', 'pressed', 'scrim'].map((k) => `color-overlay-${k}`))
        .concat(['color-accent', 'color-accent-hot', 'color-accent-deep', 'color-accent-muted', 'color-text-accent', 'color-icon-accent', 'color-text-on-accent', 'color-icon-on-accent', 'color-text-on-muted']);
      assert.equal(core.length, 35);
      const hue = HUES.flatMap((h) => [`color-${h}`, `color-background-${h}`, `color-border-${h}`, `color-text-${h}`, `color-text-on-${h}`]);
      assert.equal(hue.length, 45);
      const status = STATUS.flatMap((s) => [`color-${s}`, `color-background-${s}`, `color-border-${s}`, `color-text-${s}`]);
      const onStatus = STATUS.flatMap((s) => [`color-text-on-${s}`, `color-icon-on-${s}`]);
      const states = ['color-background-disabled', 'color-icon-disabled',
        ...['accent', ...STATUS].flatMap((s) => [`color-overlay-hover-on-${s}`, `color-overlay-pressed-on-${s}`])];
      assert.equal(states.length, 12);
      // Glass (2026-10-09, v2 chrome added 2026-12-04): material fills, the edge highlight and the top highlight.
      const material = [...['thin', 'thick', 'refract', 'clear', 'chrome'].map((l) => `color-background-material-${l}`),
        'color-border-material-edge', 'color-overlay-highlight-on-material'];
      const gloss = ['accent', 'danger', 'raised'].flatMap((s) => [`color-overlay-highlight-on-${s}`, `color-overlay-shade-on-${s}`]);
      const chart = CHART.map((_, i) => `color-chart-${i + 1}`);
      const all = [...core, ...hue, ...status, ...onStatus, ...states, ...gloss, ...material, "color-border-chart-marker", "color-overlay-scrim-sheet", ...chart, ...CHART.map((_, i) => `color-background-chart-${i + 1}`), ...CHART.map((_, i) => `color-background-chart-strong-${i + 1}`), ...[1, 2, 3, 4].map((i) => `color-chart-band-${i}`), ...CHART.map((_, i) => `color-text-on-chart-${i + 1}`)];
      for (const k of all) assert.ok(t[k], `${mode}: missing ${k}`);
      const colorNames = Object.keys(t).filter((k) => k.startsWith('color-'));
      assert.equal(colorNames.length, 167, `${mode}: color token count`);
      assert.equal(t["color-border-chart-marker"], "#ffffff");
      assert.deepEqual(new Set(colorNames), new Set(all), `${mode}: unexpected color tokens`);
      assert.ok(!Object.keys(t).some((k) => k.startsWith('_derived')), 'internal tokens leaked');

      const at = (fg, bg, min) => assert.ok(cr(fg, bg) >= min, `${mode}: ${fg} on ${bg} = ${cr(fg, bg).toFixed(2)} < ${min}`);
      at('color-text-primary', 'color-background-page', 7);
      at('color-text-secondary', 'color-background-surface', 4.5);
      at('color-text-accent', 'color-background-surface', 4.5);
      // Floating layers (Dialog, Sheet, Popover, menus, Toast) sit on raised, the lightest dark background: text keeps
      // its surface targets there too (DESIGN.md 7.1, elevation through surface lightness).
      at('color-text-primary', 'color-background-raised', 7);
      at('color-text-secondary', 'color-background-raised', 4.5);
      at('color-text-tertiary', 'color-background-raised', 3);
      at('color-text-accent', 'color-background-raised', 4.5);
      if (mode === 'dark') {
        // Elevation through lightness: each layer above the page is lighter than the one below it.
        const L = (k) => parse(t[`color-background-${k}`]).r;
        assert.ok(L('page') < L('surface') && L('surface') < L('raised'), `${mode}: page < surface < raised`);
      }
      // Keys (surface-seat) and picked rows (surface-picked) carry text at both stops.
      for (const stop of ['seat-top', 'seat-bottom', 'picked-top', 'picked-bottom']) {
        at('color-text-primary', `color-background-${stop}`, 7);
        at('color-text-secondary', `color-background-${stop}`, 4.5);
      }
      const fill = (k) => parse(t[`color-background-${k}`]).r;
      if (mode === 'light') {
        // A key has to look lifted: lighter than the page, the rail and a disabled control, at both stops.
        for (const under of ['page', 'sunken', 'disabled']) assert.ok(fill('seat-bottom') > fill(under), `light: seat is lighter than ${under}`);
        // Native tells a seat from a plain fill by its color, so the top stop can't equal the white surface.
        assert.notEqual(t['color-background-seat-top'], t['color-background-surface']);
        // A picked row lies flat in a white panel, so it is darker than the panel, with one stop and no visible shadow.
        assert.ok(fill('picked-top') < fill('surface'), 'light: picked is darker than surface');
        assert.equal(t['color-background-picked-top'], t['color-background-picked-bottom']);
        assert.match(t['shadow-seat'], /^0px 0px 0px 1px /, 'light: a hairline keeps the key visible on a white card');
      } else {
        for (const stop of ['top', 'bottom']) assert.equal(t[`color-background-picked-${stop}`], t[`color-background-seat-${stop}`], `dark: picked-${stop} = seat-${stop}`);
        assert.equal(t['shadow-picked'], t['shadow-seat']);
      }
      at('color-text-on-accent', 'color-accent', 4.5);
      at('color-text-on-muted', 'color-accent-muted', 4.5);
      // The active Sidebar item: accent icon on the muted fill (no icon-on-muted token exists).
      at('color-icon-accent', 'color-accent-muted', 4.5);
      for (const h of HUES) at(`color-text-${h}`, `color-background-${h}`, 4.5);
      // White text and icons on the danger and info solids, at rest and under their own hover and pressed layers.
      for (const s of WHITE_ON) {
        assert.equal(t[`color-text-on-${s}`], '#ffffff', `${mode}: text-on-${s}`);
        assert.equal(t[`color-icon-on-${s}`], '#ffffff', `${mode}: icon-on-${s}`);
        for (const state of [null, 'hover', 'pressed']) {
          const fill = state ? blend(t[`color-overlay-${state}-on-${s}`], t[`color-${s}`]) : t[`color-${s}`];
          const r = wcagContrast('#ffffff', fill);
          assert.ok(r >= 4.5, `${mode}: white on color-${s}${state ? ` + ${state}` : ''} = ${r.toFixed(2)} < 4.5`);
        }
      }
      // The soft fill, text and border of a status stay aliases of its hue.
      for (const [s, h] of [['danger', 'red'], ['success', 'green'], ['warning', 'yellow'], ['info', 'blue']]) {
        for (const role of ['background', 'border', 'text']) assert.equal(t[`color-${role}-${s}`], t[`color-${role}-${h}`], `${mode}: ${role}-${s} = ${role}-${h}`);
      }
      for (const s of STATUS) {
        at(`color-text-on-${s}`, `color-${s}`, 4.5);
        at(`color-icon-on-${s}`, `color-${s}`, 4.5);
        assert.equal(t[`color-icon-on-${s}`], t[`color-text-on-${s}`], `${mode}: icon-on-${s} must equal text-on-${s}`);
      }
      // Every hue solid gets a text-on (white or #0a0a0a, the higher one) at 4.5:1; no icon-on for hues.
      for (const h of HUES) {
        at(`color-text-on-${h}`, `color-${h}`, 4.5);
        assert.ok(['#ffffff', '#0a0a0a'].includes(t[`color-text-on-${h}`]), `${mode}: text-on-${h} ${t[`color-text-on-${h}`]}`);
        const other = t[`color-text-on-${h}`] === '#ffffff' ? '#0a0a0a' : '#ffffff';
        assert.ok(cr(`color-text-on-${h}`, `color-${h}`) >= wcagContrast(other, t[`color-${h}`]), `${mode}: text-on-${h} is the higher of the two`);
        assert.ok(!t[`color-icon-on-${h}`], `${mode}: no icon-on for color-${h}`);
      }
      if (name === 'violet') assert.equal(t['color-accent'].toLowerCase(), accent, 'accent must keep the chosen color when contrast allows');

      assert.equal(chartPalette.length, 8);
      assert.deepEqual(chartPalette, chart.map((_, i) => `color-chart-${i + 1}`));
      for (const [i, hue] of CHART.entries()) {
        assert.equal(t[`color-chart-${i + 1}`], t[`color-${hue}`], `${mode}: chart ${i + 1} aliases ${hue}`);
        assert.equal(t[`color-background-chart-${i + 1}`], t[`color-background-${hue}`]);
      }
      assert.ok(!CHART.includes('gray'));
      assert.ok(Math.abs(CHART.indexOf('red') - CHART.indexOf('green')) > 1, 'red and green must not be adjacent');
      for (const bg of ['color-background-page', 'color-background-surface']) {
        assert.ok(wcagContrast(t['color-chart-1'], t[bg]) >= 3, `${mode}: chart series 1 under 3:1 on ${bg}`);
      }
    }
  });
}

import { radiusScale, cornerSmoothing, ITEM_INSET, INNER_MAX, RADIUS_PRESET_NAMES, TOUCH, deriveScales, deriveTouchOverrides } from '../src/derive.mjs';
test('radius-base presets and px values', () => {
  assert.equal(radiusScale('pill').element, '24px');
  assert.equal(radiusScale('6px').container, '10px');
  // radius-item: concentric with radius-container across the 6px inset, clamped to inner
  assert.deepEqual(['sharp', 'default', 'round', 'pill', '6px', '0px'].map((v) => radiusScale(v).item), ['2px', '14px', '18px', '18px', '4px', '0px']);
  assert.throws(() => radiusScale('rounded'), /sharp, default, round, pill/);
});

test('four radius levels from square to round, default at level 2', () => {
  assert.deepEqual(RADIUS_PRESET_NAMES, ['sharp', 'default', 'round', 'pill']);
  assert.ok(Object.isFrozen(RADIUS_PRESET_NAMES));
  const table = Object.fromEntries(RADIUS_PRESET_NAMES.map((name) => [name, radiusScale(name)]));
  assert.deepEqual(table, {
    sharp: { inner: '2px', item: '2px', element: '4px', container: '6px', page: '8px', shell: '12px' },
    default: { inner: '6px', item: '14px', element: '14px', container: '20px', page: '28px', shell: '36px' },
    round: { inner: '6px', item: '18px', element: '24px', container: '24px', page: '32px', shell: '44px' },
    pill: { inner: '6px', item: '18px', element: '24px', container: '24px', page: '32px', shell: '44px' },
  });
  const steps = (step) => RADIUS_PRESET_NAMES.map((name) => parseFloat(table[name][step]));
  for (const step of ['inner', 'item', 'element', 'container', 'page', 'shell']) {
    const values = steps(step);
    for (let i = 1; i < values.length; i++) assert.ok(values[i] >= values[i - 1], `${step} shrinks at ${RADIUS_PRESET_NAMES[i]}`);
  }
  // round and pill share their radii and differ only in corner smoothing, so growth is strict up to round.
  for (const step of ['element', 'container', 'page', 'shell']) {
    const values = steps(step).slice(0, 3);
    for (let i = 1; i < values.length; i++) assert.ok(values[i] > values[i - 1], `${step} does not grow at ${RADIUS_PRESET_NAMES[i]}`);
  }
  assert.deepEqual(radiusScale('round'), radiusScale('pill'));
});

test('corner smoothing follows radius-base: 0.6 for default, round and px values, 0 for sharp and pill', () => {
  assert.deepEqual(['sharp', 'default', 'round', 'pill', '6px', '24px'].map((v) => cornerSmoothing(v)), [0, 0.6, 0.6, 0, 0.6, 0.6]);
  assert.equal(deriveScales({ 'radius-base': 'pill' }).corner.smoothing, 0);
  assert.equal(deriveScales({ 'radius-base': 'sharp' }).corner.smoothing, 0);
  assert.equal(deriveScales({ 'radius-base': 'round' }).corner.smoothing, 0.6);
});

test('the pill element radius is half the tallest element: every element is fully round, taller boxes stay finite', () => {
  const tallest = Math.max(parseFloat(deriveScales({ 'radius-base': 'pill' }).size['element-xl']), TOUCH['element-xl']);
  const element = parseFloat(radiusScale('pill').element);
  assert.ok(element * 2 >= tallest, `pill radius-element ${element}px must round a ${tallest}px element fully`);
  assert.ok(element <= tallest / 2 + 4, `pill radius-element ${element}px must stay near half of ${tallest}px, not 9999px`);
});

test('radius-inner never passes 6px, so a 16px checkbox never reads as a circle', () => {
  assert.equal(INNER_MAX, 6);
  for (const value of [...RADIUS_PRESET_NAMES, '10px', '11px', '12px', '20px', '9999px']) {
    assert.ok(parseFloat(radiusScale(value).inner) <= INNER_MAX, value);
  }
  assert.equal(radiusScale('9px').inner, '5px');
  assert.equal(radiusScale('10px').inner, '6px');
  assert.equal(radiusScale('12px').inner, '6px');
});

test('radius-item inset is 6px for v2 concentric rows, unchanged on touch', () => {
  assert.equal(ITEM_INSET, 6);
  const touch = deriveTouchOverrides();
  assert.ok(!('spacing-xs' in touch) && !('border-width' in touch), 'touch must not change the item inset');
});

// The description ships as a comment in the built token files, so a stale number there reaches users.
test('the radius-item description states the inset the code subtracts', () => {
  assert.ok(alias.radius.item.$description.includes(`radius-container minus ${ITEM_INSET}px`), alias.radius.item.$description);
});

import { SHADOW_DROP, SHADOW_EDGE, deriveShadows } from '../src/derive.mjs';
import { resolveTheme } from '../src/resolve.mjs';
test('shadows use approved light contact and spread layers, while dark keeps its drop and edge', () => {
  const seed = readSeedFile(path.join(ROOT, 'tokens/seed.json'));
  const { dark, light } = resolveTheme(seed, alias);
  const levels = ['low', 'med', 'high'];
  // Light contact and spread layers (DECISIONS 2026-10-15).
  assert.deepEqual(levels.map((l) => light[`shadow-${l}`]),
    ['0px 1px 2px 0px #0000000f, 0px 1px 3px 0px #0000001a', '0px 2px 4px 0px #0000000f, 0px 8px 16px 0px #0000001a', '0px 4px 8px 0px #00000014, 0px 24px 48px 0px #00000029']);
  const alpha = (c) => parse(c).alpha ?? 1;
  for (const l of levels) {
    assert.notEqual(dark[`shadow-${l}`], light[`shadow-${l}`], `shadow-${l} must differ per mode`);
    const [drop, ...edge] = deriveShadows('dark')[l];
    // Dark values remain exactly as approved on 2026-10-14.
    assert.ok(alpha(drop.color) >= 0.4, `dark shadow-${l} alpha ${alpha(drop.color)}`);
    assert.equal(drop.blur, { low: '3px', med: '16px', high: '40px' }[l], `dark shadow-${l} blur`);
    assert.equal(drop.offsetY, { low: '1px', med: '4px', high: '16px' }[l], `dark shadow-${l} offset`);
    assert.equal(drop.color, { low: '#00000066', med: '#00000080', high: '#00000099' }[l], `dark shadow-${l} color`);
    assert.deepEqual(edge, SHADOW_EDGE.dark, `dark shadow-${l} carries the edge`);
    assert.ok(dark[`shadow-${l}`].endsWith(', inset 0px 1px 0px 0px #ffffff1a'), dark[`shadow-${l}`]);
    assert.ok(!light[`shadow-${l}`].includes('inset'), `light shadow-${l} has no edge`);
  }
  // Each step up is at least as dark and as wide as the one below.
  for (const mode of ['dark', 'light']) {
    const d = Object.fromEntries(Object.entries(SHADOW_DROP[mode]).map(([level, layers]) => [level, Array.isArray(layers) ? layers.at(-1) : layers]));
    assert.ok(alpha(d.low.color) <= alpha(d.med.color) && alpha(d.med.color) <= alpha(d.high.color), `${mode}: alpha order`);
    assert.ok(parseFloat(d.low.blur) < parseFloat(d.med.blur) && parseFloat(d.med.blur) < parseFloat(d.high.blur), `${mode}: blur order`);
  }
});

test('the dark edge is a faint light line inside the top edge: inset only, so it never draws a second outline next to a border', () => {
  assert.equal(SHADOW_EDGE.light.length, 0);
  for (const e of SHADOW_EDGE.dark) {
    assert.equal(e.inset, true, 'edge must be inset (an outer ring would sit next to the border)');
    const c = parse(e.color);
    assert.ok(c.r === 1 && c.g === 1 && c.b === 1, 'edge is white at low alpha');
    // Visible on raised but not a glow: 6% to 16% white.
    assert.ok(c.alpha >= 0.06 && c.alpha <= 0.16, `edge alpha ${c.alpha}`);
    assert.equal(e.offsetY, '1px');
    assert.equal(e.blur, '0px');
  }
});
