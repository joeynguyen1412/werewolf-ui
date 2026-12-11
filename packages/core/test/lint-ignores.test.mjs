import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/index.mjs';
import { applyFixes } from '../src/lint/fix.mjs';
import { parseIgnoreComments } from '../src/lint/ignores.mjs';

const core = await createCore({ dataUrl: new URL('../data/manifest.json', import.meta.url) });
const run = (content, filePath = 'src/App.tsx', options = {}) =>
  core.lint({ files: [{ path: filePath, content }], options });

test('disable-next-line, disable-line and disable-file waive matching findings across comment styles', async () => {
  const tsx = [
    '// werewolf-lint-disable-next-line WW_SPACING: third-party chart sets its own gap',
    'const A = () => <div className="p-4" />;',
    'const B = () => <div style={{ color: "#ff0000" }} />; // werewolf-lint-disable-line WW_COLOR_LITERAL: brand logo asset',
    'const C = () => (',
    '  <div>',
    '    {/* werewolf-lint-disable-next-line WW_SPACING: legacy chart wrapper */}',
    '    <span className="p-4" />',
    '  </div>',
    ');',
    '/* werewolf-lint-disable-next-line WW_OPACITY: intentional dim overlay */',
    'const D = () => <div className="opacity-60" />;',
    'export { A, B, C, D };',
  ].join('\n');
  const result = await run(tsx);
  assert.deepEqual(result.diagnostics, []);

  const fileDisabled = [
    '/* werewolf-lint-disable-file WW_PLACEHOLDER: demo fixture */',
    'export const Demo = () => <p>Lorem ipsum dolor sit amet</p>;',
  ].join('\n');
  assert.deepEqual((await run(fileDisabled)).diagnostics, []);

  const css = [
    '/* werewolf-lint-disable-next-line WW_COLOR_LITERAL: brand gradient stop */',
    '.brand { color: #ff0000; }',
    '.gap { padding: 16px; } /* werewolf-lint-disable-line WW_SPACING: matches third-party grid */',
  ].join('\n');
  assert.deepEqual((await run(css, 'src/brand.css')).diagnostics, []);
});

test('splitting at the first colon preserves colons in the reason and supports multiple codes', async () => {
  const source = [
    '// werewolf-lint-disable-next-line WW_SPACING, WW_COLOR_LITERAL: third-party: chart: gap and tint',
    'export const App = () => <div className="p-4" style={{ color: "#123456" }} />;',
  ].join('\n');
  const parsed = parseIgnoreComments({ file: 'src/App.tsx', content: source });
  assert.equal(parsed.diagnostics.length, 0);
  assert.equal(parsed.directives.length, 1);
  assert.deepEqual(parsed.directives[0].codes, ['WW_SPACING', 'WW_COLOR_LITERAL']);
  assert.equal(parsed.directives[0].reason, 'third-party: chart: gap and tint');
  assert.deepEqual((await run(source)).diagnostics, []);
});

test('missing or empty reason does not waive the finding and reports WW_IGNORE_NO_REASON warning', async () => {
  for (const comment of [
    '// werewolf-lint-disable-next-line WW_SPACING',
    '// werewolf-lint-disable-next-line WW_SPACING:',
    '// werewolf-lint-disable-next-line WW_SPACING:   ',
  ]) {
    const source = `${comment}\nexport const App = () => <div className="p-4" />;`;
    const result = await run(source);
    assert.deepEqual(result.diagnostics.map(d => [d.code, d.severity, d.range.start.line]), [
      ['WW_IGNORE_NO_REASON', 'warning', 1],
      ['WW_SPACING', 'error', 2],
    ]);
  }
});

test('unknown code reports WW_IGNORE_UNKNOWN_CODE warning while known codes in the same comment still apply', async () => {
  const unknownOnly = [
    '// werewolf-lint-disable-next-line WW_DOES_NOT_EXIST: typo in code name',
    'export const App = () => <div className="p-4" />;',
  ].join('\n');
  const first = await run(unknownOnly);
  assert.deepEqual(first.diagnostics.map(d => [d.code, d.severity, d.range.start.line]), [
    ['WW_IGNORE_UNKNOWN_CODE', 'warning', 1],
    ['WW_SPACING', 'error', 2],
  ]);

  const mixed = [
    '// werewolf-lint-disable-next-line WW_SPACING WW_NO_SUCH_RULE: chart gap',
    'export const App = () => <div className="p-4" />;',
  ].join('\n');
  const second = await run(mixed);
  assert.deepEqual(second.diagnostics.map(d => [d.code, d.severity, d.range.start.line]), [
    ['WW_IGNORE_UNKNOWN_CODE', 'warning', 1],
  ]);

  const emptyCode = [
    '// werewolf-lint-disable-next-line : forgot rule code',
    'export const App = () => <div className="p-md" />;',
  ].join('\n');
  const third = await run(emptyCode);
  assert.deepEqual(third.diagnostics.map(d => [d.code, d.severity, d.range.start.line]), [
    ['WW_IGNORE_UNKNOWN_CODE', 'warning', 1],
  ]);
});

