import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

const readSpec = (name) => JSON.parse(readFileSync(new URL(`../../../components/${name}.spec.json`, import.meta.url), 'utf8'));
const readRuntime = (platform, name) => readFileSync(new URL(`../src/native/runtime/${platform}/${name}`, import.meta.url), 'utf8');

function emit(name) {
  const ir = resolveSpec(readSpec(name), options);
  return {
    swift: emitSwift(ir, { version: VERSION }).content,
    kotlin: emitKotlin(ir, { version: VERSION }).content,
  };
}

test('Card supports glass and sm/md sizes, drops SwiftUI default VStack gaps, sets sans root font on iOS, and aligns Android header/footer to start', () => {
  const card = emit('card');

  assert.match(card.swift, /public enum WerewolfCardSize \{\n\s+case sm\n\s+case md\n\}/);
  assert.match(card.swift, /public enum WerewolfCardVariant \{\n\s+case outline\n\s+case sunken\n\s+case glass\n\}/);
  assert.doesNotMatch(card.swift, /VStack\(alignment: \.leading\)/);
  assert.match(card.swift, /VStack\(alignment: \.leading, spacing: 0\)/);
  assert.match(card.swift, /\.werewolfFont\(\.sans, weight: \.regular\)/);
  assert.match(card.swift, /\.werewolfGlass\(in: rootShape, fill: \$1\)/);
  assert.doesNotMatch(card.swift, /control: true/);
  assert.match(card.swift, /description[\s\S]*?\.fixedSize\(horizontal: false, vertical: true\)/);

  assert.match(card.kotlin, /enum class WerewolfCardSize \{\n\s+Sm,\n\s+Md,\n\}/);
  assert.match(card.kotlin, /enum class WerewolfCardVariant \{\n\s+Outline,\n\s+Sunken,\n\s+Glass,\n\}/);
  assert.match(card.kotlin, /Modifier\.werewolfGlass\(rootShape, rootBackgroundColor\)/);
  assert.doesNotMatch(card.kotlin, /control = true/);
  assert.match(card.kotlin, /verticalArrangement = Arrangement\.spacedBy\(headerGap, Alignment\.Top\),/);
  assert.match(card.kotlin, /horizontalArrangement = Arrangement\.spacedBy\(footerGap, Alignment\.Start\),/);
});

test('Separator keeps labels horizontal-only, protects iOS labels from line compression, and hides decorative divider shapes on iOS', () => {
  const separator = emit('separator');

  assert.match(separator.swift, /if let label, orientation == \.horizontal \{/);
  assert.match(separator.swift, /if label != nil && orientation == \.horizontal \{/);
  assert.match(separator.swift, /\.layoutPriority\(1\)/);
  assert.match(separator.swift, /\.accessibilityHidden\(true\)/);

  assert.match(separator.kotlin, /if \(orientation == WerewolfSeparatorOrientation\.Horizontal && label != null\) \{/);
});

test('Accordion orders Android trigger modifiers around padding, resolves registered fonts, uses easeExit on collapse, and keeps iOS full-row tap and AX5 wrapping', () => {
  const accordion = emit('accordion');
  const iosModifiers = readRuntime('ios', 'WerewolfModifiers.swift');
  const androidModifiers = readRuntime('android', 'WerewolfModifiers.kt');

  assert.match(iosModifiers, /public func exitAnimation\(duration: TimeInterval, theme: WerewolfTokens\) -> Animation\? \{\n\s+animation\(theme\.easeExit, duration: duration\)/);
  assert.match(androidModifiers, /fun <T> rememberWerewolfExitSpec\(reduced: Boolean, durationMillis: Int\): FiniteAnimationSpec<T>[\s\S]*?theme\.easeExit\.toCubicBezierEasing\(\)/);

  assert.match(accordion.swift, /withAnimation\(open \? contentExitAnimation : contentAnimation\)/);
  assert.match(accordion.swift, /\.contentShape\(Rectangle\(\)\)/);
  assert.match(accordion.swift, /\.accessibilityAddTraits\(\.isHeader\)/);
  assert.match(accordion.swift, /Text\(title\)[\s\S]*?\.fixedSize\(horizontal: false, vertical: true\)/);
  assert.match(accordion.swift, /content[\s\S]*?\.fixedSize\(horizontal: false, vertical: true\)/);
  assert.match(accordion.swift, /motion\.exitAnimation\(duration: \$0, theme: t\)/);

  assert.match(accordion.kotlin, /fontFamily = fonts\.resolve\(WerewolfFontRole\.Sans\)/);
  assert.doesNotMatch(accordion.kotlin, /fontFamily = fonts\.sans\b/);
  assert.match(accordion.kotlin, /\.semantics \{\n\s+heading\(\)\n\s+stateDescription = if \(open\) strings\.expanded else strings\.collapsed\n\s+\}\n\s+\.clickable\([\s\S]*?\)\s*\{ selection\.onToggle\(value\) \}\n\s+\.werewolfHitArea\(\)\n\s+\.heightIn\(min = triggerMinHeight\)\n\s+\.werewolfFocusRing\(triggerOutlineColor != null, triggerShape\)\n\s+\.padding\(vertical = triggerPaddingBlock\)/);
  assert.match(accordion.kotlin, /val contentExitAlphaSpec = rememberWerewolfExitSpec<Float>\(reduced, contentTransitionDuration\)/);
  assert.match(accordion.kotlin, /val contentExitSizeSpec = rememberWerewolfExitSpec<IntSize>\(reduced, contentTransitionDuration\)/);
  assert.match(accordion.kotlin, /exit = if \(reduced\) fadeOut\(animationSpec = contentExitAlphaSpec\) else fadeOut\(animationSpec = contentExitAlphaSpec\) \+ shrinkVertically\(animationSpec = contentExitSizeSpec\),/);
});
