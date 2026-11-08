import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { renderTokens } from '@werewolf-ui/tokens/write';
import { readSeed } from '@werewolf-ui/tokens/build';

const root = new URL('../src/native/runtime/', import.meta.url);
const tokensRoot = new URL('../../../tokens/', import.meta.url);
const readJson = async (url) => JSON.parse(await fs.readFile(url, 'utf8'));

const PLATFORMS = {
  ios: { dir: 'ios', ext: '.swift', files: ['WerewolfTheme', 'WerewolfModifiers', 'WerewolfFonts', 'WerewolfIcons'] },
  android: { dir: 'android', ext: '.kt', files: ['WerewolfTheme', 'WerewolfModifiers', 'WerewolfFonts', 'WerewolfIcons'] },
};

const sources = {};
for (const [platform, spec] of Object.entries(PLATFORMS)) {
  sources[platform] = {};
  for (const name of spec.files) {
    sources[platform][name] = await fs.readFile(new URL(`${spec.dir}/${name}${spec.ext}`, root), 'utf8').catch(() => '');
  }
}

const tokenNames = {};
{
  const alias = await readJson(new URL('alias.json', tokensRoot));
  const chart = (await readJson(new URL('chart-palette.json', tokensRoot))).order;
  const seed = readSeed(new URL('seed.json', tokensRoot));
  const files = await renderTokens({ seed, alias, chart, platforms: ['ios', 'android'] });
  const text = (file) => files.find((f) => f.path === file).content;
  const swiftBody = text('ios/WerewolfTokens.swift');
  const kotlinBody = text('android/WerewolfTokens.kt');
  tokenNames.ios = new Set([...swiftBody.slice(swiftBody.indexOf('public struct WerewolfTokens')).matchAll(/^    public let (\w+): /gm)].map((m) => m[1]));
  tokenNames.android = new Set([...kotlinBody.slice(kotlinBody.indexOf('class WerewolfTokens')).matchAll(/^    val (\w+): /gm)].map((m) => m[1]));
}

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

for (const [platform, spec] of Object.entries(PLATFORMS)) {
  for (const name of spec.files) {
    const code = sources[platform][name];

    test(`${platform} runtime ${name}: exists, has the header, is balanced and clean`, () => {
      assert.ok(code.length > 0, `${spec.dir}/${name}${spec.ext} is missing`);
      assert.ok(code.startsWith('// Werewolf native runtime. Hand-written, independent of the seed.'), 'header');
      assert.ok(balanced(code), 'unbalanced braces or parentheses');
      assert.ok(!/\bTODO\b|\bFIXME\b/.test(code), 'TODO left in');
      assert.ok(!code.includes('—'), 'em dash');
      assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}/.test(code), 'hardcoded color');
    });
  }

  test(`${platform} runtime references only tokens that exist in WerewolfTokens`, () => {
    const referenced = new Set();
    for (const code of Object.values(sources[platform])) {
      for (const m of code.matchAll(/\btheme\.(\w+)/g)) referenced.add(m[1]);
    }
    assert.ok(referenced.size > 0, 'no token references found');
    const missing = [...referenced].filter((name) => !tokenNames[platform].has(name));
    assert.deepEqual(missing, []);
  });
}