test('strings and JSX text containing directive text are not treated as ignore comments', async () => {
  const source = [
    'const note = "// werewolf-lint-disable-next-line WW_SPACING: not a comment";',
    'export const App = () => (',
    '  <div>',
    '    // werewolf-lint-disable-next-line WW_SPACING: jsx text is not a comment',
    '    <span className="p-4">{note}</span>',
    '  </div>',
    ');',
  ].join('\n');
  const result = await run(source, 'src/App.tsx', { reportUnusedIgnores: true });
  assert.deepEqual(result.diagnostics.map(d => d.code), ['WW_SPACING']);
});

test('reportUnusedIgnores warns only on unused ignores whose rule ran on that file', async () => {
  const source = [
    '// werewolf-lint-disable-next-line WW_SPACING, WW_OPACITY: used spacing, unused opacity',
    'export const App = () => <div className="p-4" />;',
  ].join('\n');

  const withoutFlag = await run(source);
  assert.deepEqual(withoutFlag.diagnostics, []);

  const withFlag = await run(source, 'src/App.tsx', { reportUnusedIgnores: true });
  assert.deepEqual(withFlag.diagnostics.map(d => [d.code, d.severity, d.range.start.line]), [
    ['WW_IGNORE_UNUSED', 'warning', 1],
  ]);
  assert.match(withFlag.diagnostics[0].message, /WW_OPACITY/);

  const subset = await run(source, 'src/App.tsx', { rules: ['WW_SPACING'], reportUnusedIgnores: true });
  assert.deepEqual(subset.diagnostics, []);

  const cssWithPlaceholder = [
    '/* werewolf-lint-disable-file WW_PLACEHOLDER: rule does not run on CSS */',
    '.box { color: var(--color-text-primary); }',
  ].join('\n');
  assert.deepEqual((await run(cssWithPlaceholder, 'src/box.css', { reportUnusedIgnores: true })).diagnostics, []);

  const dynamicWaived = [
    '// werewolf-lint-disable-next-line WW_DYNAMIC: runtime class from prop',
    'export const Dyn = ({ cls }) => <div className={cls} />;',
  ].join('\n');
  assert.deepEqual((await run(dynamicWaived, 'src/Dyn.tsx', { reportUnusedIgnores: true })).diagnostics, []);

  const dynamicUnused = [
    '// werewolf-lint-disable-next-line WW_DYNAMIC: no longer dynamic',
    'export const Static = () => <div className="p-md" />;',
  ].join('\n');
  const dynResult = await run(dynamicUnused, 'src/Static.tsx', { reportUnusedIgnores: true });
  assert.deepEqual(dynResult.diagnostics.map(d => [d.code, d.severity, d.range.start.line]), [
    ['WW_IGNORE_UNUSED', 'warning', 1],
  ]);
});

test('applyFixes never edits ignore comments or waived findings', async () => {
  const source = [
    '// werewolf-lint-disable-next-line WW_TOKEN_UNKNOWN: intentional external token',
    'export const A = () => <div className="text-text-primry" />;',
    '// werewolf-lint-disable-next-line WW_SPACING',
    'export const B = () => <div className="p-[16px]" />;',
  ].join('\n');
  const report = await run(source, 'src/App.tsx', { reportUnusedIgnores: true });
  const repaired = applyFixes({ source, diagnostics: report.diagnostics });
  assert.equal(repaired.applied.length, 1);
  assert.equal(repaired.content, source.replace('p-[16px]', 'p-lg'));
  assert.match(repaired.content, /werewolf-lint-disable-next-line WW_TOKEN_UNKNOWN: intentional external token/);
  assert.match(repaired.content, /text-text-primry/);
  assert.match(repaired.content, /werewolf-lint-disable-next-line WW_SPACING\n/);
});
