import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import Ajv from 'ajv/dist/2020.js';
import { resolveTheme } from '@werewolf-ui/tokens/resolve';
import { readSeed } from '@werewolf-ui/tokens/build';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { generateLogoDataFiles, parseColorArgb, flattenSvg } from '../scripts/build-logo-data.mjs';

const ROOT = new URL('../../../', import.meta.url);
const RUNTIME = new URL('../src/native/runtime/', import.meta.url);
const readText = (url) => fs.readFile(url, 'utf8');
const readJson = async (url) => JSON.parse(await readText(url));

const schema = await readJson(new URL('components/spec.schema.json', ROOT));
const validateSchema = new Ajv({ strict: false }).compile(schema);
const bindingProperties = await readJson(new URL('components/binding-properties.json', ROOT));
const alias = await readJson(new URL('tokens/alias.json', ROOT));
const seed = await readJson(new URL('tokens/seed.json', ROOT));
const choices = Object.fromEntries(Object.entries(seed.seed).map(([k, v]) => [k, v.$value]));
const tokens = { defaults: resolveTheme(readSeed(new URL('tokens/seed.json', ROOT)), alias) };

const logoSpec = await readJson(new URL('components/logo.spec.json', ROOT));
const phoneSpec = await readJson(new URL('components/phone-input.spec.json', ROOT));

const files = {
  iosLogoData: await readText(new URL('ios/WerewolfLogoData.swift', RUNTIME)),
  androidLogoData: await readText(new URL('android/WerewolfLogoData.kt', RUNTIME)),
  iosLogoRuntime: await readText(new URL('ios/WerewolfLogoRuntime.swift', RUNTIME)),
  androidLogoRuntime: await readText(new URL('android/WerewolfLogoRuntime.kt', RUNTIME)),
  iosPhoneRuntime: await readText(new URL('ios/WerewolfPhoneInputRuntime.swift', RUNTIME)),
  androidPhoneRuntime: await readText(new URL('android/WerewolfPhoneInputRuntime.kt', RUNTIME)),
};

