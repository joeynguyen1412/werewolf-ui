import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, readSeed } from '../src/build.mjs';
import * as resolveModule from '../src/resolve.mjs';
import { chartOrderFromAlias, resolveTheme, resolveTokens, tokensCss } from '../src/resolve.mjs';
import { themeFor } from '../src/derive.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const alias = read('tokens/alias.json');

test('resolve.mjs imports nothing from Node, so the browser can run it', () => {
  for (const f of ['resolve.mjs', 'derive.mjs', 'theme.mjs', 'tailwind.mjs']) {
    const src = fs.readFileSync(path.join(ROOT, 'packages/tokens/src', f), 'utf8');
    assert.ok(!/from ['"]node:/.test(src), `${f} imports a node: module`);
  }
});

test('default seed: tokensCss is byte-identical to the built web/tailwind.css', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-resolve-'));
  const out = await build({ out: dir });
  const seed = readSeed(path.join(ROOT, 'tokens/seed.json'));
  assert.equal(tokensCss(seed, alias), fs.readFileSync(path.join(out, 'web/tailwind.css'), 'utf8'));
});

test('another seed: tokensCss still matches the build', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-resolve-'));
  const seedPath = path.join(ROOT, 'tokens/fixtures/seed.violet.json');
  const out = await build({ seedPath, out: dir });
  assert.equal(tokensCss(readSeed(seedPath), alias), fs.readFileSync(path.join(out, 'web/tailwind.css'), 'utf8'));
});

test('values use the CSS forms the Style Dictionary build produced', () => {
  const seed = readSeed(path.join(ROOT, 'tokens/seed.json'));
  const { dark, light } = resolveTheme(seed, alias);
  assert.equal(dark['shadow-med'], '0px 4px 16px 0px #00000080, inset 0px 1px 0px 0px #ffffff1a');
  assert.equal(light['shadow-med'], '0px 2px 4px 0px #0000000f, 0px 8px 16px 0px #0000001a');
  assert.equal(dark['ease-enter'], 'cubic-bezier(0.05, 0.7, 0.1, 1)');
  assert.equal(dark['font-family-mono'], "'JetBrains Mono', ui-monospace, monospace");
  assert.equal(dark['font-family-sans'], 'Geist, ui-sans-serif, system-ui, sans-serif');
  assert.equal(dark['scale-pressed'], 0.96);
  assert.ok('color-border' in dark && !('color-border-$root' in dark), '$root is dropped from border name');
  assert.ok('color-accent' in dark && !('color-accent-$root' in dark), '$root is dropped from accent name');
});

test('no _derived name or reference leaks into the result', () => {
  const seed = readSeed(path.join(ROOT, 'tokens/seed.json'));
  const { dark, light, tailwind } = resolveTheme(seed, alias);
  for (const t of [...Object.keys(dark), ...Object.values(dark), ...Object.keys(light)]) assert.ok(!String(t).includes('_derived'));
  assert.ok(!tailwind.includes('_derived'));
});

test('unknown and circular references throw', () => {
  assert.throws(() => resolveTokens({ a: { $type: 'color', $value: '{_derived.x}' } }, {}), /Unknown token reference/);
  assert.throws(() => resolveTokens({ a: { $type: 'color', $value: '{b}' }, b: { $type: 'color', $value: '{a}' } }, {}), /Circular/);
});

test('resolveTheme exposes the engine checks without sharing its cached records', () => {
  const seed = readSeed(path.join(ROOT, 'tokens/seed.json'));
  const result = resolveTheme(seed, alias);
  assert.deepEqual(result.checks, themeFor(seed).checks);
  assert.ok(result.checks.length > 0);
  result.checks[0].pass = false;
  assert.ok(resolveTheme(seed, alias).checks.every(check => check.pass));
});

test('$root resolves to the parent token name and legacy DEFAULT throws', () => {
  const resolved = resolveTokens({
    color: {
      border: { $root: { $type: 'color', $value: '{_derived.x}' } },
      accent: { $root: { $type: 'color', $value: '{_derived.y}' } },
    },
  }, {
    _derived: {
      x: { $type: 'color', $value: '#111111' },
      y: { $type: 'color', $value: '#222222' },
    },
  });
  assert.deepEqual(resolved, { 'color-border': '#111111', 'color-accent': '#222222' });
  assert.ok(!('color-border-$root' in resolved));
  assert.ok(!('color-accent-$root' in resolved));
  assert.throws(
    () => resolveTokens({ color: { border: { DEFAULT: { $type: 'color', $value: '#111111' } } } }, {}),
    /\$root/,
  );
});

test('chartOrderFromAlias reads the 8 ordered hues and rejects invalid color.chart entries', () => {
  assert.deepEqual(
    chartOrderFromAlias(alias),
    ['orange', 'blue', 'green', 'pink', 'yellow', 'teal', 'purple', 'red'],
  );
  assert.throws(() => chartOrderFromAlias({}), TypeError);
  assert.throws(() => chartOrderFromAlias({ color: { chart: {} } }), TypeError);
  assert.throws(() => chartOrderFromAlias({
    color: { chart: { 1: { $value: '{color.orange}' }, 3: { $value: '{color.blue}' } } },
  }), TypeError);
  assert.throws(() => chartOrderFromAlias({
    color: {
      chart: Object.fromEntries(
        ['orange', 'blue', 'green', 'pink', 'yellow', 'teal', 'purple', 'red', 'gray']
          .map((hue, i) => [String(i + 1), { $value: `{color.${hue}}` }]),
      ),
    },
  }), TypeError);
  assert.throws(() => chartOrderFromAlias({
    color: { chart: { 1: { $value: '{_derived.hue.orange.solid}' } } },
  }), TypeError);
});

test('aliasForChart is not exported from resolve.mjs', () => {
  assert.equal('aliasForChart' in resolveModule, false);
});
