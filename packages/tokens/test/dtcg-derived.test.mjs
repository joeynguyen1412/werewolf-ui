import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readSeed } from '../src/build.mjs';
import { derivedTokens, deriveColors, deriveScales, deriveShadows, radiusScale, toCssDerived } from '../src/derive.mjs';
import { resolveTheme } from '../src/resolve.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const alias = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/alias.json'), 'utf8'));
const SEEDS = [
  ['default', path.join(ROOT, 'tokens/seed.json')],
  ['violet', path.join(ROOT, 'tokens/fixtures/seed.violet.json')],
  ['ember', path.join(ROOT, 'tokens/fixtures/seed.ember.json')],
];

const VALID_TYPES = new Set([
  'color', 'dimension', 'fontFamily', 'fontWeight', 'duration', 'cubicBezier', 'number', 'shadow',
]);

function walkTokens(tree, fn, pathParts = []) {
  if (tree && typeof tree === 'object' && '$value' in tree) return fn(tree, pathParts);
  for (const [k, v] of Object.entries(tree ?? {})) {
    if ((!k.startsWith('$') || k === '$root') && v && typeof v === 'object') {
      walkTokens(v, fn, [...pathParts, k]);
    }
  }
}

function assertDtcgColor(val, label) {
  assert.equal(typeof val, 'object', label);
  assert.ok(val !== null && !Array.isArray(val), label);
  assert.equal(val.colorSpace, 'srgb', label);
  assert.ok(Array.isArray(val.components) && val.components.length === 3, label);
  for (const c of val.components) {
    assert.equal(typeof c, 'number', label);
    assert.ok(Number.isFinite(c) && c >= 0 && c <= 1, `${label}: component ${c} out of [0, 1]`);
  }
  assert.match(val.hex, /^#[0-9a-f]{6}$/, `${label}: invalid 6-digit hex ${val.hex}`);
  if ('alpha' in val) {
    assert.equal(typeof val.alpha, 'number', label);
    assert.ok(Number.isFinite(val.alpha) && val.alpha >= 0 && val.alpha < 1, `${label}: alpha ${val.alpha} out of [0, 1)`);
  }
  const allowed = new Set(['colorSpace', 'components', 'hex', 'alpha']);
  for (const k of Object.keys(val)) assert.ok(allowed.has(k), `${label}: unexpected key ${k}`);
}

function assertDtcgDimension(val, label) {
  assert.equal(typeof val, 'object', label);
  assert.ok(val !== null && !Array.isArray(val), label);
  assert.equal(typeof val.value, 'number', label);
  assert.ok(Number.isFinite(val.value), label);
  assert.ok(val.unit === 'px' || val.unit === 'rem', `${label}: invalid unit ${val.unit}`);
}

function assertDtcgDuration(val, label) {
  assert.equal(typeof val, 'object', label);
  assert.ok(val !== null && !Array.isArray(val), label);
  assert.equal(typeof val.value, 'number', label);
  assert.ok(Number.isFinite(val.value), label);
  assert.ok(val.unit === 'ms' || val.unit === 's', `${label}: invalid unit ${val.unit}`);
}

function assertDtcgShadowLayer(layer, label) {
  assert.equal(typeof layer, 'object', label);
  assert.ok(layer !== null && !Array.isArray(layer), label);
  assertDtcgColor(layer.color, `${label}.color`);
  for (const field of ['offsetX', 'offsetY', 'blur', 'spread']) {
    assertDtcgDimension(layer[field], `${label}.${field}`);
  }
  if ('inset' in layer) assert.equal(typeof layer.inset, 'boolean', `${label}.inset`);
}

function assertValidDtcgToken(type, val, label) {
  assert.ok(VALID_TYPES.has(type), `${label}: unsupported $type ${type}`);
  switch (type) {
    case 'color':
      assertDtcgColor(val, label);
      break;
    case 'dimension':
      assertDtcgDimension(val, label);
      break;
    case 'duration':
      assertDtcgDuration(val, label);
      break;
    case 'shadow':
      if (Array.isArray(val)) {
        assert.ok(val.length > 0, label);
        val.forEach((layer, i) => assertDtcgShadowLayer(layer, `${label}[${i}]`));
      } else {
        assertDtcgShadowLayer(val, label);
      }
      break;
    case 'cubicBezier':
      assert.ok(Array.isArray(val) && val.length === 4, label);
      for (const n of val) assert.ok(typeof n === 'number' && Number.isFinite(n), label);
      assert.ok(val[0] >= 0 && val[0] <= 1 && val[2] >= 0 && val[2] <= 1, `${label}: x1/x2 out of [0, 1]`);
      break;
    case 'fontFamily':
      assert.ok(
        (typeof val === 'string' && val.length > 0) ||
        (Array.isArray(val) && val.length > 0 && val.every((s) => typeof s === 'string' && s.length > 0)),
        label,
      );
      break;
    case 'fontWeight':
      assert.ok(typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 1000, label);
      break;
    case 'number':
      assert.ok(typeof val === 'number' && Number.isFinite(val), label);
      break;
  }
}

function resolveRef(tree, token, seen = []) {
  const v = token.$value;
  const m = typeof v === 'string' ? /^\{([^}]+)\}$/.exec(v) : null;
  if (!m) return { $type: token.$type, $value: v };
  assert.ok(!seen.includes(m[1]), `circular ref ${m[1]}`);
  let node = tree;
  for (const k of m[1].split('.')) node = node?.[k];
  assert.ok(node && typeof node === 'object' && '$value' in node, `missing ref ${m[1]}`);
  const target = resolveRef(tree, node, [...seen, m[1]]);
  return { $type: target.$type, $value: target.$value };
}

