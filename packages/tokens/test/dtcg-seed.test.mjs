import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { RADIUS_PRESETS, RADIUS_PRESET_NAMES } from '../src/radius.mjs';
import { formatSeedDocument, formatSeedToken, parseSeedDocument } from '../src/seed.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const readJson = async (rel) => JSON.parse(await fs.readFile(path.join(ROOT, rel), 'utf8'));

function assertDtcgSeedDoc(doc, expectedChoices) {
  assert.equal(typeof doc, 'object');
  assert.ok(doc !== null && !Array.isArray(doc));
  assert.equal(typeof doc.seed, 'object');

  const { accent, 'gray-tint': grayTint, 'radius-base': radiusBase } = doc.seed;
  assert.equal(accent.$type, 'color');
  assert.equal(accent.$value.colorSpace, 'srgb');
  assert.equal(accent.$value.components.length, 3);
  for (const c of accent.$value.components) {
    assert.equal(typeof c, 'number');
    assert.ok(Number.isFinite(c) && c >= 0 && c <= 1);
  }
  assert.match(accent.$value.hex, /^#[0-9a-f]{6}$/);
  if ('alpha' in accent.$value) assert.equal(accent.$value.alpha, 1);

  assert.equal(grayTint.$type, 'number');
  assert.equal(typeof grayTint.$value, 'number');
  assert.ok(grayTint.$value >= 0 && grayTint.$value <= 1);

  assert.equal(radiusBase.$type, 'dimension');
  assert.equal(typeof radiusBase.$value.value, 'number');
  assert.ok(Number.isFinite(radiusBase.$value.value) && radiusBase.$value.value >= 0);
  assert.equal(radiusBase.$value.unit, 'px');

  assert.deepEqual(parseSeedDocument(doc), expectedChoices);
}

test('seed.mjs imports only ./radius.mjs and no node: modules', async () => {
  const src = await fs.readFile(path.join(ROOT, 'packages/tokens/src/seed.mjs'), 'utf8');
  assert.ok(!/from ['"]node:/.test(src));
  assert.ok(!src.includes('culori'));
  assert.ok(!src.includes('derive.mjs'));
});

test('repository seed files conform to Design Tokens 2025.10 and parse cleanly', async () => {
  assertDtcgSeedDoc(await readJson('tokens/seed.json'), {
    accent: '#111111',
    'gray-tint': 0,
    'radius-base': 'default',
  });
  assertDtcgSeedDoc(await readJson('tokens/fixtures/seed.violet.json'), {
    accent: '#7c5cff',
    'gray-tint': 0.25,
    'radius-base': '8px',
  });
  assertDtcgSeedDoc(await readJson('tokens/fixtures/seed.ember.json'), {
    accent: '#ee6f2d',
    'gray-tint': 0,
    'radius-base': 'round',
  });
});

test('parseSeedDocument rejects legacy strings, mismatched hex/components, bad alpha, bad presets, density, and unknown fields', async () => {
  const valid = await readJson('tokens/seed.json');

  const clone = (mutate) => {
    const copy = structuredClone(valid);
    mutate(copy);
    return copy;
  };

  // Legacy hex string
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value = '#111111'; })));
  // Missing hex
  assert.throws(() => parseSeedDocument(clone((d) => { delete d.seed.accent.$value.hex; })));
  // Non-6-digit hex
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value.hex = '#111'; })));
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value.hex = '#111111ff'; })));
  // Non-srgb colorSpace
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value.colorSpace = 'oklch'; })));
  // Out-of-range components
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value.components = [1.1, 0, 0]; })));
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value.components = [-0.01, 0, 0]; })));
  // Mismatched hex vs Math.round(c * 255)
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value.hex = '#121111'; })));
  // alpha < 1
  assert.throws(() => parseSeedDocument(clone((d) => { d.seed.accent.$value.alpha = 0.5; })));
  // Legacy $type: "string" on radius-base
  assert.throws(() => parseSeedDocument(clone((d) => {
    d.seed['radius-base'] = { $type: 'string', $value: 'default' };
  })));
  // String "8px" on radius-base
  assert.throws(() => parseSeedDocument(clone((d) => {
    d.seed['radius-base'] = { $type: 'dimension', $value: '8px' };
  })));
  // Mismatched preset vs $value.value
  assert.throws(() => parseSeedDocument(clone((d) => {
    d.seed['radius-base'].$value.value = 8;
  })));
  // Unknown preset
  assert.throws(() => parseSeedDocument(clone((d) => {
    d.seed['radius-base'].$extensions['dev.werewolf-ui'].preset = 'soft';
  })));
  // Density rejected with removal message
  assert.throws(
    () => parseSeedDocument(clone((d) => { d.seed.density = { $type: 'string', $value: 'compact' }; })),
    /seed\.density was removed/,
  );
  // Unknown field
  assert.throws(() => parseSeedDocument(clone((d) => {
    d.seed.unknown = { $type: 'number', $value: 1 };
  })));
});

