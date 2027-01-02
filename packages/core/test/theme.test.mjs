import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import http from 'node:http';
import https from 'node:https';
import { createCore } from '../src/index.mjs';
import { WerewolfError } from '../src/errors.mjs';
import { build, readSeed } from '../../tokens/src/build.mjs';
import { readBuiltTokens } from '../../tokens/src/read.mjs';
import { formatSeedDocument } from '../../tokens/src/seed.mjs';
import { generateTheme as engineTheme } from '../../tokens/src/theme.mjs';
import { themeFor } from '../../tokens/src/derive.mjs';

const dataUrl = new URL('../data/manifest.json', import.meta.url);
const defaultPath = new URL('../../../tokens/seed.json', import.meta.url);
const violetPath = new URL('../../../tokens/fixtures/seed.violet.json', import.meta.url);
const defaults = readSeed(defaultPath);

test('theme generation returns versioned public tokens, touch overrides and actual engine checks', async () => {
  const core = await createCore({ dataUrl });
  const seed = readSeed(violetPath);
  const result = core.generateTheme({ seed });
  assert.deepEqual(Object.keys(result), ['schemaVersion', 'dataVersion', 'seed', 'colorMode', 'modes', 'touch', 'artifacts', 'checks']);
  assert.equal(result.colorMode, 'light');
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.dataVersion, core.dataVersion);
  assert.deepEqual(result.seed, seed);
  assert.ok(result.modes.dark['color-accent']);
  assert.ok(result.modes.light['color-accent']);
  assert.equal(result.touch['size-element-md'], '36px');
  assert.equal(result.touch['size-target-min'], '44px');
  assert.ok(!JSON.stringify(result).includes('_derived'));
  assert.deepEqual(result.checks, engineTheme(seed).checks);
  assert.ok(result.checks.length > 0);
  assert.ok(result.checks.every(check => check.pass));
  assert.ok(result.checks.some(check => check.metric === 'apca'));
  assert.ok(result.checks.some(check => check.metric === 'wcag'));
});

test('missing choices inherit the packaged seed, including a supplied package default', async t => {
  const core = await createCore({ dataUrl });
  assert.deepEqual(core.generateTheme({ seed: {} }).seed, defaults);
  assert.deepEqual(core.generateTheme({ seed: { accent: '#ABC' } }).seed, { ...defaults, accent: '#ABC' });
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-theme-data-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const manifest = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
  const custom = readSeed(violetPath);
  manifest.tokens.seed = formatSeedDocument(custom, manifest.tokens.seed);
  const customUrl = pathToFileURL(path.join(root, 'manifest.json'));
  await fs.writeFile(customUrl, JSON.stringify(manifest));
  const customCore = await createCore({ dataUrl: customUrl });
  assert.deepEqual(customCore.generateTheme({ seed: {} }).seed, custom);
});

test('strict validation rejects malformed choices with field and allowed shape', async () => {
  const core = await createCore({ dataUrl });
  const cases = [
    ['seed', null], ['seed', undefined], ['seed', []], ['seed', '#111111'], ['seed', new Date()],
    ['seed', Object.create({ accent: '#111111' })],
    ...['red', '#12', '#abcd', '#12345678', ' #123', '#abc\n', '#123456\n', '#xyz', 123, null, undefined].map(accent => ['accent', { accent }]),
    ...[-0.01, 1.01, NaN, Infinity, -Infinity, '0.25', null, undefined, true].map(value => ['gray-tint', { 'gray-tint': value }]),
    ...['8', '8em', '8pxjunk', '-1px', 'Infinitypx', 'NaNpx', '', 'Default', 'toString', 8, null, undefined,
      '0.0000001px', '1000000000000000000000px', `${'9'.repeat(400)}px`].map(value => ['radius-base', { 'radius-base': value }]),
    ['density', { density: 'compact' }], ['density', { density: undefined }],
    ['grayTint', { grayTint: 0.25 }], ['extra', { extra: true }],
  ];
  for (const [field, seed] of cases) {
    assert.throws(() => core.generateTheme({ seed }), error => {
      assert.ok(error instanceof WerewolfError);
      assert.equal(error.code, 'WW_SEED', `${field}: ${String(seed)}`);
      assert.equal(error.exitCode, 2);
      assert.equal(error.details.field, field);
      assert.equal(typeof error.details.shape, 'string');
      assert.ok(error.details.shape.length > 0);
      assert.match(error.message, new RegExp(field));
      return true;
    });
  }
  assert.throws(() => core.generateTheme({ seed: null }), /seed must be a plain object/);
  assert.throws(() => core.generateTheme({ seed: { extra: true } }), /Unknown seed field.*extra.*accent.*gray-tint.*radius-base/);
});

