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

test('corner-smoothing is 0.6 in both modes for every radius-base except sharp and pill, which are 0', () => {
  for (const radius of ['sharp', 'default', 'round', 'pill', '6px', '24px']) {
    const { dark, light } = resolveTheme(seed(radius), alias);
    const expected = radius === 'pill' || radius === 'sharp' ? 0 : 0.6;
    assert.equal(dark['corner-smoothing'], expected, radius);
    assert.equal(light['corner-smoothing'], expected, radius);
  }
});

test('round and pill have the same radii and differ only in corner smoothing', () => {
  const round = resolveTheme(seed('round'), alias).dark, pill = resolveTheme(seed('pill'), alias).dark;
  for (const name of Object.keys(round).filter((n) => n.startsWith('radius-'))) assert.equal(round[name], pill[name], name);
  assert.notEqual(round['corner-smoothing'], pill['corner-smoothing']);
});

test('the token is a CSS variable, a Swift Double and a Kotlin Float, and never a Tailwind radius utility', async () => {
  const files = Object.fromEntries((await renderTokens({ seed: seed('default'), alias, chart, platforms: ['web', 'ios', 'android'] })).map((f) => [f.path, f.content]));
  assert.match(files['web/werewolf.css'], /--corner-smoothing: 0\.6;/);
  assert.match(files['ios/WerewolfTokens.swift'], /public (?:let|var) cornerSmoothing: Double/);
  assert.match(files['android/WerewolfTokens.kt'], /val cornerSmoothing: Float/);
  assert.doesNotMatch(files['web/tailwind.css'], /--radius-smoothing|--radius-corner/);
});

const tailwind = async (radius) => (await renderTokens({ seed: seed(radius), alias, chart, platforms: ['web'] })).find((f) => f.path === 'web/tailwind.css').content;
const smoothingBlock = (css) => css.slice(css.indexOf('@supports (corner-shape'), css.indexOf('/* Hover and pressed'));

test('tailwind.css smooths only corners from the radius scale, and never the whole page', async () => {
  const block = smoothingBlock(await tailwind('default'));
  assert.match(block, /@supports \(corner-shape: superellipse\(1\)\) \{\s+@layer base \{/);
  assert.match(block, /corner-shape: superellipse\(calc\(1 \+ var\(--corner-smoothing\)\)\);/);
  assert.match(block, /:where\(\[class\*='rounded-inner'\]/);
  for (const step of ['inner', 'item', 'element', 'container', 'page']) {
    for (const side of ['', 't-', 'b-', 's-', 'e-', 'tl-', 'ee-']) assert.ok(block.includes(`[class*='rounded-${side}${step}']`), `${side}${step}`);
  }
  assert.ok(block.includes("[class*='rounded-'][class*='var(--radius-']"));
  assert.doesNotMatch(block, /rounded-(?:[a-z]{1,2}-)?(?:full|none)'/);
  assert.doesNotMatch(block, /(?:^|\n)\s+\*|::before, ::after \{/);
  assert.match(block, /&::before, &::after \{/);
});

test('a child that takes its parent radius takes its corner shape, so an Avatar photo stays inside its circle', async () => {
  assert.match(smoothingBlock(await tailwind('default')), /\[class\*='rounded-\[inherit\]'\] \{\s+corner-shape: inherit;/);
});

test('sharp and pill have no web smoothing: their corners keep their full circular radius', async () => {
  for (const radius of ['sharp', 'pill']) assert.doesNotMatch(await tailwind(radius), /corner-shape/, radius);
  for (const radius of ['default', 'round', '6px', '24px']) assert.match(await tailwind(radius), /corner-shape: superellipse/, radius);
});
