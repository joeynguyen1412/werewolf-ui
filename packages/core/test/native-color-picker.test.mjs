import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/color-picker.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfColorPickerRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfColorPickerRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the ColorPicker spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['align', 'brightnessLabel', 'children', 'name', 'saturationLabel']);
  assert.deepEqual(spec.props.label.platforms, ['ios', 'android']);
});

test('swift: emits WerewolfColorPicker with variants, sizes, and WerewolfColorPickerControl', () => {
  const { swift } = emitted();
  assert.match(swift, /public enum WerewolfColorPickerVariant \{/);
  assert.match(swift, /public enum WerewolfColorPickerSize \{/);
  assert.match(swift, /public struct WerewolfColorPicker: View \{/);
  assert.match(swift, /WerewolfColorPickerControl\(/);
  assert.match(swift, /defaultValue: String = ""/);
});

test('compose: emits WerewolfColorPicker with variants, sizes, and WerewolfColorPickerControl', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /enum class WerewolfColorPickerVariant \{/);
  assert.match(code, /enum class WerewolfColorPickerSize \{/);
  assert.match(code, /fun WerewolfColorPicker\(/);
  assert.match(code, /WerewolfColorPickerControl\(/);
  assert.match(code, /defaultValue: String = ""/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('native runtimes style the hue handle like Slider (raised knob with grip line) and handle drag gestures', () => {
  assert.match(iosRuntime, /DragGesture\(/);
  assert.match(iosRuntime, /t\.radiusInner/);
  assert.match(iosRuntime, /t\.colorBorder/);
  assert.match(iosRuntime, /t\.spacing2xs/);
  assert.match(androidRuntime, /detectHorizontalDragGestures/);
  assert.match(androidRuntime, /detectDragGestures/);
  assert.match(androidRuntime, /werewolfCornerShape\(t\.radiusInner\)/);
  assert.match(androidRuntime, /t\.spacing2xs/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('Android picker gestures read the latest colour and the thumbs ignore the layout direction', () => {
  assert.match(androidRuntime, /val currentHsv by rememberUpdatedState\(hsv\)/);
  assert.doesNotMatch(androidRuntime, /pointerInput\(enabled, hsv/);
  assert.doesNotMatch(androidRuntime, /onHsvChange\(WerewolfHsv\((hsv\.h, s, v|f \* 359f, hsv\.s)/);
  assert.doesNotMatch(androidRuntime, /\.offset\(x = /);
  assert.equal((androidRuntime.match(/\.absoluteOffset\(x = /g) ?? []).length, 2);
});

test('Android hue row is adjustable with TalkBack', () => {
  assert.match(androidRuntime, /progressBarRangeInfo = ProgressBarRangeInfo\(hsv\.h, 0f\.\.359f, steps = 0\)/);
  assert.match(androidRuntime, /setProgress \{ target ->/);
});

test('iOS picker gestures count x from the leading edge in a right-to-left layout', () => {
  assert.match(iosRuntime, /@Environment\(\\\.layoutDirection\) private var direction/);
  assert.match(iosRuntime, /direction == \.rightToLeft \? width - x : x/);
  assert.match(iosRuntime, /leading\(gesture\.location\.x, width: w\) \/ w/);
  assert.match(iosRuntime, /leading\(gesture\.location\.x, width: w\) - thumbSize \/ 2/);
  assert.equal((iosRuntime.match(/gesture\.location\.x/g) ?? []).length, 2);
});

test('iOS hue row is adjustable with VoiceOver', () => {
  assert.match(iosRuntime, /\.accessibilityAdjustableAction \{ direction in/);
  assert.match(iosRuntime, /case \.increment: apply\(WerewolfHsv\(h: min\(hsv\.h \+ step, 359\)/);
});
