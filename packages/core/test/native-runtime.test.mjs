import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { renderTokens } from '@werewolf-ui/tokens/write';
import { readSeed } from '@werewolf-ui/tokens/build';
import { chartOrderFromAlias } from '@werewolf-ui/tokens/resolve';

const root = new URL('../src/native/runtime/', import.meta.url);
const tokensRoot = new URL('../../../tokens/', import.meta.url);
const readJson = async (url) => JSON.parse(await fs.readFile(url, 'utf8'));

const PLATFORMS = {
  ios: { dir: 'ios', ext: '.swift', files: ['WerewolfBreadcrumbRuntime', 'WerewolfCalendarGrid', 'WerewolfCalendarMath', 'WerewolfChatRuntime', 'WerewolfCitationRuntime', 'WerewolfCollapsibleRuntime', 'WerewolfColorPickerRuntime', 'WerewolfCopyButtonRuntime', 'WerewolfEmojiData', 'WerewolfEmojiPickerRuntime', 'WerewolfLogoData', 'WerewolfLogoRuntime', 'WerewolfMessageActionsRuntime', 'WerewolfPhoneInputRuntime', 'WerewolfStrings', 'WerewolfTheme', 'WerewolfModifiers', 'WerewolfFonts', 'WerewolfIcons', 'WerewolfSpinnerArc', 'WerewolfMeter', 'WerewolfLayers', 'WerewolfToaster', 'WerewolfListRuntime', 'WerewolfChartModel', 'WerewolfChartGeometry', 'WerewolfChartPalette', 'WerewolfChartFormat', 'WerewolfChartInteraction', 'WerewolfChartAccessibility', 'WerewolfPlot', 'WerewolfRangeMath', 'WerewolfRatingRuntime', 'WerewolfSliderRuntime', 'WerewolfSortableListRuntime', 'WerewolfTableRuntime', 'WerewolfTimeColumns', 'WerewolfTokenizerRuntime', 'WerewolfToolCallRuntime', 'WerewolfPageRuntime', 'WerewolfPaginationRuntime'] },
  android: { dir: 'android', ext: '.kt', files: ['WerewolfBreadcrumbRuntime', 'WerewolfCalendarGrid', 'WerewolfCalendarMath', 'WerewolfChatRuntime', 'WerewolfCitationRuntime', 'WerewolfCollapsibleRuntime', 'WerewolfColorPickerRuntime', 'WerewolfCopyButtonRuntime', 'WerewolfEmojiData', 'WerewolfEmojiPickerRuntime', 'WerewolfLogoData', 'WerewolfLogoRuntime', 'WerewolfMessageActionsRuntime', 'WerewolfPhoneInputRuntime', 'WerewolfStrings', 'WerewolfTheme', 'WerewolfModifiers', 'WerewolfFonts', 'WerewolfIcons', 'WerewolfSpinnerArc', 'WerewolfMeter', 'WerewolfLayers', 'WerewolfToaster', 'WerewolfBackdropBlur', 'WerewolfContextMenuRuntime', 'WerewolfListRuntime', 'WerewolfChartModel', 'WerewolfChartGeometry', 'WerewolfChartPalette', 'WerewolfChartFormat', 'WerewolfChartInteraction', 'WerewolfChartAccessibility', 'WerewolfPlot', 'WerewolfRangeMath', 'WerewolfRatingRuntime', 'WerewolfSliderRuntime', 'WerewolfSortableListRuntime', 'WerewolfTableRuntime', 'WerewolfTimeColumns', 'WerewolfTokenizerRuntime', 'WerewolfToolCallRuntime', 'WerewolfPageRuntime', 'WerewolfPaginationRuntime'] },
};

// Official brand and country-flag vector data and its ARGB color decoder carry
// third-party mark colors (never UI chrome colors), matching web logo-data.ts / flag-data.ts.
const BRAND_VECTOR_FILES = new Set(['WerewolfLogoData', 'WerewolfLogoRuntime']);

const sources = {};
for (const [platform, spec] of Object.entries(PLATFORMS)) {
  sources[platform] = {};
  for (const name of spec.files) {
    sources[platform][name] = await fs.readFile(new URL(`${spec.dir}/${name}${spec.ext}`, root), 'utf8').catch(() => '');
  }
}

