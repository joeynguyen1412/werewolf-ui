import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/calendar.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Calendar spec is native ready, stable, and documents captionLayout v1 behavior', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['locale', 'numberOfMonths']);
  assert.deepEqual(spec.native.deferred.captionLayout, ['dropdown', 'dropdown-months', 'dropdown-years']);
  assert.match(spec.props.captionLayout.description, /On native v1, all captionLayout values/);
});

test('swift: WerewolfCalendar emits WerewolfCalendarMode and hands rendering to WerewolfCalendarGrid', () => {
  const { swift } = emitted();
  assert.match(swift, /public enum WerewolfCalendarMode \{\s+case single\s+case range\s+\}/);
  assert.match(swift, /public struct WerewolfCalendar: View/);
  assert.match(swift, /mode: WerewolfCalendarMode = \.single/);
  assert.match(swift, /value: WerewolfDatePickerValue\? = nil/);
  assert.match(swift, /defaultValue: WerewolfDatePickerValue\? = nil/);
  assert.match(swift, /onValueChange: \(\(WerewolfDatePickerValue\?\) -> Void\)\? = nil/);
  assert.match(swift, /WerewolfCalendarGrid\(/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /@Environment\(\\\.isEnabled\) private var isEnabled/);
});

test('compose: WerewolfCalendar emits WerewolfCalendarMode and hands rendering to WerewolfCalendarGrid', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /enum class WerewolfCalendarMode \{\s+Single,\s+Range,\s+\}/);
  assert.match(code, /fun WerewolfCalendar\(/);
  assert.match(code, /mode: WerewolfCalendarMode = WerewolfCalendarMode\.Single/);
  assert.match(code, /value: WerewolfDatePickerValue\? = null/);
  assert.match(code, /defaultValue: WerewolfDatePickerValue\? = null/);
  assert.match(code, /onValueChange: \(\(WerewolfDatePickerValue\?\) -> Unit\)\? = null/);
  assert.match(code, /enabled: Boolean = true/);
  assert.match(code, /WerewolfCalendarGrid\(/);
  assert.doesNotMatch(code, /androidx\.compose\.material|java\.time/);
});

test('Calendar runtime on Android uses java.util.Calendar and zero java.time', () => {
  const mathKt = readFileSync(new URL('../src/native/runtime/android/WerewolfCalendarMath.kt', import.meta.url), 'utf8');
  const gridKt = readFileSync(new URL('../src/native/runtime/android/WerewolfCalendarGrid.kt', import.meta.url), 'utf8');
  assert.match(mathKt, /java\.util\.Calendar/);
  assert.doesNotMatch(mathKt, /java\.time/);
  assert.doesNotMatch(gridKt, /java\.time/);
});

test('native examples cover Calendar in Swift and Kotlin', () => {
  assert.ok(spec.native.examples.length >= 3);
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfCalendar\(/);
    assert.match(example.kotlin, /WerewolfCalendar\(/);
  }
});

test('both outputs pass generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('a controlled Calendar that clears its value to nil shows no selection on both platforms', () => {
  const { swift, kotlin: kotlinFile } = emitted();
  const kotlin = kotlinFile.content;
  assert.doesNotMatch(swift, /value \?\? current/);
  assert.match(swift, /@State private var latch = WerewolfControlLatch\(\)/);
  assert.match(swift, /value: latch\.see\(value != nil\) \? value : current,/);
  assert.match(swift, /if !latch\.see\(value != nil\) \{ current = next \}/);
  assert.doesNotMatch(kotlin, /value \?: current/);
  assert.match(kotlin, /val latch = remember \{ WerewolfControlLatch\(\) \}/);
  assert.match(kotlin, /value = if \(latch\.see\(value != null\)\) value else current,/);
  assert.match(kotlin, /if \(!latch\.see\(value != null\)\) current = next/);
  const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfCalendarMath.swift', import.meta.url), 'utf8');
  const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfCalendarMath.kt', import.meta.url), 'utf8');
  assert.match(iosRuntime, /public final class WerewolfControlLatch/);
  assert.match(androidRuntime, /class WerewolfControlLatch/);
});
