import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { readSeed } from '../src/build.mjs';
import { chartOrderFromAlias } from '../src/resolve.mjs';
import { writeTokens } from '../src/write.mjs';
import { legacyOutputBytes } from './helpers/legacy-native.mjs';

const read = async (relative) => JSON.parse(await fs.readFile(new URL(relative, import.meta.url), 'utf8'));
const alias = await read('../../../tokens/alias.json');
const chart = chartOrderFromAlias(alias);
const hashes = await read('./fixtures/build-sha256.json');
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
// The bottom Sheet's iOS-like scrim and spring are web only too (2026-11-18).
const WEB_ONLY = /^(z-index-|letter-spacing-|spacing-safe-|color-overlay-scrim-sheet$|duration-spring$|ease-spring$)/;

const seeds = [['default', '../../../tokens/seed.json'], ['violet', '../../../tokens/fixtures/seed.violet.json']];

async function render(t, seedPath) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-theme-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const out = path.join(root, 'out');
  await writeTokens({ seed: readSeed(new URL(seedPath, import.meta.url)), alias, chart, out, platforms: ['web', 'ios', 'android'] });
  const text = (file) => fs.readFile(path.join(out, file), 'utf8');
  return { out, text, json: async (mode) => JSON.parse(await text(`json/${mode}.json`)) };
}

