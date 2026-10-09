import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { wcagContrast, parse, formatHex } from 'culori';
import { build } from '../src/build.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const alias = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/alias.json'), 'utf8'));
const HUES = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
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
  for (const [k, v] of Object.entries(obj ?? {})) if (!k.startsWith('$')) walk(v, fn, [...p, k]);
}

test('alias.json holds references only, no raw values', () => {
  walk(alias, (t, p) => assert.match(String(t.$value), /^\{[^}]+\}$/, `${p.join('.')} is not a reference`));
});

test('on-status tokens mirror on-accent: text and icon reference the same _derived value', () => {
  assert.equal(alias.color.text['on-accent'].$value, alias.color.icon['on-accent'].$value);
  for (const s of STATUS) {
    assert.equal(alias.color.text[`on-${s}`].$value, `{_derived.status.${s}.on-solid}`);
    assert.equal(alias.color.icon[`on-${s}`].$value, alias.color.text[`on-${s}`].$value);
  }
});

for (const [name, accent] of Object.entries(SEEDS)) {
  test(`build + contrast for accent ${name} (${accent})`, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-'));
    const seedPath = path.join(dir, 'seed.json');
    fs.writeFileSync(seedPath, JSON.stringify({ seed: {
      accent: { $value: accent }, 'gray-tint': { $value: 0.25 },
      'radius-base': { $value: '8px' }, density: { $value: 'default' } } }));
    await build({ seedPath, out: path.join(dir, 'out') });

    for (const mode of ['dark', 'light']) {
      const { tokens: t, chartPalette } = JSON.parse(fs.readFileSync(path.join(dir, 'out/json', `${mode}.json`), 'utf8'));
      const cr = (fg, bg) => wcagContrast(t[fg], t[bg]);
      const core = ['page', 'surface', 'raised', 'sunken', 'inverse'].map((k) => `color-background-${k}`)
        .concat(['primary', 'secondary', 'tertiary', 'disabled', 'inverse'].map((k) => `color-text-${k}`))
        .concat(['color-icon-primary', 'color-icon-secondary', 'color-border', 'color-border-strong', 'color-border-control', 'color-focus-ring'])
        .concat(['hover', 'pressed', 'scrim'].map((k) => `color-overlay-${k}`))
        .concat(['color-accent', 'color-accent-muted', 'color-text-accent', 'color-icon-accent', 'color-text-on-accent', 'color-icon-on-accent', 'color-text-on-muted']);
      assert.equal(core.length, 26);
      const hue = HUES.flatMap((h) => [`color-${h}`, `color-background-${h}`, `color-border-${h}`, `color-text-${h}`, `color-text-on-${h}`]);
      assert.equal(hue.length, 45);
      const status = STATUS.flatMap((s) => [`color-${s}`, `color-background-${s}`, `color-border-${s}`, `color-text-${s}`]);
      const onStatus = STATUS.flatMap((s) => [`color-text-on-${s}`, `color-icon-on-${s}`]);
      const states = ['color-background-disabled', 'color-icon-disabled',
        ...['accent', ...STATUS].flatMap((s) => [`color-overlay-hover-on-${s}`, `color-overlay-pressed-on-${s}`])];
      assert.equal(states.length, 12);
      // Glass (2026-10-09): three material fills, the edge highlight and the top highlight. They replace the old
      // color-background-glass and color-border-glass.
      const material = [...['thin', 'thick', 'refract'].map((l) => `color-background-material-${l}`),
        'color-border-material-edge', 'color-overlay-highlight-on-material'];
      const gloss = ['accent', 'danger'].flatMap((s) => [`color-overlay-highlight-on-${s}`, `color-overlay-shade-on-${s}`]);
      const all = [...core, ...hue, ...status, ...onStatus, ...states, ...gloss, ...material];
      for (const k of all) assert.ok(t[k], `${mode}: missing ${k}`);
      // 26 core + 45 hue = 71, plus 12 status aliases, 6 on-status foregrounds, and 12 for disabled, glass and
      // solid hover/pressed overlays = 101, plus 4 gloss layers (highlight and shade on accent and danger) = 105, plus
      // the info set (solid, soft fill, border, text, text-on, icon-on, hover-on, pressed-on) = 113, minus the 2 old
      // glass colors, plus the 5 material colors = 116 color tokens per mode.
      const colorNames = Object.keys(t).filter((k) => k.startsWith('color-'));
      assert.equal(colorNames.length, 116, `${mode}: color token count`);
      assert.deepEqual(new Set(colorNames), new Set(all), `${mode}: unexpected color tokens`);
      assert.ok(!Object.keys(t).some((k) => k.startsWith('_derived')), 'internal tokens leaked');

      const at = (fg, bg, min) => assert.ok(cr(fg, bg) >= min, `${mode}: ${fg} on ${bg} = ${cr(fg, bg).toFixed(2)} < ${min}`);
      at('color-text-primary', 'color-background-page', 7);
      at('color-text-secondary', 'color-background-surface', 4.5);
      at('color-text-accent', 'color-background-surface', 4.5);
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
      assert.equal(chartPalette.at(-1), "color-pink");
      assert.ok(!chartPalette.includes('color-gray'));
      const iR = chartPalette.indexOf('color-red'), iG = chartPalette.indexOf('color-green');
      assert.ok(Math.abs(iR - iG) > 1, 'red and green must not be adjacent');
    }
  });
}

import { radiusScale, ITEM_INSET, deriveScales, deriveTouchOverrides } from '../src/derive.mjs';
test('radius-base presets and px values', () => {
  assert.deepEqual(radiusScale('default'), radiusScale('8px'));
  assert.equal(radiusScale('pill').element, '9999px');
  assert.equal(radiusScale('sharp').inner, '2px');
  assert.equal(radiusScale('pill').inner, '6px');
  assert.equal(radiusScale('6px').container, '10px');
  // radius-item: concentric with radius-container across the 5px inset (spacing-xs + 1px border)
  assert.deepEqual(['sharp', 'default', 'pill', '6px', '0px'].map((v) => radiusScale(v).item), ['1px', '7px', '11px', '5px', '0px']);
  assert.throws(() => radiusScale('round'), /sharp, default, pill/);
});

test('radius-item inset tracks spacing-xs plus the border width, on every density and on touch', () => {
  for (const density of ['compact', 'default', 'comfortable']) {
    const seed = { 'radius-base': 'default', density };
    const scales = deriveScales(seed);
    assert.equal(ITEM_INSET, parseFloat(scales.spacing.xs) + parseFloat(scales['border-width']));
    const touch = deriveTouchOverrides(seed);
    assert.ok(!('spacing-xs' in touch) && !('border-width' in touch), 'touch must not change the item inset');
  }
});
