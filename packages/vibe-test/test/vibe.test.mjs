import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreAnswer } from '../src/score.mjs';
import { VARIANTS, solidNames } from '../src/variants.mjs';
import { blindMap, aggregate } from '../src/judge.mjs';
import { baseTokens, variantTokens, PROMPTS } from '../src/kits.mjs';

const T = { 'color-text-primary': '#fff', 'color-blue': '#4c9fff', 'color-background-blue': '#12253c', 'color-text-blue': '#5fa1f3', 'radius-element': '8px' };

test('catches unknown names, hardcodes and text on a solid', () => {
  const answer = '```html\n<style>\n.a{color:var(--color-text-primary);background:var(--color-blue);border-radius:6px}\n.b{color:#333;background:var(--color-bg-blue)}\n@media (min-width:600px){.c{border-radius:var(--radius-element)}}\n</style>\n```';
  const s = scoreAnswer(answer, T);
  assert.deepEqual(s.unknownTokens, ['color-bg-blue']);
  assert.equal(s.hardcodedColors, 1);
  assert.equal(s.hardcodedDims, 1);
  assert.equal(s.textOnSolid.length, 1);
  assert.equal(s.tokensUsed, 3);
});

test('badge on background + text pair is not a violation', () => {
  const s = scoreAnswer('<style>.ok{background:var(--color-background-blue);color:var(--color-text-blue)}</style>', T);
  assert.equal(s.textOnSolid.length, 0);
  assert.equal(s.hardcodedColors, 0);
});

test('theme prompt counts declared overrides of real tokens only', () => {
  const s = scoreAnswer('<style>[data-theme=light]{--color-blue:#0a7;--color-made-up:#000}</style>', T, { promptId: 'p10-theme' });
  assert.equal(s.themeOverrides, 1);
});

test('Latin square: every variant lands in a different slot for each judge', () => {
  const ids = Object.keys(VARIANTS);
  const maps = [0, 1, 2].map((j) => blindMap(ids, j));
  for (const id of ids) {
    const slots = maps.map((m) => Object.keys(m).find((k) => m[k] === id));
    assert.equal(new Set(slots).size, 3, id);
  }
});

test('aggregate unblinds and averages totals', () => {
  const v = { discoverability: 4, coverage: 4, correctness: 5, maintainability: 4, consistency: 5 };
  const r = aggregate([{ map: { P: 'a' }, verdict: { P: v } }, { map: { Q: 'a' }, verdict: { Q: { ...v, coverage: 2 } } }]);
  assert.equal(r.a.avg, 21);
  assert.equal(r.a.spread, 2);
});

test('variants build from the real token set and change one decision each', async () => {
  const base = await baseTokens();
  const v = variantTokens(base);
  assert.ok(base['color-background-page'] && base['color-blue'], 'baseline has current names');
  assert.ok(v['bg-ordinal']['color-background'] && !v['bg-ordinal']['color-background-page']);
  assert.ok(v['hue-fill-prefix']['color-fill-blue'] && !v['hue-fill-prefix']['color-blue']);
  assert.equal(v['icon-split']['color-icon-blue'], base['color-text-blue']);
  assert.ok(v['status-error']['color-text-error'] && !v['status-error']['color-text-danger']);
  assert.ok(solidNames(v['hue-fill-prefix']).includes('color-fill-red'));
  assert.equal(PROMPTS.length, 10);
});