for (const [name, seedPath] of seeds) {
  test(`${name}: the four existing native enums stay byte-identical`, async (t) => {
    const { out } = await render(t, seedPath);
    for (const file of ['ios/WerewolfDark.swift', 'ios/WerewolfLight.swift', 'android/WerewolfDark.kt', 'android/WerewolfLight.kt']) {
      const bytes = await fs.readFile(path.join(out, file));
      assert.equal(createHash('sha256').update(legacyOutputBytes(file, bytes)).digest('hex'), hashes[name][file], file);
    }
  });

  test(`${name}: WerewolfTokens lists exactly the public native tokens, for both modes`, async (t) => {
    const { text, json } = await render(t, seedPath);
    const dark = (await json('dark')).tokens;
    const light = (await json('light')).tokens;
    const wanted = Object.keys(dark).filter((n) => !WEB_ONLY.test(n));
    assert.deepEqual(Object.keys(light).filter((n) => !WEB_ONLY.test(n)), wanted);

    const swift = await text('ios/WerewolfTokens.swift');
    const kotlin = await text('android/WerewolfTokens.kt');
    const swiftBody = swift.slice(swift.indexOf('public struct WerewolfTokens'));
    const kotlinBody = kotlin.slice(kotlin.indexOf('class WerewolfTokens'));
    const swiftNames = [...swiftBody.matchAll(/^    public var (\w+): /gm)].map((m) => m[1]);
    const kotlinNames = [...kotlinBody.matchAll(/^    val (\w+): /gm)].map((m) => m[1]);
    const expected = wanted.map((n) => (/^duration-/.test(n) ? null : camel(n))).filter(Boolean);
    const durations = wanted.filter((n) => /^duration-/.test(n)).map(camel);

    assert.deepEqual(swiftNames.filter((n) => n !== 'chartPalette').sort(), [...expected, ...durations].sort());
    assert.deepEqual(kotlinNames.filter((n) => n !== 'chartPalette' && n !== 'isDark').sort(), [...expected, ...durations.map((n) => `${n}Ms`)].sort());
    assert.ok(swiftNames.includes('chartPalette') && kotlinNames.includes('chartPalette'));

    // The radius steps and corner smoothing can come from a runtime radius preset first (native-radius-preset.test.mjs).
    const preset = /^(radius-(inner|item|element|container|page|shell)|corner-smoothing)$/;
    for (const n of wanted.filter((x) => !/^(shadow|ease)-/.test(x))) {
      const prop = camel(n);
      const kProp = /^duration-/.test(n) ? `${prop}Ms` : prop;
      const swiftSeeded = `isDark ? WerewolfDark.${prop} : WerewolfLight.${prop}`;
      const kotlinSeeded = `if (isDark) WerewolfDark.${kProp} else WerewolfLight.${kProp}`;
      if (preset.test(n)) {
        assert.match(swift, new RegExp(`\\n        ${prop} = radius\\?\\.\\w+ \\?\\? \\(${swiftSeeded.replace(/[?.]/g, '\\$&')}\\)\\n`), `swift ${prop}`);
        assert.match(kotlin, new RegExp(`\\n    val ${kProp}: \\w+ = radius\\?\\.\\w+ \\?: ${kotlinSeeded.replace(/[?.()]/g, '\\$&')}\\n`), `kotlin ${kProp}`);
      } else {
        assert.ok(swift.includes(`${prop} = ${swiftSeeded}`), `swift ${prop}`);
        assert.ok(kotlin.includes(`val ${kProp}: `) && kotlin.includes(` = ${kotlinSeeded}`), `kotlin ${kProp}`);
      }
    }
  });

  test(`${name}: every shadow has one layer per CSS layer in both modes, and easing points match`, async (t) => {
    const { text, json } = await render(t, seedPath);
    const swift = await text('ios/WerewolfTokens.swift');
    const kotlin = await text('android/WerewolfTokens.kt');
    const dark = (await json('dark')).tokens;
    const light = (await json('light')).tokens;
    const layers = (css) => [...css.matchAll(/-?[\d.]+px\s+-?[\d.]+px\s+-?[\d.]+px\s+-?[\d.]+px\s+#[0-9a-f]{6,8}/g)].length;
    const count = (src, re) => (src.match(re) ?? []).length;
    for (const token of ['shadow-low', 'shadow-med', 'shadow-high']) {
      const prop = camel(token);
      const swiftLine = swift.split('\n').find((l) => l.includes(`${prop} = isDark ?`));
      const kotlinAt = kotlin.indexOf(`val ${prop}: List<WerewolfShadowLayer> =`);
      assert.ok(swiftLine && kotlinAt > -1, `${prop} present`);
      const kotlinBlock = kotlin.slice(kotlinAt, kotlin.indexOf('\n    val ', kotlinAt + 10));
      assert.equal(count(swiftLine, /WerewolfShadowLayer\(/g), layers(dark[token]) + layers(light[token]), `swift ${prop} layers`);
      assert.equal(count(kotlinBlock, /WerewolfShadowLayer\(/g), layers(dark[token]) + layers(light[token]), `kotlin ${prop} layers`);
    }
    assert.match(swift, /struct WerewolfShadowLayer: Equatable, Sendable/);
    assert.match(swift, /struct WerewolfEasing: Equatable, Sendable/);
    assert.match(swift, /extension WerewolfRadius: Sendable \{\}/);
    assert.match(swift, /private final class WerewolfTokensStorage: Sendable/);
    assert.match(swift, /public struct WerewolfTokens: Equatable, Sendable/);
    assert.match(swift, /lhs\.storage === rhs\.storage/);
    assert.match(kotlin, /import androidx\.compose\.runtime\.Immutable/);
    assert.match(kotlin, /@Immutable\ndata class WerewolfShadowLayer/);
    assert.match(kotlin, /@Immutable\ndata class WerewolfEasing/);
    assert.match(kotlin, /@Immutable\nenum class WerewolfRadius/);
    assert.match(kotlin, /@Immutable\nclass WerewolfTokens internal constructor/);
    assert.match(kotlin, /override fun equals\(/);
    assert.match(kotlin, /override fun hashCode\(/);
    for (const token of ['ease-standard', 'ease-enter', 'ease-exit']) {
      const [x1, y1, x2, y2] = dark[token].match(/cubic-bezier\(([^)]+)\)/)[1].split(',').map((v) => Number(v.trim()));
      assert.equal(light[token], dark[token]);
      assert.ok(swift.includes(`${camel(token)} = WerewolfEasing(x1: ${x1}, y1: ${y1}, x2: ${x2}, y2: ${y2})`), `swift ${token}`);
      assert.ok(kotlin.includes(`${camel(token)}: WerewolfEasing = WerewolfEasing(${x1}f, ${y1}f, ${x2}f, ${y2}f)`), `kotlin ${token}`);
    }
  });

  test(`${name}: shadow layers carry the exact offsets, blur and color per mode`, async (t) => {
    const { text, json } = await render(t, seedPath);
    const swift = await text('ios/WerewolfTokens.swift');
    const kotlin = await text('android/WerewolfTokens.kt');
    for (const mode of ['dark', 'light']) {
      const css = (await json(mode)).tokens['shadow-med'];
      const m = css.match(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+#([0-9a-f]{6})([0-9a-f]{2})?/);
      const [, x, y, blur, spread] = m;
      const alpha = m[6] ? Number((parseInt(m[6], 16) / 255).toFixed(4)) : 1;
      const r = Number((parseInt(m[5].slice(0, 2), 16) / 255).toFixed(4));
      assert.ok(swift.includes(`x: ${Number(x)}, y: ${Number(y)}, blur: ${Number(blur)}, spread: ${Number(spread)}`), `swift ${mode} geometry`);
      assert.ok(swift.includes(`red: ${r}`) && swift.includes(`opacity: ${alpha}`), `swift ${mode} color`);
      assert.ok(kotlin.includes(`${Number(x)}.dp, ${Number(y)}.dp, ${Number(blur)}.dp, ${Number(spread)}.dp`), `kotlin ${mode} geometry`);
    }
  });

  test(`${name}: neither file leaks _derived, web-only tokens or a comment-free header`, async (t) => {
    const { text } = await render(t, seedPath);
    for (const file of ['ios/WerewolfTokens.swift', 'android/WerewolfTokens.kt']) {
      const body = await text(file);
      assert.ok(body.startsWith('// Do not edit. Generated from @werewolf-ui/tokens.'), file);
      assert.ok(!body.includes('_derived'), file);
      assert.ok(!/zIndex|spacingSafe/.test(body), `${file} has a web-only token`);
      assert.ok(!body.includes('\u2014'), file);
    }
  });
}

test('only the selected native platforms get a WerewolfTokens file', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-theme-only-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const seed = readSeed(new URL('../../../tokens/seed.json', import.meta.url));
  const files = async (platforms) => (await writeTokens({ seed, alias, chart, out: path.join(root, platforms.join('-')), platforms })).files;
  assert.ok((await files(['ios'])).includes('ios/WerewolfTokens.swift'));
  assert.ok(!(await files(['ios'])).includes('android/WerewolfTokens.kt'));
  assert.ok((await files(['android'])).includes('android/WerewolfTokens.kt'));
  assert.ok(!(await files(['web'])).some((f) => f.includes('WerewolfTokens')));
});