let tokensKotlin = '';
const tokenNames = {};
{
  const alias = await readJson(new URL('alias.json', tokensRoot));
  const chart = chartOrderFromAlias(alias);
  const seed = readSeed(new URL('seed.json', tokensRoot));
  const files = await renderTokens({ seed, alias, chart, platforms: ['ios', 'android'] });
  const text = (file) => files.find((f) => f.path === file).content;
  const swiftBody = text('ios/WerewolfTokens.swift');
  const kotlinBody = text('android/WerewolfTokens.kt');
  tokensKotlin = kotlinBody;
  tokenNames.ios = new Set([...swiftBody.slice(swiftBody.indexOf('public struct WerewolfTokens')).matchAll(/^    public var (\w+): /gm)].map((m) => m[1]));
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
      assert.ok(!code.includes('\u2014'), 'em dash');
      if (!BRAND_VECTOR_FILES.has(name)) {
        assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}/.test(code), 'hardcoded color');
      }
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
  assert.match(s.WerewolfTheme, /fonts: WerewolfFonts = \.default/);
  assert.match(s.WerewolfTheme, /icons: WerewolfIcons = \.default/);
  assert.match(s.WerewolfTheme, /strings: WerewolfStrings = \.default/);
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
  assert.match(code, /struct WerewolfFonts: Equatable, Sendable/);
  assert.match(code, /public static let `default` = WerewolfFonts\(\)/);
  assert.match(code, /public var sans: String\?/);
  assert.match(code, /public var mono: String\?/);
  assert.match(code, /UIFont\(name: [^)]*size:/);
  assert.match(code, /theme\.fontFamilySans/);
  assert.match(code, /theme\.fontFamilyMono/);
  const pick = code.slice(code.indexOf('func resolvedFamily'));
  assert.ok(pick.indexOf('override') < pick.indexOf('isInstalled'), 'the app font is tried before the token family');
  assert.match(code, /Font\.system\(size: scaled, weight: weight, design: \.monospaced\)/);
  assert.match(code, /Font\.system\(size: scaled, weight: weight, design: \.default\)/);
  // Font.custom(_:size:) scales with Dynamic Type by itself, and scaled is already scaled, so it takes fixedSize.
  assert.match(code, /Font\.custom\(family, fixedSize: scaled\)/);
  assert.doesNotMatch(code, /Font\.custom\(family, size:/);
  assert.match(code, /weight\(forToken/);
});

