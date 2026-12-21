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

test('Alert fills the row, draws the variant icon in a one-line box and names itself with a medium heading', () => {
  const alert = emit('alert');

  assert.match(alert.swift, /\.frame\(maxWidth: \.infinity\)\n\s+\.background\(rootShape/);
  assert.match(alert.swift, /VStack\(alignment: \.leading, spacing: contentGap \?\? 0\) \{[\s\S]*?\n\s+\}\n\s+\.frame\(maxWidth: \.infinity, alignment: \.leading\)/);
  assert.match(alert.kotlin, /modifier = modifier\n\s+\.fillMaxWidth\(\)/);
  assert.match(alert.kotlin, /Column\(\n\s+modifier = Modifier\n\s+\.weight\(1f\),/);

  assert.match(alert.swift, /if icon == nil \{/);
  for (const [variant, glyph] of [['info', 'infoCircle'], ['success', 'circleCheck'], ['warning', 'alertTriangle'], ['danger', 'alertCircle']]) {
    assert.match(alert.swift, new RegExp(`if variant == \\.${variant} \\{\\n\\s+werewolfIcons\\.${glyph}`));
    assert.match(alert.kotlin, new RegExp(`LocalWerewolfIcons\\.current\\.${glyph}`));
  }
  assert.match(alert.swift, /private var iconHeight: CGFloat\? \{\n\s+\/\/ werewolf:property=icon\.height\n\s+return t\.lineHeightSm/);
  assert.match(alert.swift, /private var iconWidth: CGFloat\? \{\n\s+\/\/ werewolf:property=icon\.width\n\s+return t\.sizeIconMd/);

  assert.match(alert.swift, /title\n\s+\.applying\(titleFontSize\) \{ \$0\.werewolfFont\(\.sans, size: \$1, weight: titleFontWeight\.map/);
  assert.match(alert.swift, /\.accessibilityAddTraits\(\.isHeader\)/);
  assert.match(alert.kotlin, /Box\(modifier = Modifier\.semantics \{ heading\(\) \}\) \{/);

  assert.match(alert.kotlin, /\.padding\(vertical = actionsPaddingBlock\)/);
});

test('EmptyState centers wrapped text across the full width and names itself with a heading', () => {
  const empty = emit('empty-state');

  assert.match(empty.swift, /\.multilineTextAlignment\(\.center\)\n\s+\.frame\(maxWidth: \.infinity\)/);
  assert.match(empty.swift, /\.accessibilityAddTraits\(\.isHeader\)/);
  assert.match(empty.kotlin, /modifier = modifier\n\s+\.fillMaxWidth\(\)\n\s+\.padding\(rootPadding\)/);
  assert.match(empty.kotlin, /fontWeight = werewolfFontWeight\(titleFontWeight\), textAlign = TextAlign\.Center\)/);
  assert.match(empty.kotlin, /fontSize = descriptionFontSize, textAlign = TextAlign\.Center\)/);
  assert.match(empty.kotlin, /Box\(modifier = Modifier\.semantics \{ heading\(\) \}\) \{/);
});

test('Skeleton stays hidden from assistive technology, like the web aria-hidden block', () => {
  const skeleton = emit('skeleton');

  assert.match(skeleton.swift, /\.werewolfPulse\(duration: t\.durationLoop\)\n\s+\.accessibilityHidden\(true\)/);
  assert.match(skeleton.kotlin, /\.werewolfPulse\(t\.durationLoopMs\)\n\s+\.clearAndSetSemantics \{\},/);
});

test('Spinner draws the loader arc at three quarters of its box with a one-twelfth stroke', () => {
  const ios = readRuntime('ios', 'WerewolfSpinnerArc.swift');
  const android = readRuntime('android', 'WerewolfSpinnerArc.kt');

  assert.match(ios, /lineWidth: size \/ 12/);
  assert.match(ios, /\.frame\(width: size \* 3 \/ 4, height: size \* 3 \/ 4\)/);
  assert.match(android, /val stroke = size \/ 12/);
  assert.match(android, /val inset = this\.size\.minDimension \/ 8/);
});

test('Progress shows the bar value without a label and hatches the ring remainder on a raised base', () => {
  const progress = emit('progress');
  const iosMeter = readRuntime('ios', 'WerewolfMeter.swift');
  const androidMeter = readRuntime('android', 'WerewolfMeter.kt');

  assert.match(progress.swift, /if label != nil \|\| \(variant == \.bar && showValue && progressFraction != nil\) \{\n\s+HStack/);
  assert.match(progress.kotlin, /if \(label != null \|\| \(variant == WerewolfProgressVariant\.Bar && showValue && progressFraction != null\)\) \{/);
  assert.match(progress.swift, /track: trackStroke \?\? trackBackgroundColor \?\? \.clear/);
  assert.match(progress.kotlin, /trackColor = trackStroke \?: trackBackgroundColor \?: Color\.Transparent/);
  assert.doesNotMatch(JSON.stringify(readSpec('progress').tokens.variants.variant.circle), /color-background-gray/);

  assert.match(iosMeter, /shape\.stroke\(t\.colorBackgroundRaised, style: inner\)/);
  assert.match(iosMeter, /\.mask\(shape\.stroke\(style: inner\)\)/);
  assert.match(iosMeter, /var animatableData: AnimatablePair<Double, Double>/);
  assert.match(androidMeter, /drawContext\.canvas\.saveLayer/);
  assert.match(androidMeter, /blendMode = BlendMode\.SrcAtop/);
  assert.match(androidMeter, /private val MeterHatchSpacing = 6\.dp/);
});
