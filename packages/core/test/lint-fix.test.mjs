import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFixes } from '../src/lint/fix.mjs';

const edit = (start, end, replacement, original) => ({ code: 'WW_TOKEN_UNKNOWN', fix: { start, end, replacement, original } });

test('fixer verifies originals, preserves UTF-16 spans and unrelated CRLF/BOM bytes', () => {
  const source = '\uFEFF// 😀\r\nconst x = "text-text-primry";\r\n';
  const start = source.indexOf('text-text-primry');
  const diagnostic = edit(start, start + 16, 'text-text-primary', 'text-text-primry');
  const ambiguous = { code: 'WW_COLOR_LITERAL', fix: null };
  const result = applyFixes({ source, diagnostics: [diagnostic, ambiguous, diagnostic] });
  assert.equal(result.content, source.replace('text-text-primry', 'text-text-primary'));
  assert.deepEqual(result.applied, [diagnostic]);
  assert.deepEqual(result.remaining, [ambiguous]);
  assert.deepEqual(applyFixes({ source, diagnostics: [] }), { content: source, applied: [], remaining: [] });
});

test('fixer rejects stale originals, unsafe bounds and overlapping edits', () => {
  const source = 'abcdef';
  for (const diagnostic of [edit(0, 2, 'x', 'zz'), edit(-1, 2, 'x', 'ab'), edit(1, 99, 'x', 'b'),
    edit(1.5, 2, 'x', ''), edit(2, 1, 'x', ''), edit(1, 2, null, 'b'), edit(1, 1, 'x', '')]) {
    assert.throws(() => applyFixes({ source, diagnostics: [diagnostic] }), { code: 'WW_FIX_INVALID' });
  }
  assert.throws(() => applyFixes({ source, diagnostics: [edit(0, 2, 'x', 'ab'), edit(1, 3, 'y', 'bc')] }), { code: 'WW_FIX_OVERLAP' });
  assert.throws(() => applyFixes({ source, diagnostics: [edit(0, 2, 'x', 'ab'), edit(0, 2, 'y', 'ab')] }), { code: 'WW_FIX_OVERLAP' });
});

test('fixer applies adjacent edits from right to left and retains every no-op diagnostic', () => {
  const a = edit(0, 2, 'longer', 'ab');
  const b = edit(2, 4, '', 'cd');
  const noop = edit(4, 6, 'ef', 'ef');
  const result = applyFixes({ source: 'abcdef', diagnostics: [b, noop, a] });
  assert.equal(result.content, 'longeref');
  assert.deepEqual(result.applied, [a, b]);
  assert.deepEqual(result.remaining, [noop]);
});
