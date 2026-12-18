import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/slider.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Slider spec is native ready, stable, and lists what v1 leaves out', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['formatValue', 'marks', 'name', 'orientation', 'showValue', 'thumbLabels']);
  assert.deepEqual(spec.native.deferred.parts, ['label']);
  assert.equal(spec.native.deferred.bindings, undefined);
  const { swift, kotlin } = emitted();
  assert.match(swift, /trackShadow: trackInsetShadow/);
  assert.match(kotlin.content, /trackShadow = trackInsetShadow/);
  assert.deepEqual(spec.behavior.range.haptics, 'haptics');
  assert.equal(spec.props.haptics.default, true);
  assert.deepEqual(spec.props.haptics.platforms, ['ios', 'android']);
});

test('swift: WerewolfSlider takes the addendum signature and hands the drawing to the runtime control', () => {
  const { swift } = emitted();
  assert.match(swift, /public enum WerewolfSliderVariant \{\s+case `default`\s+case steps\s+\}/);
  assert.doesNotMatch(swift, /WerewolfSliderOrientation/);
  assert.match(
    swift,
    /public init\(\s+label: String,\s+value: Double\? = nil,\s+defaultValue: Double = 0,\s+onValueChange: \(\(Double\) -> Void\)\? = nil,\s+onValueCommit: \(\(Double\) -> Void\)\? = nil,\s+min: Double = 0,\s+max: Double = 100,\s+step: Double = 1,\s+variant: WerewolfSliderVariant = \.default,\s+haptics: Bool = true\s+\)/,
  );
  assert.match(swift, /WerewolfSliderControl\(/);
  assert.match(swift, /snaps: variant == \.steps/);
  assert.match(swift, /haptics: haptics/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.keyboardFocus\(\$isFocused\)/);
  assert.match(swift, /@Environment\(\\\.isEnabled\) private var isEnabled/);
  assert.match(swift, /value \?\? current/);
});

test('swift: the tokens of the rail, the knob, the ticks and the value bubble come from the theme', () => {
  const { swift } = emitted();
  for (const token of [
    'colorBackgroundTrack', 'colorAccentDeep', 'colorIconDisabled', 'radiusFull', 'spacingMd', 'colorBackgroundKnob', 'borderWidth',
    'spacingLg', 'colorTextTertiary', 'spacing2xs', 'colorIconSecondary', 'colorBackgroundInverse', 'colorTextInverse', 'radiusElement',
    'shadowMed', 'fontSizeSm', 'fontFamilySans', 'spacingSm', 'spacingXs', 'colorFocusRing', 'colorBackgroundDisabled',
  ]) {
    assert.match(swift, new RegExp(`t\\.${token}\\b`), `swift ${token}`);
  }
  assert.match(swift, /return t\.shadowInset/);
});

test('compose: WerewolfSlider takes the addendum signature and hands the drawing to the runtime control', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /enum class WerewolfSliderVariant \{\s+Default,\s+Steps,\s+\}/);
  assert.doesNotMatch(code, /WerewolfSliderOrientation/);
  assert.match(
    code,
    /fun WerewolfSlider\(\s+label: String,\s+modifier: Modifier = Modifier,\s+value: Float\? = null,\s+defaultValue: Float = 0f,\s+onValueChange: \(\(Float\) -> Unit\)\? = null,\s+onValueCommit: \(\(Float\) -> Unit\)\? = null,\s+min: Float = 0f,\s+max: Float = 100f,\s+step: Float = 1f,\s+variant: WerewolfSliderVariant = WerewolfSliderVariant\.Default,\s+haptics: Boolean = true,\s+enabled: Boolean = true,\s+\)/,
  );
  assert.match(code, /WerewolfSliderControl\(/);
  assert.match(code, /snaps = variant == WerewolfSliderVariant\.Steps/);
  assert.match(code, /haptics = haptics/);
  assert.match(code, /enabled = enabled/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
  assert.match(code, /trackInsetShadow = t\.shadowInset/);
  for (const token of ['colorBackgroundTrack', 'colorAccentDeep', 'colorIconDisabled', 'radiusFull', 'spacingMd', 'colorBackgroundKnob', 'colorBackgroundInverse', 'colorTextInverse', 'shadowMed', 'colorFocusRing']) {
    assert.match(code, new RegExp(`t\\.${token}\\b`), `kotlin ${token}`);
  }
});

test('the generated slider owns no haptic, no gesture and no animation of its own', () => {
  const { swift, kotlin } = emitted();
  assert.doesNotMatch(swift, /FeedbackGenerator|sensoryFeedback|DragGesture|\.animation\(/);
  assert.doesNotMatch(kotlin.content, /performHapticFeedback|HapticFeedbackType|LocalHapticFeedback|detectHorizontalDragGestures|detectTapGestures|animate\w*AsState/);
});

test('the value and the events resolve between a controlled and an uncontrolled slider', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /onValueChange\?\(next\)/);
  assert.match(swift, /onValueCommit\?\(next\)/);
  assert.match(kotlin.content, /onValueChange\?\.invoke\(next\)/);
  assert.match(kotlin.content, /onValueCommit\?\.invoke\(next\)/);
  assert.match(kotlin.content, /remember \{ mutableStateOf\(defaultValue\) \}/);
});

test('native examples cover Slider in Swift and Kotlin', () => {
  assert.ok(spec.native.examples.length >= 4);
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfSlider\(label: "/);
    assert.match(example.kotlin, /WerewolfSlider\(label = "/);
  }
  assert.ok(spec.native.examples.some((example) => /haptics: false/.test(example.swift) && /haptics = false/.test(example.kotlin)));
});

test('both outputs pass generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
