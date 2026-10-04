import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { wcagContrast } from 'culori';
import { build } from '../src/build.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const alias = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/alias.json'), 'utf8'));
const HUES = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple'];
// Hard cases on purpose: yellow and near-black accents.
const SEEDS = { violet: '#7c5cff', blue: '#2563eb', green: '#16a34a', orange: '#f97316', yellow: '#facc15', nearblack: '#111111' };

function walk(obj, fn, p = []) {
  if (obj && typeof obj === 'object' && '$value' in obj) return fn(obj, p);
  for (const [k, v] of Object.entries(obj ?? {})) if (!k.startsWith('$')) walk(v, fn, [...p, k]);
}

test('alias.json holds references only, no raw values', () => {
  walk(alias, (t, p) => assert.match(String(t.$value), /^\{[^}]+\}$/, `${p.join('.')} is not a reference`));
});

for (const [name, accent] of Object.entries(SEEDS)) {
  test(`build + contrast for accent ${name} (${accent})`, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-'));
    const seedPath = path.join(dir, 'seed.json');
    fs.writeFileSync(seedPath, JSON.stringify({ seed: {
      accent: { $value: accent }, 'gray-tint': { $value: 0.005 },
      'radius-base': { $value: '8px' }, density: { $value: 'default' } } }));
    await build({ seedPath, out: path.join(dir, 'out') });

    for (const mode of ['dark', 'light']) {
      const { tokens: t, chartPalette } = JSON.parse(fs.readFileSync(path.join(dir, 'out/json', `${mode}.json`), 'utf8'));
      const cr = (fg, bg) => wcagContrast(t[fg], t[bg]);
      const core = ['page', 'surface', 'raised', 'sunken', 'inverse'].map((k) => `color-background-${k}`)
        .concat(['primary', 'secondary', 'tertiary', 'disabled', 'inverse'].map((k) => `color-text-${k}`))
        .concat(['color-icon-primary', 'color-icon-secondary', 'color-border', 'color-border-strong', 'color-focus-ring'])
        .concat(['hover', 'pressed', 'scrim'].map((k) => `color-overlay-${k}`))
        .concat(['color-accent', 'color-accent-muted', 'color-text-accent', 'color-icon-accent', 'color-text-on-accent', 'color-icon-on-accent', 'color-text-on-muted']);
      assert.equal(core.length, 25);
      const hue = HUES.flatMap((h) => [`color-${h}`, `color-background-${h}`, `color-border-${h}`, `color-text-${h}`]);
      for (const k of [...core, ...hue]) assert.ok(t[k], `${mode}: missing ${k}`);
      assert.ok(!Object.keys(t).some((k) => k.startsWith('_derived')), 'internal tokens leaked');

      const at = (fg, bg, min) => assert.ok(cr(fg, bg) >= min, `${mode}: ${fg} on ${bg} = ${cr(fg, bg).toFixed(2)} < ${min}`);
      at('color-text-primary', 'color-background-page', 7);
      at('color-text-secondary', 'color-background-surface', 4.5);
      at('color-text-accent', 'color-background-surface', 4.5);
      at('color-text-on-accent', 'color-accent', 4.5);
      at('color-text-on-muted', 'color-accent-muted', 4.5);
      for (const h of HUES) at(`color-text-${h}`, `color-background-${h}`, 4.5);
      if (name === 'violet') assert.equal(t['color-accent'].toLowerCase(), accent, 'accent must keep the chosen color when contrast allows');

      assert.equal(chartPalette.length, 7);
      assert.ok(!chartPalette.includes('color-gray'));
      const iR = chartPalette.indexOf('color-red'), iG = chartPalette.indexOf('color-green');
      assert.ok(Math.abs(iR - iG) > 1, 'red and green must not be adjacent');
    }
  });
}

import { radiusScale } from '../src/derive.mjs';
test('radius-base presets and px values', () => {
  assert.deepEqual(radiusScale('default'), radiusScale('8px'));
  assert.equal(radiusScale('pill').element, '9999px');
  assert.equal(radiusScale('sharp').inner, '2px');
  assert.equal(radiusScale('pill').inner, '6px');
  assert.equal(radiusScale('6px').container, '10px');
  assert.throws(() => radiusScale('round'), /sharp, default, pill/);
});
