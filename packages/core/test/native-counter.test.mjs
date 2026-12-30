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
const spec = JSON.parse(readFileSync(new URL('../../../components/counter.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Counter spec passes the native completeness checks and lists what is deferred', () => {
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
  });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['name', 'required']);
  assert.deepEqual(spec.native.deferred.keyboard, ['ArrowUp / ArrowDown', 'Home / End', 'Enter']);
});

test('splitting a step component gives a group and two buttons that keep their own parts', () => {
  const ir = resolveSpec(spec, options);
  const { group, decrement, increment } = splitStep(ir);
  const parts = (value) => [...new Set(value.combinations.flatMap(row => row.bindings.map(binding => binding.part)))].sort();
  assert.deepEqual(parts(group), ['input', 'root']);
  assert.deepEqual(parts(decrement), ['decrement', 'decrementIcon']);
  assert.deepEqual(parts(increment), ['increment', 'incrementIcon']);
  assert.equal(decrement.name, 'counter-decrement');
  assert.ok(decrement.props.onPress);
});

test('swift: controlled and uncontrolled forms, clamped steps and the min and max limits', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfCounter: View \{/);
  assert.match(swift, /value: Double,\n\s+onValueChange: @escaping \(Double\) -> Void,\n\s+min: Double = 0,\n\s+max: Double\? = nil,\n\s+step: Double = 1,/);
  assert.match(swift, /defaultValue: Double = 0,\n\s+onValueChange: \(\(Double\) -> Void\)\? = nil,/);
  assert.match(swift, /let next = Swift\.max\(capped, min\)/);
  assert.match(swift, /atMin: resolvedValue <= min/);
  assert.match(swift, /atMax: max\.map \{ resolvedValue >= \$0 \} \?\? false/);
  assert.doesNotMatch(swift, /public struct WerewolfCounter(Decrement|Increment)/);
  assert.match(swift, /private struct WerewolfCounterDecrement: View \{/);
  assert.match(swift, /\.disabled\(atMin\)/);
  assert.match(swift, /\.accessibilityLabel\(decrementLabel\)/);
  assert.match(swift, /\.accessibilityAdjustableAction \{ stepFromAccessibility\(\$0\) \}/);
  assert.match(swift, /werewolfIcons\.plus/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.werewolfPressScale\(/);
});

test('compose: the same rules on the callback, with a remembered value when uncontrolled', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfCounter\(\n\s+value: Float,\n\s+onValueChange: \(Float\) -> Unit,/);
  assert.match(code, /max: Float\? = null,/);
  assert.match(code, /defaultValue: Float = 0f,\n\s+modifier: Modifier = Modifier,\n\s+onValueChange: \(Float\) -> Unit = \{\},/);
  // coerceIn throws when max is below min, so the upper bound never drops under min.
  assert.match(code, /var value by remember \{ mutableStateOf\(defaultValue\.coerceIn\(min, maxOf\(min, max \?: Float\.POSITIVE_INFINITY\)\)\) \}/);
  assert.match(code, /val next = moved\.coerceIn\(min, maxOf\(min, max \?: Float\.POSITIVE_INFINITY\)\)/);
  assert.match(code, /private fun WerewolfCounterDecrement\(/);
  assert.match(code, /enabled = enabled && !atMin,/);
  assert.match(code, /contentDescription = decrementLabel/);
  assert.match(code, /LocalWerewolfIcons\.current\.plus/);
  assert.match(code, /if \(!readOnly\) \{/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('the value is the element a screen reader reads and adjusts', () => {
  const { swift, kotlin } = emitted();
  // VoiceOver never lands on a container that contains elements, so the value text carries the adjustable action.
  assert.match(swift, /Text\(formattedValue\)\n(?:\s+\..*\n)*?\s+\.accessibilityAdjustableAction \{ stepFromAccessibility\(\$0\) \}/);
  assert.doesNotMatch(swift, /Text\(formattedValue\)\n(?:\s+\..*\n)*?\s+\.accessibilityHidden\(true\)/);
  assert.doesNotMatch(swift, /\.accessibilityElement\(children: \.contain\)\n\s+\.accessibilityValue/);
  const code = kotlin.content;
  assert.match(code, /text = formattedValue,\n\s+modifier = Modifier\.widthIn\(min = inputMinWidth\)\.clearAndSetSemantics \{\n\s+stateDescription = formattedValue\n\s+if \(enabled && !readOnly\) \{\n\s+progressBarRangeInfo = ProgressBarRangeInfo\(value, min\.\.maxOf\(min, max \?: Float\.MAX_VALUE\)\)\n\s+setProgress \{ target -> if \(target > value && !atMax\) onStep\(1f\) else if \(target < value && !atMin\) onStep\(-1f\); true \}/);
});
