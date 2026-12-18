import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { splitStep } from '../src/native/mapping/step.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/number-input.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the NumberInput spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.behavior.step, {
    prop: 'value',
    default: 'defaultValue',
    event: 'onValueChange',
    min: 'min',
    max: 'max',
    step: 'step',
    decrement: 'decrement',
    increment: 'increment',
    display: 'input',
    nullable: true,
    clampOnBlur: 'clampOnBlur',
  });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['formatOptions', 'largeStep', 'locale', 'name', 'required', 'scrub']);
  assert.deepEqual(spec.native.deferred.parts, ['scrubber']);
  assert.deepEqual(spec.native.deferred.states, ['dragging']);
  assert.deepEqual(spec.native.deferred.keyboard, ['ArrowUp / ArrowDown', 'PageUp / PageDown', 'Home / End', 'Escape']);
});

test('splitting NumberInput keeps the field group and the two stacked chevron buttons', () => {
  const ir = resolveSpec(spec, options);
  const { group, decrement, increment } = splitStep(ir);
  const parts = (value) => [...new Set(value.combinations.flatMap(row => row.bindings.map(binding => binding.part)))].sort();
  assert.deepEqual(parts(group), ['input', 'placeholder', 'root', 'stepButtons', 'stepDivider', 'stepRule']);
  assert.deepEqual(parts(decrement), ['decrement', 'decrementIcon']);
  assert.deepEqual(parts(increment), ['increment', 'incrementIcon']);
  assert.equal(decrement.name, 'number-input-decrement');
  assert.equal(increment.name, 'number-input-increment');
});

test('swift: controlled and uncontrolled Double? forms, decimal field, stacked chevrons and clampOnBlur', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfNumberInput: View \{/);
  assert.match(swift, /value: Double\?,\n\s+onValueChange: @escaping \(Double\?\) -> Void,/);
  assert.match(swift, /defaultValue: Double\? = nil,\n\s+onValueChange: \(\(Double\?\) -> Void\)\? = nil,/);
  assert.match(swift, /min: Double\? = nil,\n\s+max: Double\? = nil,\n\s+step: Double = 1,/);
  assert.match(swift, /TextField\("", text: fieldText\)/);
  assert.match(swift, /\.keyboardType\(\(min \?\? -1\) < 0 \? \.numbersAndPunctuation : \.decimalPad\)/);
  assert.match(swift, /private func commitDraft\(\)/);
  // A step while the field has focus must reach the draft too, or the blur commit puts the old number back.
  assert.match(swift, /\.onChange\(of: current\) \{ next in if !isFocused \|\| WerewolfNumberText\.parse\(draftText\) != next \{ draftText = formatNumber\(next\)/);
  assert.match(swift, /if showStepButtons && !readOnly \{/);
  assert.match(swift, /werewolfIcons\.chevronUp/);
  assert.match(swift, /werewolfIcons\.chevronDown/);
  assert.match(swift, /\.accessibilityAdjustableAction \{ stepFromAccessibility\(\$0\) \}/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.werewolfOverlay\(/);
});

test('compose: controlled and uncontrolled Float? forms, decimal BasicTextField, stacked chevrons and clampOnBlur', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfNumberInput\(\n\s+value: Float\?,\n\s+onValueChange: \(Float\?\) -> Unit,/);
  assert.match(code, /defaultValue: Float\? = null,[\s\S]*modifier: Modifier = Modifier,\n\s+onValueChange: \(Float\?\) -> Unit = \{\},/);
  assert.match(code, /min: Float\? = null,/);
  assert.match(code, /max: Float\? = null,/);
  assert.match(code, /step: Float = 1f,/);
  assert.match(code, /BasicTextField\(/);
  assert.match(code, /KeyboardType\.Decimal/);
  assert.match(code, /ImeAction\.Done/);
  assert.match(code, /if \(showStepButtons && !readOnly\) \{/);
  assert.match(code, /LocalWerewolfIcons\.current\.chevronUp/);
  assert.match(code, /LocalWerewolfIcons\.current\.chevronDown/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('the stacked step buttons share the field height and add no hit area of their own', () => {
  const { swift, kotlin } = emitted();
  const code = kotlin.content;
  for (const direction of ['Increment', 'Decrement']) {
    const swiftRendering = swift.slice(swift.indexOf(`private struct WerewolfNumberInput${direction}Rendering: View {`));
    assert.doesNotMatch(swiftRendering.slice(0, swiftRendering.indexOf('private var stateKey')), /\.werewolfHitArea\(\)/, direction);
    const kotlinButton = code.slice(code.indexOf(`fun WerewolfNumberInput${direction}(`));
    assert.doesNotMatch(kotlinButton.slice(0, kotlinButton.indexOf('\n}\n')), /\.werewolfHitArea\(\)/, direction);
  }
  // The field itself keeps the hit area on both platforms.
  assert.match(swift, /\.frame\(maxWidth: \.infinity, alignment: \.leading\)\n\s+\.werewolfHitArea\(\)/);
  assert.match(code, /\.werewolfHitArea\(\)\n(?:\s+\..*\n)*?\s+\.height\(IntrinsicSize\.Min\)/);
});

test('a comma typed as the decimal point and a minus key reach the value', () => {
  const { swift, kotlin } = emitted();
  const code = kotlin.content;
  assert.match(swift, /guard let parsed = WerewolfNumberText\.parse\(trimmed\) else \{/);
  assert.match(swift, /\.keyboardType\(\(min \?\? -1\) < 0 \? \.numbersAndPunctuation : \.decimalPad\)/);
  assert.match(code, /val parsed = WerewolfNumberText\.parse\(trimmed\)/);
  assert.match(code, /^import dev\.werewolfui\.runtime\.WerewolfNumberText$/m);
  const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfRangeMath.swift', import.meta.url), 'utf8');
  const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfRangeMath.kt', import.meta.url), 'utf8');
  assert.match(iosRuntime, /if let separator = decimalSeparator, separator != "\." \{\n\s+trimmed = trimmed\.replacingOccurrences\(of: separator, with: "\."\)/);
  assert.match(androidRuntime, /if \(decimalSeparator != '\.'\) trimmed = trimmed\.replace\(decimalSeparator, '\.'\)/);
});
