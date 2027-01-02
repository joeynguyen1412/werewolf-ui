import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readSeed } from '../src/build.mjs';
import { readBuiltTokens } from '../src/read.mjs';
import { deriveTouchOverrides } from '../src/derive.mjs';
import {
  chartOrderFromAlias,
  dtcgChartPalette,
  dtcgExportFiles,
  dtcgTokensToCss,
  resolveDtcgExport,
  resolveTheme,
} from '../src/resolve.mjs';
import { renderTokens, writeTokens } from '../src/write.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const alias = JSON.parse(await fs.readFile(path.join(ROOT, 'tokens/alias.json'), 'utf8'));
const SEEDS = [
  ['default', path.join(ROOT, 'tokens/seed.json')],
  ['violet', path.join(ROOT, 'tokens/fixtures/seed.violet.json')],
  ['ember', path.join(ROOT, 'tokens/fixtures/seed.ember.json')],
];

const EXPECTED_JSON_FILES = [
  'json/base.tokens.json',
  'json/dark.tokens.json',
  'json/light.tokens.json',
  'json/touch.tokens.json',
  'json/werewolf.resolver.json',
];

// Validation rules matching docs/foundations/dtcg-2025-10-review.md appendix (Format + Color 2025.10).
const REF = /^\{[^{}]+\}$/;
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isToken = (v) => isObj(v) && '$value' in v;
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const measure = (units) => (v) => isObj(v) && num(v.value) && units.includes(v.unit);
const SPACES = { srgb: [1, 1, 1] };
const color = (v) => isObj(v) && Object.hasOwn(SPACES, v.colorSpace) && Array.isArray(v.components) &&
  v.components.length === 3 && v.components.every((c, i) => num(c) && c >= 0 && c <= SPACES[v.colorSpace][i]) &&
  (v.alpha === undefined || (num(v.alpha) && v.alpha >= 0 && v.alpha < 1)) &&
  (v.hex === undefined || /^#[0-9a-f]{6}$/.test(v.hex));
const dimension = measure(['px', 'rem']);
const layer = (s) => isObj(s) && color(s.color) &&
  ['offsetX', 'offsetY', 'blur', 'spread'].every((k) => dimension(s[k])) &&
  (s.inset === undefined || typeof s.inset === 'boolean');
const RULES = {
  color,
  dimension,
  duration: measure(['ms', 's']),
  number: num,
  fontFamily: (v) => typeof v === 'string' || (Array.isArray(v) && v.every((x) => typeof x === 'string')),
  fontWeight: (v) => num(v) && Number.isInteger(v) && v >= 1 && v <= 1000,
  cubicBezier: (v) => Array.isArray(v) && v.length === 4 && v.every(num) && v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1,
  shadow: (v) => (Array.isArray(v) ? v.length > 0 && v.every(layer) : layer(v)),
};

function validateDtcgDoc(doc, label) {
  const seenGlobal = [];
  function walk(node, inheritedType, trail) {
    const seen = new Set();
    for (const [name, child] of Object.entries(node)) {
      if (name.startsWith('$') && name !== '$root') continue;
      const at = [...trail, name];
      assert.doesNotMatch(name, /[{}.]/, `${label}: forbidden char in ${at.join('.')}`);
      assert.notEqual(name, 'DEFAULT', `${label}: legacy DEFAULT at ${at.join('.')}`);
      assert.ok(!seen.has(name.toLowerCase()), `${label}: case collision at ${at.join('.')}`);
      seen.add(name.toLowerCase());
      if (isToken(child)) {
        for (const k of Object.keys(child)) {
          assert.ok(k.startsWith('$'), `${label}: non-$ property ${k} on token ${at.join('.')}`);
        }
        const type = child.$type ?? inheritedType;
        assert.ok(Object.hasOwn(RULES, type), `${label}: invalid/missing type "${type}" on ${at.join('.')}`);
        if (typeof child.$value === 'string') {
          assert.ok(!REF.test(child.$value), `${label}: unresolved ref ${child.$value} on ${at.join('.')}`);
        }
        assert.ok(RULES[type](child.$value), `${label}: invalid ${type} value on ${at.join('.')}`);
        seenGlobal.push(at.join('.'));
      } else if (isObj(child)) {
        walk(child, child.$type ?? inheritedType, at);
      } else {
        assert.fail(`${label}: non-token non-group member at ${at.join('.')}`);
      }
    }
  }
  walk(doc, doc.$type, []);
  return seenGlobal;
}

test('renderTokens and writeTokens emit the 5 DTCG 2025.10 files and omit json/dark.json and json/light.json', async (t) => {
  const seed = readSeed(SEEDS[0][1]);
  const artifacts = await renderTokens({ seed, alias, platforms: ['web'] });
  const jsonPaths = artifacts.map((f) => f.path).filter((p) => p.startsWith('json/')).sort();
  assert.deepEqual(jsonPaths, EXPECTED_JSON_FILES);
  assert.ok(!artifacts.some((f) => f.path === 'json/dark.json' || f.path === 'json/light.json'));

  const out = await fs.mkdtemp(path.join(os.tmpdir(), 'ww-dtcg-export-'));
  t.after(() => fs.rm(out, { recursive: true, force: true }));
  const result = await writeTokens({ seed, alias, out, platforms: ['web'] });
  for (const rel of EXPECTED_JSON_FILES) await fs.access(path.join(out, rel));
  await assert.rejects(fs.access(path.join(out, 'json/dark.json')), { code: 'ENOENT' });
  await assert.rejects(fs.access(path.join(out, 'json/light.json')), { code: 'ENOENT' });
  assert.ok(result.files.includes('json/werewolf.resolver.json'));
});

for (const [seedName, seedPath] of SEEDS) {
  test(`${seedName}: all 4 .tokens.json files conform to DTCG 2025.10 and resolve all 4 modifier permutations`, async (t) => {
    const seed = readSeed(seedPath);
    const files = dtcgExportFiles({ seed, alias });
    assert.deepEqual(
      Object.keys(files).sort(),
      ['base.tokens.json', 'dark.tokens.json', 'light.tokens.json', 'touch.tokens.json', 'werewolf.resolver.json'],
    );
    for (const [name, content] of Object.entries(files)) {
      assert.ok(!content.includes('_derived'), `${seedName}/${name} leaked _derived`);
      assert.ok(!/"\$value":\s*"\{[^}]+\}"/.test(content), `${seedName}/${name} contains unresolved reference`);
      assert.ok(!content.includes('\u2014'), `${seedName}/${name} contains em dash`);
    }

    const base = JSON.parse(files['base.tokens.json']);
    const light = JSON.parse(files['light.tokens.json']);
    const dark = JSON.parse(files['dark.tokens.json']);
    const touch = JSON.parse(files['touch.tokens.json']);
    const resolver = JSON.parse(files['werewolf.resolver.json']);

    const baseTokens = validateDtcgDoc(base, `${seedName}/base`);
    const lightTokens = validateDtcgDoc(light, `${seedName}/light`);
    const darkTokens = validateDtcgDoc(dark, `${seedName}/dark`);
    const touchTokens = validateDtcgDoc(touch, `${seedName}/touch`);

    assert.equal(baseTokens.length + lightTokens.length, 292);
    assert.deepEqual(lightTokens, darkTokens);
    assert.deepEqual(
      touchTokens.sort(),
      ['font.size.input', 'size.element.lg', 'size.element.md', 'size.element.xl', 'size.target.min'],
    );

    // Group $type inheritance and $root / $description / chart preservation
    assert.equal(light.color.$type, 'color');
    assert.equal(light.shadow.$type, 'shadow');
    assert.equal(base.spacing.$type, 'dimension');
    assert.ok('$value' in light.color.border.$root && !('DEFAULT' in light.color.border));
    assert.ok('$value' in light.color.accent.$root && !('DEFAULT' in light.color.accent));
    assert.equal(light.color.accent.$root.$description, alias.color.accent.$root.$description);
    assert.equal(light.color.border.control.$description, alias.color.border.control.$description);
    assert.equal(light.color.chart.$description, alias.color.chart.$description);
    const hues = chartOrderFromAlias(alias);
    hues.forEach((hue, i) => {
      assert.deepEqual(light.color.chart[String(i + 1)].$value, light.color[hue].$value);
      assert.deepEqual(dark.color.chart[String(i + 1)].$value, dark.color[hue].$value);
    });

    // Touch override values and descriptions
    const expectedTouch = deriveTouchOverrides();
    assert.deepEqual(touch.size.element.md.$value, { value: parseFloat(expectedTouch['size-element-md']), unit: 'px' });
    assert.deepEqual(touch.size.element.lg.$value, { value: parseFloat(expectedTouch['size-element-lg']), unit: 'px' });
    assert.deepEqual(touch.size.element.xl.$value, { value: parseFloat(expectedTouch['size-element-xl']), unit: 'px' });
    assert.deepEqual(touch.size.target.min.$value, { value: parseFloat(expectedTouch['size-target-min']), unit: 'px' });
    assert.deepEqual(touch.font.size.input.$value, { value: parseFloat(expectedTouch['font-size-input']), unit: 'px' });
    for (const tok of [touch.size.element.md, touch.size.element.lg, touch.size.element.xl, touch.size.target.min, touch.font.size.input]) {
      assert.equal(typeof tok.$description, 'string');
      assert.ok(tok.$description.length > 0);
    }

    // Resolver 2025.10 shape
    assert.equal(resolver.$schema, 'https://www.designtokens.org/schemas/2025.10/resolver.json');
    assert.equal(resolver.version, '2025.10');
    assert.deepEqual(resolver.sets, { base: { sources: [{ $ref: './base.tokens.json' }] } });
    assert.deepEqual(resolver.modifiers.theme.contexts, {
      light: [{ $ref: './light.tokens.json' }],
      dark: [{ $ref: './dark.tokens.json' }],
    });
    assert.equal(resolver.modifiers.theme.default, 'dark');
    assert.deepEqual(resolver.modifiers.input.contexts, {
      mouse: [],
      touch: [{ $ref: './touch.tokens.json' }],
    });
    assert.equal(resolver.modifiers.input.default, 'mouse');
    assert.deepEqual(resolver.resolutionOrder, [
      { $ref: '#/sets/base' },
      { $ref: '#/modifiers/theme' },
      { $ref: '#/modifiers/input' },
    ]);

    // All 4 modifier permutations match resolveTheme (+ touch overrides) across all 292 tokens
    const theme = resolveTheme(seed, alias);
    const out = await fs.mkdtemp(path.join(os.tmpdir(), 'ww-dtcg-read-'));
    t.after(() => fs.rm(out, { recursive: true, force: true }));
    await writeTokens({ seed, alias, out, platforms: ['web'] });

    for (const mode of ['light', 'dark']) {
      for (const input of ['mouse', 'touch']) {
        const tree = resolveDtcgExport(resolver, files, { theme: mode, input });
        const css = dtcgTokensToCss(tree);
        const expected = input === 'touch' ? { ...theme[mode], ...expectedTouch } : theme[mode];
        assert.deepEqual(css, expected, `${seedName} ${mode}+${input}`);
        assert.equal(Object.keys(css).length, 292);
        assert.deepEqual(dtcgChartPalette(tree), hues.map((_, i) => `color-chart-${i + 1}`));

        const built = await readBuiltTokens(path.join(out, 'json'), { theme: mode, input });
        assert.deepEqual(built.tokens, expected);
        assert.deepEqual(built.chartPalette, hues.map((_, i) => `color-chart-${i + 1}`));
      }
    }
  });
}

test('resolver default follows colorMode and invalid modifier inputs throw', () => {
  const seed = readSeed(SEEDS[0][1]);
  assert.equal(JSON.parse(dtcgExportFiles({ seed, alias, colorMode: 'light' })['werewolf.resolver.json']).modifiers.theme.default, 'light');
  assert.equal(JSON.parse(dtcgExportFiles({ seed, alias, colorMode: 'system' })['werewolf.resolver.json']).modifiers.theme.default, 'light');

  const files = dtcgExportFiles({ seed, alias });
  const resolver = JSON.parse(files['werewolf.resolver.json']);
  for (const bad of [null, [], 'dark', { unknown: 'dark' }, { theme: 'sepia' }, { theme: 123 }, { input: null }]) {
    assert.throws(() => resolveDtcgExport(resolver, files, bad), TypeError);
  }
});

test('src/read.mjs exports readBuiltTokens without importing write, build, style-dictionary, or culori', async () => {
  const readPath = path.join(ROOT, 'packages/tokens/src/read.mjs');
  const src = await fs.readFile(readPath, 'utf8');
  for (const forbidden of ['./write.mjs', './build.mjs', 'style-dictionary', 'culori']) {
    assert.ok(!src.includes(forbidden), `src/read.mjs must not import ${forbidden}`);
  }
  const mod = await import('../src/read.mjs');
  assert.equal(typeof mod.readBuiltTokens, 'function');
});