for (const [seedName, seedPath] of SEEDS) {
  const seed = readSeed(seedPath);
  for (const mode of ['light', 'dark']) {
    test(`${seedName} (${mode}): derivedTokens produces valid DTCG 2025.10 objects for all 283 _derived and 292 alias tokens`, () => {
      const derived = derivedTokens(seed, mode);
      let derivedCount = 0;
      walkTokens(derived._derived, (token, p) => {
        derivedCount++;
        const name = p.join('.');
        assertValidDtcgToken(token.$type, token.$value, `${seedName}.${mode}._derived.${name}`);
      });
      assert.equal(derivedCount, 283, `${seedName}.${mode} _derived token count`);

      const scales = deriveScales(seed);
      for (const [step, expectedCss] of Object.entries(scales['letter-spacing'])) {
        const tok = derived._derived['letter-spacing'][step];
        assert.equal(tok.$type, 'number');
        assert.equal(tok.$value, parseFloat(expectedCss));
        assert.deepEqual(tok.$extensions?.['dev.werewolf-ui'], { unit: 'em', css: expectedCss });
      }

      for (const edge of ['top', 'right', 'bottom', 'left']) {
        const tok = derived._derived.spacing[`safe-${edge}`];
        assert.equal(tok.$type, 'dimension');
        assert.deepEqual(tok.$value, { value: 0, unit: 'px' });
        assert.deepEqual(tok.$extensions?.['dev.werewolf-ui'], {
          css: `env(safe-area-inset-${edge}, 0px)`,
        });
      }

      const spring = derived._derived.ease.spring;
      assert.equal(spring.$type, 'cubicBezier');
      assertValidDtcgToken('cubicBezier', spring.$value, `${seedName}.${mode}.ease.spring`);
      assert.equal(typeof spring.$extensions?.['dev.werewolf-ui']?.css, 'string');
      assert.match(spring.$extensions['dev.werewolf-ui'].css, /^linear\(.+\)$/);

      const tree = { ...alias, ...derived };
      let aliasCount = 0;
      walkTokens(alias, (token, p) => {
        aliasCount++;
        const name = p.join('.');
        const resolved = resolveRef(tree, token);
        assert.equal(token.$type, resolved.$type, `${seedName}.${mode} alias ${name} $type mismatch`);
        assertValidDtcgToken(resolved.$type, resolved.$value, `${seedName}.${mode}.alias.${name}`);
      });
      assert.equal(aliasCount, 292, `${seedName}.${mode} alias token count`);
    });

    test(`${seedName} (${mode}): toCssDerived restores exact legacy CSS/shadow values without mutating input`, () => {
      const derived = derivedTokens(seed, mode);
      const before = structuredClone(derived);
      const cssDerived = toCssDerived(derived);
      assert.deepEqual(derived, before, 'toCssDerived must not mutate input');

      const expectedLegacy = {
        ...deriveColors(seed, mode),
        ...deriveScales(seed),
        shadow: deriveShadows(mode),
      };
      // Check every leaf in cssDerived._derived matches the legacy primitive value (with theme accent for shadow glow).
      const colors = deriveColors(seed, mode);
      expectedLegacy.shadow = deriveShadows(mode, {
        accent: { hex: colors.accent.solid },
        'accent-hot': { hex: colors.accent.hot },
      });

      walkTokens(cssDerived._derived, (token, p) => {
        let expected = expectedLegacy;
        for (const k of p) expected = expected[k];
        assert.deepEqual(token.$value, expected, `${seedName}.${mode} ${p.join('.')}`);
      });
    });
  }
}

