// Users type any accent, so the contrast rules must hold beyond the hand-picked samples in theme.test.mjs.
// The generator state is fixed: a failure repeats on every run, and its message names the seed to reproduce it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Color from 'colorjs.io';
import { generateTheme } from '../src/theme.mjs';

const CASES = 32;
const MODES = ['dark', 'light'];
// Checked again with colorjs.io, so a mistake in the generator's own contrast function can't hide a failure.
const PAIRS = [
  ['text-primary', 'background-surface', 7],
  ['text-secondary', 'background-surface', 4.5],
  ['on-accent', 'accent', 4.5],
  ['text-accent', 'background-surface', 4.5],
  ['accent', 'background-page', 3],
  ['focus-ring', 'background-page', 3],
];

function* randomSeeds(count) {
  let state = 20261230;
  const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const accent = `#${Math.floor(next() * 0x1000000).toString(16).padStart(6, '0')}`;
    yield { accent, 'gray-tint': Math.round(next() * 100) / 100 };
  }
}

test(`${CASES} random accents and gray tints: zero contrast failures, both modes`, () => {
  for (const seed of randomSeeds(CASES)) {
    const where = JSON.stringify(seed);
    const theme = generateTheme(seed);
    assert.deepEqual(theme.checks.filter((c) => !c.pass), [], where);
    for (const mode of MODES) for (const [fg, bg, min] of PAIRS) {
      const t = theme.tokens[mode];
      const ratio = new Color(t[bg].hex).contrast(new Color(t[fg].hex), 'WCAG21');
      assert.ok(ratio >= min, `${where} ${mode}: ${fg} on ${bg} is ${ratio.toFixed(2)}, needs ${min}`);
    }
  }
});
