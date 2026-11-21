import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveTheme } from '../src/resolve.mjs';
import { renderTokens } from '../src/write.mjs';

// Corner smoothing (DECISIONS 2026-11-21): one number token, the same for every seed and theme.
const alias = JSON.parse(fs.readFileSync(new URL('../../../tokens/alias.json', import.meta.url), 'utf8'));
const chart = JSON.parse(fs.readFileSync(new URL('../../../tokens/chart-palette.json', import.meta.url), 'utf8')).order;
const seed = (radius) => ({ accent: '#111111', 'gray-tint': 0, 'radius-base': radius });

test('alias.json has corner-smoothing as a number token that references the derived value', () => {
  const token = alias.corner.smoothing;
  assert.equal(token.$type, 'number');
  assert.equal(token.$value, '{_derived.corner.smoothing}');
  assert.ok(token.$description && !/\u2014/.test(token.$description));
});

test('corner-smoothing is 0.6 in both modes for every radius preset', () => {
  for (const radius of ['sharp', 'default', 'round', 'pill', '6px']) {
    const { dark, light } = resolveTheme(seed(radius), alias);
    assert.equal(dark['corner-smoothing'], 0.6, radius);
    assert.equal(light['corner-smoothing'], 0.6, radius);
  }
});

test('the token is a CSS variable, a Swift Double and a Kotlin Float, and never a Tailwind radius utility', async () => {
  const files = Object.fromEntries((await renderTokens({ seed: seed('default'), alias, chart, platforms: ['web', 'ios', 'android'] })).map((f) => [f.path, f.content]));
  assert.match(files['web/werewolf.css'], /--corner-smoothing: 0\.6;/);
  assert.match(files['ios/WerewolfTokens.swift'], /public let cornerSmoothing: Double/);
  assert.match(files['android/WerewolfTokens.kt'], /val cornerSmoothing: Float/);
  assert.doesNotMatch(files['web/tailwind.css'], /--radius-smoothing|--radius-corner/);
});

test('tailwind.css smooths every corner under @supports, keeps circles round and leaves radii alone', async () => {
  const css = (await renderTokens({ seed: seed('default'), alias, chart, platforms: ['web'] })).find((f) => f.path === 'web/tailwind.css').content;
  assert.match(css, /@supports \(corner-shape: superellipse\(1\)\) \{\s+@layer base \{/);
  assert.match(css, /corner-shape: superellipse\(calc\(1 \+ var\(--corner-smoothing\)\)\);/);
  assert.match(css, /\[class\*='rounded-full'\][^{]*\{\s+corner-shape: round;/);
  assert.doesNotMatch(css, /\[class\*='rounded-element'\]/);
});

test('the pill preset keeps its capsule elements round on the web', async () => {
  const css = (await renderTokens({ seed: seed('pill'), alias, chart, platforms: ['web'] })).find((f) => f.path === 'web/tailwind.css').content;
  assert.match(css, /\[class\*='rounded-element'\][^{]*\{\s+corner-shape: round;/);
});