test('SwiftUI runtime exposes the public API the generated components use', () => {
  const s = sources.ios;
  for (const api of ['WerewolfRoot', 'werewolfTheme']) assert.ok(s.WerewolfTheme.includes(api), api);
  assert.match(s.WerewolfTheme, /struct WerewolfRoot<Content: View>: View/);
  assert.match(s.WerewolfTheme, /extension EnvironmentValues[\s\S]*var werewolfTheme: WerewolfTokens/);
  assert.match(s.WerewolfTheme, /extension View[\s\S]*func werewolfTheme\(_ tokens: WerewolfTokens\)/);
  assert.match(s.WerewolfTheme, /@Environment\(\\\.colorScheme\)/);
  assert.match(s.WerewolfTheme, /enum WerewolfColorMode[\s\S]*case system[\s\S]*case light[\s\S]*case dark/);
  assert.match(s.WerewolfModifiers, /struct WerewolfMotion: DynamicProperty/);
  assert.match(s.WerewolfModifiers, /accessibilityReduceMotion/);
  assert.match(s.WerewolfModifiers, /var reduced: Bool/);
  for (const api of ['werewolfOverlay', 'werewolfFocusRing', 'werewolfHitArea', 'werewolfPressScale']) {
    assert.match(s.WerewolfModifiers, new RegExp(`func ${api}(<[^>]*>)?\\(`), api);
  }
  assert.match(s.WerewolfModifiers, /minWidth: theme\.sizeTargetMin, minHeight: theme\.sizeTargetMin/);
  assert.match(s.WerewolfModifiers, /theme\.scalePressed/);
  assert.match(s.WerewolfModifiers, /theme\.outlineWidthFocusRing/);
  assert.match(s.WerewolfModifiers, /theme\.outlineOffsetFocusRing/);
});