test('SwiftUI fonts scale with Dynamic Type in all three steps, and line height scales by the same factor', () => {
  const code = sources.ios.WerewolfFonts;
  assert.match(code, /UIFontMetrics\(forTextStyle: [^\n]*\)\s*\.scaledValue\(for: size, compatibleWith:/);
  assert.match(code, /@Environment\(\\\.dynamicTypeSize\)/);
  assert.match(code, /UITraitCollection\(preferredContentSizeCategory:/);
  const font = code.slice(code.indexOf('public func font('), code.indexOf('private struct WerewolfFontsKey'));
  assert.match(font, /let scaled = scaledSize\(size, dynamicTypeSize: dynamicTypeSize\)/);
  assert.ok(!/Font\.custom\([^)]*size: size\)/.test(code), 'a custom font at a fixed size does not scale');
  assert.ok(!/Font\.system\(size: size/.test(code), 'a system font at a fixed size does not scale');
  assert.equal((font.match(/(?:fixedSize|size): scaled/g) ?? []).length, 3, 'app font, token family and system font all use the scaled size');
  assert.match(code, /public func scaledLineHeight\(/);
  assert.match(code, /lineHeight \* scaledSize\(size, dynamicTypeSize: dynamicTypeSize\) \/ size/);
  assert.match(code, /\.lineSpacing\(/);
  assert.match(code, /static func textStyle\(forSize size: CGFloat\) -> UIFont\.TextStyle/);
  for (const category of ['accessibilityExtraExtraExtraLarge', 'extraSmall', 'large']) {
    assert.ok(code.includes(`.${category}`), category);
  }
  assert.ok(!/\.dynamicTypeSize\(/.test(code), 'no iOS 17 only API');
});

test('SwiftUI icons: SF Symbol defaults, every glyph replaceable, delivered through the environment', () => {
  const code = sources.ios.WerewolfIcons;
  const glyphs = { clear: 'xmark.circle.fill', eye: 'eye', eyeOff: 'eye.slash', chevronDown: 'chevron.down', chevronEnd: 'chevron.forward', plus: 'plus' };
  for (const [glyph, symbol] of Object.entries(glyphs)) {
    assert.match(code, new RegExp(`public var ${glyph}: Image`), `${glyph} is replaceable`);
    assert.ok(code.includes(`Image(systemName: "${symbol}")`), `${glyph} defaults to ${symbol}`);
  }
  assert.match(code, /public var check: Image/);
  assert.match(code, /public var minus: Image/);
  assert.match(code, /check: Image = WerewolfTablerGlyph\.image\(/);
  assert.match(code, /minus: Image = WerewolfTablerGlyph\.image\(/);
  assert.match(code, /struct WerewolfIcons: Equatable/);
  assert.match(code, /public static let `default` = WerewolfIcons\(\)/);
  assert.match(code, /EnvironmentKey/);
  assert.match(code, /var werewolfIcons: WerewolfIcons/);
});

test('SwiftUI spinner: a trimmed arc in the foreground style that turns once per loop and holds still under reduced motion', () => {
  const code = sources.ios.WerewolfSpinnerArc;
  assert.match(code, /public struct WerewolfSpinnerArc: View/);
  assert.match(code, /public init\(size: CGFloat\)/);
  assert.match(code, /\.trim\(from: 0, to: /);
  assert.match(code, /\.stroke\(style: StrokeStyle\(lineWidth: /);
  assert.match(code, /lineCap: \.round/);
  assert.match(code, /WerewolfMotion\(\)/);
  assert.match(code, /motion\.reduced/);
  assert.match(code, /theme\.durationLoop/);
  assert.match(code, /\.linear\(duration: [^)]*\)\.repeatForever\(autoreverses: false\)/);
  assert.match(code, /\.accessibilityHidden\(true\)/);
  assert.doesNotMatch(code, /ProgressView/);
});

test('Compose spinner: a trimmed arc in the content color that turns once per loop and holds still under reduced motion', () => {
  const code = sources.android.WerewolfSpinnerArc;
  assert.match(code, /fun WerewolfSpinnerArc\(size: Dp, modifier: Modifier = Modifier\)/);
  assert.match(code, /Canvas\(/);
  assert.match(code, /sweepAngle = 270f/);
  assert.match(code, /Stroke\(width = stroke\.toPx\(\), cap = StrokeCap\.Round\)/);
  assert.match(code, /rememberReduceMotion\(\)/);
  assert.match(code, /theme\.durationLoopMs \/ 2/);
  assert.match(code, /if \(reduced\) 0f else angle/);
  assert.match(code, /hideFromAccessibility\(\)/);
  assert.match(code, /LocalWerewolfContentColor\.current/);
  assert.doesNotMatch(code, /material/);
});

test('Compose runtime exposes the public API the generated components use', () => {
  const k = sources.android;
  assert.match(k.WerewolfTheme, /val LocalWerewolf = staticCompositionLocalOf/);
  assert.match(k.WerewolfTheme, /val LocalWerewolfContentColor = /);
  assert.match(k.WerewolfTheme, /fun WerewolfTheme\(\s*darkTheme: Boolean = isSystemInDarkTheme\(\)/);
  assert.match(k.WerewolfTheme, /fonts: WerewolfFonts = WerewolfFonts\.Default/);
  assert.match(k.WerewolfTheme, /icons: WerewolfIcons = WerewolfIcons\.Default/);
  assert.match(k.WerewolfModifiers, /fun rememberReduceMotion\(\): Boolean/);
  assert.match(k.WerewolfModifiers, /return remember\(reduced, theme\.durationFastMs, theme\.easeStandard\)/);
  assert.match(k.WerewolfModifiers, /val spec = remember\(reduced, durationMillis, easing\)/);
  assert.match(k.WerewolfModifiers, /ANIMATOR_DURATION_SCALE/);
  for (const api of ['werewolfOverlay', 'werewolfFocusRing', 'werewolfHitArea', 'werewolfPressScale']) {
    assert.match(k.WerewolfModifiers, new RegExp(`fun Modifier\\.${api}\\(`), api);
  }
  // The hit area never changes the layout: Compose widens the touch target of the control on its own.
  assert.match(k.WerewolfModifiers, /fun Modifier\.werewolfHitArea\(\): Modifier = this/);
});

test('Compose fonts resolve in the same order: app family, Geist or JetBrains Mono when registered, then the default family', () => {
  const code = sources.android.WerewolfFonts;
  assert.match(code, /@Immutable\ndata class WerewolfFonts\(/);
  assert.match(code, /val Default = WerewolfFonts\(\)/);
  assert.match(code, /val sans: FontFamily\? = null/);
  assert.match(code, /val mono: FontFamily\? = null/);
  assert.match(code, /FontFamily\.Default/);
  assert.match(code, /FontFamily\.Monospace/);
  assert.match(code, /Font\(resId = /);
  assert.match(code, /WerewolfFontRole\.Sans -> sans \?: registeredSans \?: FontFamily\.Default/);
  assert.match(code, /WerewolfFontRole\.Mono -> mono \?: registeredMono \?: FontFamily\.Monospace/);
  assert.match(code, /fun textStyle\(role: WerewolfFontRole, size: TextUnit, weight: Float, lineHeight: TextUnit\)/);
  assert.match(code, /val LocalWerewolfTextStyle = compositionLocalOf \{ TextStyle\.Default \}/);
  assert.match(code, /fun WerewolfText\(text: String, modifier: Modifier = Modifier\)/);
  assert.match(code, /BasicText\(/);
  assert.match(code, /LocalWerewolfTextStyle\.current/);
  assert.match(code, /LocalWerewolfContentColor\.current/);
  assert.match(code, /style\.copy\(color = color\)/);
  assert.ok(!/\.dp\b|Dp\b/.test(code.slice(code.indexOf('fun textStyle'))), 'sizes and line heights are in sp, so they follow the font scale');
  assert.match(code, /fun fromResources\(/);
});

test('Compose line heights are sp tokens, which follow the system font scale', async () => {
  const body = tokensKotlin;
  const lines = [...body.matchAll(/^    val (lineHeight\w+|\w+Leading): (\w+) = /gm)];
  assert.ok(lines.length > 0);
  for (const [, name, type] of lines) assert.equal(type, 'TextUnit', `${name} is ${type}`);
  assert.match(body, /val fontSizeMd: TextUnit/);
});

test('Compose icons: outline glyphs built in code as ImageVector, replaceable, no copied artwork or icon package', () => {
  const code = sources.android.WerewolfIcons;
  assert.match(code, /@Immutable\ndata class WerewolfIcons\(/);
  assert.match(code, /val Default = WerewolfIcons\(\)/);
  for (const glyph of ['clear', 'eye', 'eyeOff', 'chevronDown', 'chevronEnd', 'check', 'minus', 'plus']) {
    assert.match(code, new RegExp(`val ${glyph}: ImageVector`), `${glyph} is replaceable`);
  }
  assert.match(code, /ImageVector\.Builder\(/);
  assert.match(code, /path\(|addPath\(/);
  assert.match(code, /StrokeCap\.Round/);
  assert.ok(!/material|icons\.|painterResource|R\.drawable/.test(code), 'no icon package, no resource art');
  assert.match(code, /val LocalWerewolfIcons/);
});

test('Compose runtime imports only compose ui, foundation, animation, runtime, the platform and Werewolf tokens, and activity-compose in the layer runtime alone', () => {
  const allowed = /^(androidx\.compose\.(ui|foundation|animation|runtime)(\.|$)|android\.|java\.(util|text)\.|kotlin\.|kotlinx\.coroutines\.|dev\.werewolfui\.)/;
  const pure = new Set(['WerewolfChartModel']);
  for (const [name, code] of Object.entries(sources.android)) {
    const imports = [...code.matchAll(/^import ([\w.]+)/gm)].map((m) => m[1]);
    assert.ok(imports.length > 0 || pure.has(name), name);
    const rejected = imports.filter((i) => !allowed.test(i) && !(name === 'WerewolfLayers' && /^androidx\.activity\.compose\./.test(i)));
    assert.deepEqual(rejected, [], `${name} imports outside the allowed packages`);
    assert.ok(!imports.some((i) => /material/.test(i)), `${name} imports a component library`);
  }
});

test('the SwiftUI runtime imports only SwiftUI, UIKit, Accessibility and Foundation', () => {
  for (const [name, code] of Object.entries(sources.ios)) {
    const imports = [...code.matchAll(/^import (\w+)/gm)].map((m) => m[1]);
    assert.deepEqual(imports.filter((i) => !['SwiftUI', 'UIKit', 'Accessibility', 'Foundation'].includes(i)), [], name);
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

test('SwiftUI picks the continuous corner style while corner smoothing is above 0', () => {
  const code = sources.ios.WerewolfTheme;
  assert.match(code, /extension RoundedRectangle \{\s+\/\/\/[^\n]*\n\s+public init\(cornerRadius: CGFloat, theme: WerewolfTokens\) \{\s+self\.init\(cornerRadius: cornerRadius, style: theme\.cornerSmoothing > 0 \? \.continuous : \.circular\)/);
  for (const name of ['WerewolfToaster', 'WerewolfListRuntime']) {
    assert.match(sources.ios[name], /RoundedRectangle\(cornerRadius: [^\n]*theme: theme\)/, name);
    assert.doesNotMatch(sources.ios[name], /RoundedRectangle\(cornerRadius: [^,\n]*\)/, name);
  }
});

test('Compose draws smoothed corners with a path of two cubics around a circular arc', () => {
  const code = sources.android.WerewolfModifiers;
  assert.match(code, /class WerewolfCornerShape\(/);
  assert.match(code, /\) : Shape \{/);
  assert.match(code, /constructor\(radius: Dp, smoothing: Float\)/);
  assert.match(code, /Outline\.Generic\(path\)/);
  assert.match(code, /layoutDirection == LayoutDirection\.Rtl/);
  // The corner gives up its smoothing before it gives up its radius: half the side is a circle.
  assert.match(code, /coerceAtMost\(budget \/ r - 1f\)/);
  assert.match(code, /val extent = \(1f \+ s\) \* r/);
  assert.match(code, /@Composable\s+fun werewolfCornerShape\(radius: Dp\): Shape = werewolfCornerShape\(radius, radius, radius, radius\)/);
  assert.match(code, /val smoothing = LocalWerewolf\.current\.cornerSmoothing/);
  for (const name of ['WerewolfToaster', 'WerewolfListRuntime']) {
    assert.match(sources.android[name], /WerewolfCornerShape\([^\n]*theme\.cornerSmoothing\)/, name);
    assert.doesNotMatch(sources.android[name], /RoundedCornerShape/, name);
  }
});

test('SwiftUI WerewolfRoot takes a radius preset, built once in init, and nil keeps the generated tokens', () => {
  const code = sources.ios.WerewolfTheme;
  assert.match(code, /public init\(\n        colorMode: WerewolfColorMode = \.system,\n        radius: WerewolfRadius\? = nil,/);
  assert.match(code, /self\.light = radius\.map \{ WerewolfTokens\(isDark: false, radius: \$0\) \} \?\? \.light/);
  assert.match(code, /self\.dark = radius\.map \{ WerewolfTokens\(isDark: true, radius: \$0\) \} \?\? \.dark/);
  assert.match(code, /\.environment\(\\\.werewolfTheme, isDark \? dark : light\)/);
  assert.doesNotMatch(code, /\.copy\(|\.with\(/);
});

test('Compose WerewolfTheme takes a radius preset, remembered per mode and preset, and null keeps the generated tokens', () => {
  const code = sources.android.WerewolfTheme;
  assert.match(code, /fun WerewolfTheme\(\n    darkTheme: Boolean = isSystemInDarkTheme\(\),\n    radius: WerewolfRadius\? = null,/);
  assert.match(code, /remember\(darkTheme, radius\) \{/);
  assert.match(code, /if \(darkTheme\) WerewolfTokens\.dark else WerewolfTokens\.light/);
  assert.match(code, /WerewolfTokens\(darkTheme, radius\)/);
  assert.match(code, /import dev\.werewolfui\.tokens\.WerewolfRadius/);
  assert.doesNotMatch(code, /\.copy\(|\.with\(/);
});