test('validation accepts tint boundaries, radius presets and finite non-negative px dimensions', async () => {
  const { validateSeed } = await import('../src/theme.mjs');
  for (const accent of ['#000', '#fff', '#ABC', '#111111', '#abcdef', '#ABCDEF']) {
    assert.equal(validateSeed({ accent }, defaults).accent, accent);
  }
  for (const tint of [0, 1, 0.25]) assert.equal(validateSeed({ 'gray-tint': tint }, defaults)['gray-tint'], tint);
  for (const radius of ['sharp', 'default', 'round', 'pill', '0px', '0.5px', '.5px', '8px', '9999px']) {
    assert.equal(validateSeed({ 'radius-base': radius }, defaults)['radius-base'], radius);
  }
  const input = Object.freeze(Object.assign(Object.create(null), { accent: '#abc' }));
  assert.deepEqual(validateSeed(input, Object.freeze(defaults)), { ...defaults, accent: '#abc' });
});

test('radius-base errors name the four presets, square to round', async () => {
  const core = await createCore({ dataUrl });
  for (const value of ['rounded', 'Round', 'square']) {
    assert.throws(() => core.generateTheme({ seed: { 'radius-base': value } }), error => {
      assert.equal(error.code, 'WW_SEED');
      assert.equal(error.details.shape, 'sharp, default, round, pill, or a finite non-negative px string');
      return true;
    });
  }
});

for (const [name, seedPath] of [['default', defaultPath], ['violet', violetPath]]) {
  test(`${name} stylesheet and mode JSON match the existing build byte for byte`, async t => {
    const core = await createCore({ dataUrl });
    for (const colorMode of ['light', 'dark', 'system']) {
      const out = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-theme-build-'));
      t.after(() => fs.rm(out, { recursive: true, force: true }));
      await build({ seedPath, out, colorMode });
      const result = core.generateTheme({ seed: readSeed(seedPath), colorMode });
      assert.deepEqual(result.artifacts, [{ path: 'web/tailwind.css', content: await fs.readFile(path.join(out, 'web/tailwind.css'), 'utf8') }], colorMode);
      for (const mode of ['dark', 'light']) {
        const built = readBuiltTokens(path.join(out, 'json'), { theme: mode });
        assert.deepEqual(result.modes[mode], built.tokens);
      }
    }
  });
}

test('caller mutations and a second seed cannot change earlier results or packaged defaults', async () => {
  const core = await createCore({ dataUrl });
  const seed = { ...defaults };
  const first = core.generateTheme({ seed });
  const snapshot = structuredClone(first);
  seed.accent = '#7c5cff';
  const second = core.generateTheme({ seed });
  second.modes.dark['color-accent'] = 'changed';
  second.touch['size-target-min'] = 'changed';
  second.checks[0].pass = false;
  second.artifacts[0].content = 'changed';
  second.seed.accent = '#fff';
  assert.deepEqual(first, snapshot);
  first.checks[0].pass = false;
  first.modes.dark['color-accent'] = 'changed';
  assert.deepEqual(core.generateTheme({ seed: {} }), snapshot);
  assert.ok(core.generateTheme({ seed: { accent: '#7c5cff' } }).checks.every(check => check.pass));
  assert.deepEqual((await createCore({ dataUrl })).generateTheme({ seed: {} }), snapshot);
});

test('WerewolfError adds optional details while preserving existing options and callers', () => {
  const cause = new Error('original');
  const details = { field: 'accent', shape: 'hex' };
  const error = new WerewolfError('WW_SEED', 'Invalid accent.', { cause, details, exitCode: 2 });
  assert.equal(error.cause, cause);
  assert.deepEqual(error.details, details);
  assert.equal(error.exitCode, 2);
  assert.equal(new WerewolfError('WW_ASSETS', 'Missing assets.').exitCode, 1);
});

test('generation performs no filesystem or network calls after package loading', async t => {
  const core = await createCore({ dataUrl });
  const forbidden = () => assert.fail('Theme generation must not perform I/O.');
  for (const method of ['readFile', 'writeFile', 'mkdir', 'open', 'rename', 'rm']) t.mock.method(fs, method, forbidden);
  t.mock.method(globalThis, 'fetch', forbidden);
  for (const module of [http, https]) {
    t.mock.method(module, 'request', forbidden);
    t.mock.method(module, 'get', forbidden);
  }
  const first = core.generateTheme({ seed: Object.freeze({ accent: '#123abc' }) });
  assert.deepEqual(core.generateTheme({ seed: { accent: '#123abc' } }), first);
});

test('engine contrast failures still reject generation instead of returning artifacts', async t => {
  const core = await createCore({ dataUrl });
  const cached = themeFor(defaults);
  const check = cached.checks[0];
  const original = { ...check };
  t.after(() => Object.assign(check, original));
  check.pass = false;
  check.value = 0;
  assert.throws(() => core.generateTheme({ seed: {} }), /theme generator: 1 contrast\/gamut check\(s\) failed/);
});