test('SwiftUI fonts: the app font, then Geist or JetBrains Mono when installed, then the system font, per role', () => {
  const code = sources.ios.WerewolfFonts;
  assert.match(code, /struct WerewolfFonts/);
  assert.match(code, /public var sans: String\?/);
  assert.match(code, /public var mono: String\?/);
  assert.match(code, /UIFont\(name: [^)]*size:/);
  assert.match(code, /theme\.fontFamilySans/);
  assert.match(code, /theme\.fontFamilyMono/);
  const pick = code.slice(code.indexOf('func resolvedFamily'));
  assert.ok(pick.indexOf('override') < pick.indexOf('isInstalled'), 'the app font is tried before the token family');
  assert.match(code, /Font\.system\(size: size, weight: weight, design: \.monospaced\)/);
  assert.match(code, /Font\.system\(size: size, weight: weight, design: \.default\)/);
  assert.match(code, /Font\.custom\(/);
  assert.match(code, /theme\.fontWeightMedium|weight\(forToken/);
});

test('SwiftUI icons: SF Symbol defaults, every glyph replaceable, delivered through the environment', () => {
  const code = sources.ios.WerewolfIcons;
  const glyphs = { clear: 'xmark.circle.fill', eye: 'eye', eyeOff: 'eye.slash', chevronDown: 'chevron.down', check: 'checkmark' };
  for (const [glyph, symbol] of Object.entries(glyphs)) {
    assert.match(code, new RegExp(`public var ${glyph}: Image`), `${glyph} is replaceable`);
    assert.ok(code.includes(`Image(systemName: "${symbol}")`), `${glyph} defaults to ${symbol}`);
  }
  assert.match(code, /struct WerewolfIcons/);
  assert.match(code, /EnvironmentKey/);
  assert.match(code, /var werewolfIcons: WerewolfIcons/);
});

test('Compose runtime exposes the public API the generated components use', () => {
  const k = sources.android;
  assert.match(k.WerewolfTheme, /val LocalWerewolf = staticCompositionLocalOf/);
  assert.match(k.WerewolfTheme, /val LocalWerewolfContentColor = /);
  assert.match(k.WerewolfTheme, /fun WerewolfTheme\(\s*darkTheme: Boolean = isSystemInDarkTheme\(\)/);
  assert.match(k.WerewolfTheme, /fonts: WerewolfFonts = WerewolfFonts\(\)/);
  assert.match(k.WerewolfTheme, /icons: WerewolfIcons = WerewolfIcons\(\)/);
  assert.match(k.WerewolfModifiers, /fun rememberReduceMotion\(\): Boolean/);
  assert.match(k.WerewolfModifiers, /ANIMATOR_DURATION_SCALE/);
  for (const api of ['werewolfOverlay', 'werewolfFocusRing', 'werewolfHitArea', 'werewolfPressScale']) {
    assert.match(k.WerewolfModifiers, new RegExp(`fun Modifier\\.${api}\\(`), api);
  }
  assert.match(k.WerewolfModifiers, /sizeTargetMin/);
  assert.match(k.WerewolfModifiers, /widthIn\(min = /);
  assert.match(k.WerewolfModifiers, /heightIn\(min = /);
});

test('Compose fonts resolve in the same order: app family, Geist or JetBrains Mono when registered, then the default family', () => {
  const code = sources.android.WerewolfFonts;
  assert.match(code, /class WerewolfFonts\(/);
  assert.match(code, /val sans: FontFamily\? = null/);
  assert.match(code, /val mono: FontFamily\? = null/);
  assert.match(code, /FontFamily\.Default/);
  assert.match(code, /FontFamily\.Monospace/);
  assert.match(code, /Font\(resId = /);
  assert.match(code, /theme\.fontFamilySans/);
  assert.match(code, /theme\.fontFamilyMono/);
  const pick = code.slice(code.indexOf('fun resolve'));
  assert.ok(pick.indexOf('override') < pick.indexOf('registered'), 'the app family is tried first');
});

test('Compose icons: outline glyphs built in code as ImageVector, replaceable, no copied artwork or icon package', () => {
  const code = sources.android.WerewolfIcons;
  for (const glyph of ['clear', 'eye', 'eyeOff', 'chevronDown', 'check']) {
    assert.match(code, new RegExp(`val ${glyph}: ImageVector`), `${glyph} is replaceable`);
  }
  assert.match(code, /ImageVector\.Builder\(/);
  assert.match(code, /path\(|addPath\(/);
  assert.match(code, /StrokeCap\.Round/);
  assert.ok(!/material|icons\.|painterResource|R\.drawable/.test(code), 'no icon package, no resource art');
  assert.match(code, /val LocalWerewolfIcons/);
});

test('Compose runtime imports only compose ui, foundation, animation, runtime, the platform and Werewolf tokens', () => {
  const allowed = /^(androidx\.compose\.(ui|foundation|animation|runtime)(\.|$)|android\.|kotlin\.|dev\.werewolfui\.)/;
  for (const [name, code] of Object.entries(sources.android)) {
    const imports = [...code.matchAll(/^import ([\w.]+)/gm)].map((m) => m[1]);
    assert.ok(imports.length > 0, name);
    const rejected = imports.filter((i) => !allowed.test(i));
    assert.deepEqual(rejected, [], `${name} imports outside the allowed packages`);
    assert.ok(!imports.some((i) => /material/.test(i)), `${name} imports a component library`);
  }
});

test('the SwiftUI runtime imports only SwiftUI, UIKit and Foundation', () => {
  for (const [name, code] of Object.entries(sources.ios)) {
    const imports = [...code.matchAll(/^import (\w+)/gm)].map((m) => m[1]);
    assert.deepEqual(imports.filter((i) => !['SwiftUI', 'UIKit', 'Foundation'].includes(i)), [], name);
  }
});

test('runtime files are deterministic text: no trailing spaces, one newline at the end', () => {
  for (const [platform, group] of Object.entries(sources)) {
    for (const [name, code] of Object.entries(group)) {
      assert.ok(code.endsWith('\n') && !code.endsWith('\n\n'), `${platform} ${name} ending`);
      assert.ok(!/[ \t]+$/m.test(code), `${platform} ${name} trailing whitespace`);
    }
  }
});

test('the runtime source folder holds exactly the expected files', async () => {
  for (const [platform, spec] of Object.entries(PLATFORMS)) {
    const names = (await fs.readdir(new URL(`${spec.dir}/`, root)).catch(() => [])).sort();
    assert.deepEqual(names, spec.files.map((n) => `${n}${spec.ext}`).sort());
  }
});