test('formatSeedToken and formatSeedDocument round-trip presets, px values, 3- and 6-digit hex, and drop preset on switch to px', async () => {
  const template = await readJson('tokens/seed.json');

  for (const preset of RADIUS_PRESET_NAMES) {
    const doc = formatSeedDocument({ accent: '#7c5cff', 'gray-tint': 0.5, 'radius-base': preset }, template);
    assert.equal(doc.seed['radius-base'].$type, 'dimension');
    assert.deepEqual(doc.seed['radius-base'].$value, { value: RADIUS_PRESETS[preset].element, unit: 'px' });
    assert.equal(doc.seed['radius-base'].$extensions['dev.werewolf-ui'].preset, preset);
    assert.deepEqual(parseSeedDocument(doc), { accent: '#7c5cff', 'gray-tint': 0.5, 'radius-base': preset });
  }

  for (const px of ['6px', '8px', '0px']) {
    const tok = formatSeedToken('radius-base', px, template.seed['radius-base']);
    assert.equal(tok.$type, 'dimension');
    assert.deepEqual(tok.$value, { value: parseFloat(px), unit: 'px' });
    assert.equal(tok.$extensions, undefined);
    assert.equal(tok.$description, template.seed['radius-base'].$description);

    const doc = formatSeedDocument({ accent: '#abc', 'gray-tint': 0, 'radius-base': px }, template);
    assert.deepEqual(parseSeedDocument(doc), { accent: '#aabbcc', 'gray-tint': 0, 'radius-base': px });
  }

  // 3- and 6-digit hex formatting
  const shortHex = formatSeedToken('accent', '#0f8');
  assert.equal(shortHex.$value.hex, '#00ff88');
  assert.deepEqual(shortHex.$value.components, [0, 1, 0.5333]);
  const fullHex = formatSeedToken('accent', '#7C5CFF');
  assert.equal(fullHex.$value.hex, '#7c5cff');
  assert.deepEqual(fullHex.$value.components, [0.4863, 0.3608, 1]);
});

test('parseSeedDocument supports ignoreFields for targeted seed repair and gives actionable error messages', async () => {
  const valid = await readJson('tokens/seed.json');
  const brokenRadius = structuredClone(valid);
  brokenRadius.seed['radius-base'].$value.value = 6;

  assert.throws(
    () => parseSeedDocument(brokenRadius),
    /preset|remove/i,
  );
  assert.deepEqual(
    parseSeedDocument(brokenRadius, { ignoreFields: ['radius-base'] }),
    { accent: '#111111', 'gray-tint': 0 },
  );

  // Still rejects other broken fields even when radius-base is ignored
  const brokenAccentToo = structuredClone(brokenRadius);
  brokenAccentToo.seed.accent.$value = '#111111';
  assert.throws(
    () => parseSeedDocument(brokenAccentToo, { ignoreFields: ['radius-base'] }),
    /npx werewolf-ui theme|colorSpace/i,
  );

  const brokenTintToo = structuredClone(brokenRadius);
  brokenTintToo.seed['gray-tint'].$value = 2;
  assert.throws(
    () => parseSeedDocument(brokenTintToo, { ignoreFields: ['radius-base'] }),
    /gray-tint/,
  );
});

test('scientific notation px values are rejected by both formatSeedToken and parseSeedDocument', async () => {
  const valid = await readJson('tokens/seed.json');
  for (const px of ['0.0000001px', '1000000000000000000000px']) {
    assert.throws(
      () => formatSeedToken('radius-base', px),
      /scientific|exponential|decimal/i,
    );
  }
  for (const num of [1e-7, 1e21]) {
    const doc = structuredClone(valid);
    doc.seed['radius-base'] = { $type: 'dimension', $value: { value: num, unit: 'px' } };
    assert.throws(
      () => parseSeedDocument(doc),
      /scientific|exponential|decimal/i,
    );
  }
});

test('formatSeedToken preserves $deprecated and unrelated token metadata while dropping preset when switching to px', async () => {
  const template = await readJson('tokens/seed.json');
  const accentFormatted = formatSeedToken('accent', '#7c5cff', {
    ...template.seed.accent,
    $deprecated: false,
  });
  assert.equal(accentFormatted.$deprecated, false);
  assert.equal(accentFormatted.$value.hex, '#7c5cff');

  const radiusFormatted = formatSeedToken('radius-base', '6px', {
    ...template.seed['radius-base'],
    $deprecated: false,
  });
  assert.equal(radiusFormatted.$deprecated, false);
  assert.deepEqual(radiusFormatted.$value, { value: 6, unit: 'px' });
  assert.equal(radiusFormatted.$extensions, undefined);
});