const balanced = (code) => {
  const stripped = code.replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\/\/.*$/gm, '');
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const ch of stripped) {
    if ('([{'.includes(ch)) stack.push(ch);
    else if (pairs[ch] && stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
};

test('logo.spec.json and phone-input.spec.json pass schema, checkNativeSpec and resolveSpec', () => {
  for (const spec of [logoSpec, phoneSpec]) {
    assert.equal(validateSchema(spec), true, `${spec.name} schema errors: ${JSON.stringify(validateSchema.errors)}`);
    assert.doesNotThrow(() => checkNativeSpec(spec, { bindingProperties, tokens }), `${spec.name} checkNativeSpec`);
    const ir = resolveSpec(spec, { bindingProperties, tokens });
    assert.equal(ir.name, spec.name);
    assert.deepEqual(
      spec.native.examples.map((e) => e.title),
      spec.examples.map((e) => e.title),
      `${spec.name} native example titles match web`,
    );
  }
  assert.deepEqual(phoneSpec.native.requires, ['logo', 'sheet', 'input']);
});

test('WerewolfLogoData.swift and WerewolfLogoData.kt match build-logo-data.mjs byte-for-byte', () => {
  const { brands, flags, swift, kotlin } = generateLogoDataFiles();
  assert.equal(brands.length, 86);
  assert.equal(flags.length, 68);
  assert.equal(files.iosLogoData, swift, 'WerewolfLogoData.swift out of sync');
  assert.equal(files.androidLogoData, kotlin, 'WerewolfLogoData.kt out of sync');

  for (const code of [files.iosLogoData, files.androidLogoData]) {
    assert.match(code, /flag-icons 7\.6\.0/);
    assert.match(code, /Panayiotis Lipiridis/);
    assert.match(code, /Simple Icons 16\.36\.0/);
  }
});

test('SVG flattener handles CSS named colors, objectBoundingBox gradients, markers, and transforms', () => {
  assert.equal(parseColorArgb('red'), 0xFFFF0000);
  assert.equal(parseColorArgb('white'), 0xFFFFFFFF);
  assert.equal(parseColorArgb('gold'), 0xFFFFD700);
  assert.equal(parseColorArgb('#fff', 0.5), 0x80FFFFFF);
  assert.equal(parseColorArgb('none'), null);

  const obb = flattenSvg(
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff0000"/><stop offset="100%" stop-color="#0000ff"/></linearGradient></defs><rect x="10" y="20" width="100" height="50" fill="url(#g)"/>',
    '0 0 120 80',
  );
  assert.equal(obb.shapes.length, 1);
  assert.equal(obb.shapes[0].fill.kind, 'linear');
  assert.equal(obb.shapes[0].fill.x1, 10);
  assert.equal(obb.shapes[0].fill.y1, 20);
  assert.equal(obb.shapes[0].fill.x2, 110);
  assert.equal(obb.shapes[0].fill.y2, 70);

  const { brands, flags } = generateLogoDataFiles();
  const byBrand = new Map(brands.map((b) => [b.code, b]));
  const byFlag = new Map(flags.map((f) => [f.code, f]));

  assert.equal(byBrand.get('werewolf').color.shapes.length, 35);
  assert.equal(byBrand.get('gemini').color.shapes[0].fill.kind, 'linear');
  assert.equal(byBrand.get('chrome').color.shapes.filter((s) => s.fill?.kind === 'linear').length, 3);
  assert.equal(byBrand.get('instagram').color.shapes.filter((s) => s.fill?.kind === 'radial').length, 4);
  assert.equal((byFlag.get('us').artwork.shapes.at(-1).d.match(/M/g) ?? []).length, 50);
  assert.equal(byFlag.get('kr').artwork.shapes.filter((s) => s.stroke !== null).length, 2);
});

test('WerewolfLogoBrand and WerewolfLogoCountry enums match logo.spec.json and web data 1-to-1', () => {
  const { brands, flags } = generateLogoDataFiles();
  const brandCodes = brands.map((b) => b.code);
  const flagCodes = flags.map((f) => f.code);

  assert.deepEqual(brandCodes, logoSpec.props.name.values);
  assert.deepEqual(flagCodes, logoSpec.props.country.values);

  const swiftBrands = [...files.iosLogoRuntime.match(/enum WerewolfLogoBrand[\s\S]*?public init/)[0].matchAll(/case \w+ = "([^"]+)"/g)].map((m) => m[1]);
  const kotlinBrands = [...files.androidLogoRuntime.match(/enum class WerewolfLogoBrand[\s\S]*?companion object/)[0].matchAll(/\w+\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual(swiftBrands, brandCodes);
  assert.deepEqual(kotlinBrands, flagCodes.length ? brandCodes : []);

  const swiftCountries = [...files.iosLogoRuntime.match(/enum WerewolfLogoCountry[\s\S]*?public init/)[0].matchAll(/case `?(\w+)`? = "([^"]+)"/g)].map((m) => m[2]);
  const kotlinCountries = [...files.androidLogoRuntime.match(/enum class WerewolfLogoCountry[\s\S]*?companion object/)[0].matchAll(/\w+\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual(swiftCountries, flagCodes);
  assert.deepEqual(kotlinCountries, flagCodes);
  assert.match(files.iosLogoRuntime, /case `in` = "in"/);
  assert.match(files.iosLogoRuntime, /case `is` = "is"/);
});

test('WerewolfPhoneCountries matches PHONE_COUNTRIES in phone-input.tsx across iOS and Android', async () => {
  const phoneTsx = await readText(new URL('registry/werewolf/ui/phone-input.tsx', ROOT));
  const block = phoneTsx.match(/export const PHONE_COUNTRIES:[^=]+=\s*\[([\s\S]*?)\]/)[1];
  const webCountries = [...block.matchAll(/\{\s*code:\s*"([A-Z]{2})",\s*name:\s*"([^"]+)",\s*dialCode:\s*"(\+\d+)"\s*\}/g)]
    .map((m) => `${m[1]}|${m[2]}|${m[3]}`);
  assert.equal(webCountries.length, 67);
  assert.ok(!webCountries.some((c) => c.startsWith('EU|')));

  const swiftCountries = [...files.iosPhoneRuntime.matchAll(/WerewolfPhoneCountry\(code:\s*"([A-Z]{2})",\s*name:\s*"([^"]+)",\s*dialCode:\s*"(\+\d+)"\)/g)]
    .map((m) => `${m[1]}|${m[2]}|${m[3]}`);
  const kotlinCountries = [...files.androidPhoneRuntime.matchAll(/WerewolfPhoneCountry\("([A-Z]{2})",\s*"([^"]+)",\s*"(\+\d+)"\)/g)]
    .map((m) => `${m[1]}|${m[2]}|${m[3]}`);

  assert.deepEqual(swiftCountries, webCountries);
  assert.deepEqual(kotlinCountries, webCountries);

  const flagSet = new Set(logoSpec.props.country.values);
  for (const row of webCountries) {
    const code = row.split('|')[0].toLowerCase();
    assert.ok(flagSet.has(code), `missing flag for phone country ${code}`);
  }
});

test('all 6 new runtime files satisfy Werewolf native runtime hygiene, import, a11y, RTL and layout invariants', () => {
  const androidAllowed = /^(androidx\.compose\.(ui|foundation|animation|runtime)(\.|$)|android\.|java\.(util|text)\.|kotlin\.|kotlinx\.coroutines\.|dev\.werewolfui\.)/;

  for (const [name, code] of Object.entries(files)) {
    assert.ok(code.startsWith('// Werewolf native runtime. Hand-written, independent of the seed.'), `${name} header`);
    assert.ok(balanced(code), `${name} balanced delimiters`);
    assert.ok(!/\bTODO\b|\bFIXME\b/.test(code), `${name} no TODO/FIXME`);
    assert.ok(!code.includes('\u2014'), `${name} no em dash`);
    assert.ok(code.endsWith('\n') && !code.endsWith('\n\n'), `${name} single trailing newline`);
    assert.ok(!/[ \t]+$/m.test(code), `${name} no trailing whitespace`);
    assert.ok(!/RoundedCornerShape/.test(code), `${name} no RoundedCornerShape`);
    assert.ok(!/@OptIn|Experimental/.test(code), `${name} no experimental APIs`);

    if (name.startsWith('ios')) {
      const imports = [...code.matchAll(/^import (\w+)/gm)].map((m) => m[1]);
      assert.deepEqual(imports.filter((i) => !['SwiftUI', 'UIKit', 'Accessibility', 'Foundation'].includes(i)), [], `${name} Swift imports`);
    } else {
      assert.match(code, /^package dev\.werewolfui\.runtime$/m, `${name} package`);
      const imports = [...code.matchAll(/^import ([\w.]+)/gm)].map((m) => m[1]);
      assert.deepEqual(imports.filter((i) => !androidAllowed.test(i)), [], `${name} Kotlin imports`);
      assert.ok(!imports.some((i) => /material/.test(i)), `${name} imports a component library`);
    }
  }

  for (const [name, code] of [['iosPhoneRuntime', files.iosPhoneRuntime], ['androidPhoneRuntime', files.androidPhoneRuntime]]) {
    assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}/.test(code), `${name} no hardcoded colors`);
    assert.match(code, /werewolfHitArea\(\)/, `${name} hit area`);
    if (name === 'androidPhoneRuntime') assert.match(code, /werewolfInvalid/, `${name} invalid a11y`);
    assert.match(code, /werewolfFormatPhone/, `${name} combined value helper`);
    assert.match(code, /phoneCountrySelect/, `${name} WerewolfStrings countrySelect`);
    assert.match(code, /phoneSearchPlaceholder/, `${name} WerewolfStrings searchPlaceholder`);
    assert.match(code, /phoneEmpty/, `${name} WerewolfStrings empty`);
  }

  // Sheet scroll safety (no nested ScrollView on iOS, no LazyColumn on Android).
  const stripComments = (src) => src.replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(stripComments(files.iosPhoneRuntime), /\bScrollView\b/);
  assert.match(files.iosPhoneRuntime, /\bLazyVStack\b/);
  assert.doesNotMatch(stripComments(files.androidPhoneRuntime), /\bLazyColumn\b/);
  assert.match(files.androidPhoneRuntime, /\bColumn\(/);

  // RTL safety for logos (never mirror) and dial codes (LTR isolate).
  assert.match(files.iosLogoRuntime, /\.environment\(\\\.layoutDirection, \.leftToRight\)/);
  assert.match(files.iosPhoneRuntime, /\\u\{2066\}/);
  assert.match(files.androidPhoneRuntime, /\\u2066/);
});
