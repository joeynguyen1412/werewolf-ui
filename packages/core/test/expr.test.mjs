import test from 'node:test';
import assert from 'node:assert/strict';
import { emit, evaluate } from '../src/native/expr.mjs';

const geometry = {
  'size-element-sm': 28,
  'size-element-md': 36,
  'size-element-lg': 44,
  'size-element-xl': 48,
  'border-width': 1,
  'spacing-xs': 4,
  'color-accent': 0,
};

const track = 'size-element-${size} / 2 + 2 * border-width';

test('precedence and parentheses', () => {
  const tokens = {};
  assert.equal(evaluate('2 + 3 * 4', { tokens }), 14);
  assert.equal(evaluate('(2 + 3) * 4', { tokens }), 20);
  assert.equal(evaluate('2 * 3 + 4', { tokens }), 10);
  assert.equal(evaluate('8 / 2 / 2', { tokens }), 2);
  assert.equal(evaluate('8 / (2 / 2)', { tokens }), 8);
  assert.equal(evaluate('10 - 3 - 2', { tokens }), 5);
  assert.equal(evaluate('10 - (3 - 2)', { tokens }), 9);
  assert.equal(evaluate('-(2 + 3)', { tokens }), -5);
  assert.equal(evaluate('2 * -3', { tokens }), -6);
  assert.equal(evaluate('1 / 2', { tokens }), 0.5);
});

test('substitutes an enum prop into a token name', () => {
  const props = { size: 'md' };
  assert.equal(evaluate(track, { tokens: geometry, props }), 20);
  assert.deepEqual(
    ['sm', 'md', 'lg', 'xl'].map(size => evaluate(track, { tokens: geometry, props: { size } })),
    [16, 20, 24, 26],
  );
  assert.equal(
    evaluate('size-element-${size} / 2 - spacing-${step}', { tokens: geometry, props: { size: 'sm', step: 'xs' } }),
    10,
  );
});

test('rejects an unknown token, an unknown prop and division by zero', () => {
  assert.throws(() => evaluate('missing-token / 2', { tokens: geometry }), reason('unknown-token'));
  assert.throws(() => evaluate('size-element-${size}', { tokens: geometry, props: {} }), reason('unknown-prop'));
  assert.throws(() => evaluate('size-element-${size}', { tokens: geometry, props: { size: 'xx' } }), reason('unknown-token'));
  assert.throws(() => evaluate('1 / 0', { tokens: {} }), reason('division-by-zero'));
  assert.throws(() => evaluate('1 / (2 - 2)', { tokens: {} }), reason('division-by-zero'));
  assert.throws(() => evaluate('8 / border-width', { tokens: { 'border-width': 0 } }), reason('division-by-zero'));
});

test('rejects anything outside the grammar', () => {
  const tokens = { a: 1, 'border-width': 1 };
  const props = { size: 'md' };
  for (const source of [
    '',
    '   ',
    '2 +',
    '(2',
    '2)',
    '2 ** 3',
    '2 % 3',
    'foo()',
    '"a"',
    '1e2',
    '2, 3',
    '${}',
    '${size-md}',
    '2px',
    'a.b',
    '2 && 3',
    '+2',
    '2 + + 3',
    '/* 2 */',
    '2; 3',
    '1.2.3',
    '.5',
    '2 − 3',
    'border width',
  ]) {
    assert.throws(() => evaluate(source, { tokens, props }), reason('syntax'), source);
  }
});

test('emits Swift and Kotlin arithmetic over token references', () => {
  const props = { size: 'md' };
  const expected = 't.sizeElementMd / 2 + 2 * t.borderWidth';
  assert.equal(emit(track, { platform: 'swift', tokens: geometry, props }), expected);
  assert.equal(emit(track, { platform: 'kotlin', tokens: geometry, props }), expected);
  assert.equal(emit('color-accent', { platform: 'swift', tokens: geometry, props: {} }), 't.colorAccent');
  assert.equal(emit('(border-width + 2) * 3', { platform: 'kotlin', tokens: geometry, props: {} }), '(t.borderWidth + 2) * 3');
  assert.equal(emit('8 / 2 / 2', { platform: 'swift', tokens: {}, props: {} }), '8 / 2 / 2');
  assert.equal(emit('8 / (2 / 2)', { platform: 'swift', tokens: {}, props: {} }), '8 / (2 / 2)');
  assert.equal(emit('10 - (3 - 2)', { platform: 'kotlin', tokens: {}, props: {} }), '10 - (3 - 2)');
  assert.equal(emit('10 - 3 - 2', { platform: 'swift', tokens: {}, props: {} }), '10 - 3 - 2');
  assert.equal(emit('-(2 + 3)', { platform: 'swift', tokens: {}, props: {} }), '-(2 + 3)');
  assert.equal(emit('-border-width', { platform: 'kotlin', tokens: geometry, props: {} }), '-t.borderWidth');
  assert.equal(emit('2 * -3', { platform: 'swift', tokens: {}, props: {} }), '2 * (-3)');
  assert.equal(emit('2 + (3 * 4)', { platform: 'swift', tokens: {}, props: {} }), '2 + 3 * 4');
  assert.equal(emit('(2)', { platform: 'kotlin', tokens: {}, props: {} }), '2');
  assert.throws(() => emit('2', { platform: 'web', tokens: {}, props: {} }), reason('platform'));
});

function reason(expected) {
  return error => error.reason === expected;
}