test('toCssDerived round-trips all 0..255 sRGB channel values and 0..254 alpha values', () => {
  const round4 = (n) => Number(n.toFixed(4));
  const hexByte = (n) => n.toString(16).padStart(2, '0');
  for (let i = 0; i < 256; i++) {
    const g = (i * 7) % 256;
    const b = (i * 13) % 256;
    const rgbHex = `#${hexByte(i)}${hexByte(g)}${hexByte(b)}`;
    const opaque = toCssDerived({
      _derived: {
        c: {
          $type: 'color',
          $value: {
            colorSpace: 'srgb',
            components: [round4(i / 255), round4(g / 255), round4(b / 255)],
            hex: rgbHex,
          },
        },
      },
    });
    assert.equal(opaque._derived.c.$value, rgbHex);

    if (i < 255) {
      const translucent = toCssDerived({
        _derived: {
          c: {
            $type: 'color',
            $value: {
              colorSpace: 'srgb',
              components: [round4(i / 255), round4(g / 255), round4(b / 255)],
              hex: rgbHex,
              alpha: round4(i / 255),
            },
          },
        },
      });
      assert.equal(translucent._derived.c.$value, `${rgbHex}${hexByte(i)}`);
    }
  }
});

test('ease.spring cubicBezier fallback stays within 6% of the linear() spring curve', () => {
  const derived = derivedTokens(readSeed(SEEDS[0][1]), 'dark');
  const spring = derived._derived.ease.spring;
  const [x1, y1, x2, y2] = spring.$value;
  const inner = spring.$extensions['dev.werewolf-ui'].css.match(/^linear\((.*)\)$/)[1];
  const stops = inner.split(',').map((part, idx, arr) => {
    const tokens = part.trim().split(/\s+/);
    const y = Number(tokens[0]);
    const t = tokens[1] ? parseFloat(tokens[1]) / 100 : (idx === arr.length - 1 ? 1 : 0);
    return { t, y };
  });
  const evalLinear = (t) => {
    if (t <= 0) return stops[0].y;
    if (t >= 1) return stops.at(-1).y;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      if (t <= b.t) {
        if (b.t === a.t) return b.y;
        return a.y + ((t - a.t) / (b.t - a.t)) * (b.y - a.y);
      }
    }
    return stops.at(-1).y;
  };
  const bezier = (u, p1, p2) => 3 * (1 - u) ** 2 * u * p1 + 3 * (1 - u) * u ** 2 * p2 + u ** 3;
  const evalBezier = (t) => {
    let lo = 0, hi = 1;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (bezier(mid, x1, x2) < t) lo = mid;
      else hi = mid;
    }
    return bezier((lo + hi) / 2, y1, y2);
  };
  const sampleTs = [...stops.map((s) => s.t), ...Array.from({ length: 101 }, (_, i) => i / 100)];
  let maxDiff = 0;
  for (const t of sampleTs) {
    maxDiff = Math.max(maxDiff, Math.abs(evalBezier(t) - evalLinear(t)));
  }
  console.log(`# spring max diff: ${(maxDiff * 100).toFixed(2)}%`);
  assert.ok(maxDiff <= 0.06, `spring max diff ${(maxDiff * 100).toFixed(2)}% exceeds 6%`);
});

test('scientific notation measures round-trip through derivedTokens, toCssDerived, and resolveTheme', () => {
  const baseSeed = readSeed(SEEDS[0][1]);
  for (const [radiusBase, expectedValue] of [
    ['0.0000001px', 1e-7],
    ['1000000000000000000000px', 1e21],
  ]) {
    const seed = { ...baseSeed, 'radius-base': radiusBase };
    const derived = derivedTokens(seed, 'dark');
    assert.deepEqual(derived._derived.radius.element.$value, { value: expectedValue, unit: 'px' });
    const cssDerived = toCssDerived(derived);
    const expectedScale = radiusScale(radiusBase);
    assert.equal(cssDerived._derived.radius.element.$value, expectedScale.element);
    for (const [step, val] of Object.entries(expectedScale)) {
      assert.equal(cssDerived._derived.radius[step].$value, val, `${radiusBase} ${step}`);
    }
    const theme = resolveTheme(seed, alias);
    assert.equal(theme.dark['radius-element'], expectedScale.element);
  }
});
