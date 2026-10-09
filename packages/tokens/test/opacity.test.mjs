import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { wcagContrast, parse, formatHex } from 'culori';
import { build } from '../src/build.mjs';
import { resolveTheme } from '../src/resolve.mjs';

// Opacity by role (DECISIONS 2026-10-09): exactly three tokens, no free scale, the same in every theme.
const ROOT = path.resolve(import.meta.dirname, '../../..');
const alias = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/alias.json'), 'utf8'));
const ROLES = ['opacity-disabled', 'opacity-pending', 'opacity-subtle'];
const ACCENTS = { default: '#111111', violet: '#7c5cff', yellow: '#facc15', blue: '#2563eb', white: '#ffffff', black: '#000000' };
const TINTS = [0, 0.25, 1];
const DENSITIES = ['compact', 'default', 'comfortable'];
const RADII = ['sharp', 'default', 'pill', '6px'];

// Content at an opacity over an opaque background, composited in sRGB like a browser.
function dim(fg, bg, a) {
  const f = parse(fg), b = parse(bg);
  return formatHex({ mode: 'rgb', r: f.r * a + b.r * (1 - a), g: f.g * a + b.g * (1 - a), b: f.b * a + b.b * (1 - a) });
}

const themes = [];
for (const [name, accent] of Object.entries(ACCENTS)) {
  for (const tint of TINTS) {
    for (const density of DENSITIES) {
      const radius = RADII[(TINTS.indexOf(tint) + DENSITIES.indexOf(density)) % RADII.length];
      const { dark, light } = resolveTheme({ accent, 'gray-tint': tint, 'radius-base': radius, density }, alias);
      themes.push({ label: `${name} tint ${tint} ${density} ${radius}`, dark, light });
    }
  }
}

test('alias.json has exactly the three opacity role tokens', () => {
  assert.deepEqual(Object.keys(alias.opacity).sort(), ['disabled', 'pending', 'subtle']);
  for (const [k, t] of Object.entries(alias.opacity)) {
    assert.equal(t.$type, 'number', `opacity.${k}`);
    assert.equal(t.$value, `{_derived.opacity.${k}}`);
    assert.ok(t.$description && !/\u2014/.test(t.$description), `opacity.${k} needs a description without em dashes`);
  }
});

test('every theme has the three opacity tokens, the same in dark and light, and no other opacity token', () => {
  assert.ok(themes.length >= 50);
  const first = themes[0].dark;
  for (const { label, dark, light } of themes) {
    for (const mode of [dark, light]) {
      assert.deepEqual(Object.keys(mode).filter((n) => n.startsWith('opacity-')).sort(), ROLES, label);
    }
    for (const r of ROLES) {
      assert.equal(typeof dark[r], 'number', `${label}: ${r} is a number`);
      assert.ok(dark[r] > 0 && dark[r] < 1, `${label}: ${r} = ${dark[r]} must dim, not hide`);
      assert.equal(light[r], dark[r], `${label}: ${r} differs between dark and light`);
      assert.equal(dark[r], first[r], `${label}: ${r} must not depend on the seed`);
    }
  }
});

test('the roles keep their order: subtle under disabled under pending', () => {
  const { dark: t } = themes[0];
  assert.ok(t['opacity-subtle'] < t['opacity-disabled'], 'decoration never outweighs a control, even a disabled one');
  assert.ok(t['opacity-disabled'] < t['opacity-pending'], 'disabled must look further off than content that is loading');
});

test('pending content stays readable: primary text under opacity-pending keeps 4.5:1 on every background', () => {
  for (const { label, dark, light } of themes) {
    for (const [mode, t] of [['dark', dark], ['light', light]]) {
      for (const bg of ['page', 'surface', 'raised', 'sunken'].map((k) => `color-background-${k}`)) {
        const r = wcagContrast(dim(t['color-text-primary'], t[bg], t['opacity-pending']), t[bg]);
        assert.ok(r >= 4.5, `${label} ${mode}: text-primary at opacity-pending on ${bg} = ${r.toFixed(2)} < 4.5`);
      }
    }
  }
});

test('opacity-pending is the lowest 0.1 step that keeps that 4.5:1, so the dim is as visible as it can be', () => {
  for (const { label, dark, light } of themes.filter((t) => t.label.startsWith('default tint 0 '))) {
    const lower = dark['opacity-pending'] - 0.1;
    const worst = Math.min(...[dark, light].flatMap((t) => ['page', 'surface', 'raised', 'sunken'].map((k) => {
      const bg = t[`color-background-${k}`];
      return wcagContrast(dim(t['color-text-primary'], bg, lower), bg);
    })));
    assert.ok(worst < 4.5, `${label}: ${lower.toFixed(1)} would still keep ${worst.toFixed(2)}:1, lower opacity-pending`);
  }
});

test('every output carries the opacity tokens: CSS, Tailwind, JSON, SwiftUI, Compose', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-opacity-'));
  const out = await build({ out: dir });
  const read = (p) => fs.readFileSync(path.join(out, p), 'utf8');
  const { dark } = themes[0];
  const css = read('web/werewolf.css');
  const tw = read('web/tailwind.css');
  for (const r of ROLES) {
    assert.match(css, new RegExp(`--${r}: ${dark[r]};`), `werewolf.css ${r}`);
    for (const mode of ['dark', 'light']) {
      assert.match(read(`web/${mode}.css`), new RegExp(`--${r}: ${dark[r]};`), `${mode}.css ${r}`);
      assert.equal(JSON.parse(read(`json/${mode}.json`)).tokens[r], dark[r], `json ${mode} ${r}`);
    }
    // In @theme, so opacity-pending is a utility; in :root once, not per theme block.
    const theme = tw.slice(tw.indexOf('@theme {'), tw.indexOf('\n}', tw.indexOf('@theme {')));
    assert.match(theme, new RegExp(`--${r}: ${dark[r]};`), `tailwind @theme ${r}`);
    const camel = r.replace(/-(\w)/g, (_, c) => c.toUpperCase());
    for (const m of ['Dark', 'Light']) {
      assert.match(read(`ios/Werewolf${m}.swift`), new RegExp(`static let ${camel}: Double = ${dark[r]}\\b`), `swift ${m} ${r}`);
      assert.match(read(`android/Werewolf${m}.kt`), new RegExp(`const val ${camel} = ${dark[r]}f`), `kotlin ${m} ${r}`);
    }
  }
  const themeBlock = (sel) => tw.slice(tw.indexOf(`${sel} {`), tw.indexOf('\n}', tw.indexOf(`${sel} {`)));
  assert.ok(!themeBlock('[data-theme="light"]').includes('--opacity-'), 'opacity tokens are shared, not per theme');
  // Tailwind's own opacity theme values are cleared; the bare numbers it still accepts are rejected by the registry test.
  assert.match(tw, /--opacity-\*: initial;/);
});
