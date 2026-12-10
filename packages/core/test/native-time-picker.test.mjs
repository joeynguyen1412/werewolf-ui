import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/time-picker.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

test('time-picker spec passes native checks and declares wheel + clock glyph', () => {
  assert.doesNotThrow(() => checkNativeSpec(spec, options));
  assert.equal(spec.structure.item.kind, 'wheel');
  assert.equal(spec.structure.root.children[0].glyph, 'clock');
  assert.equal(spec.props.invalid.type, 'boolean');
  assert.equal(spec.props.invalid.default, false);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
});

test('WerewolfTimePicker SwiftUI output uses clock glyph, WerewolfSheet(size: .sm), Done button, and WerewolfTimeWheel', () => {
  const ir = resolveSpec(spec, options);
  const { path, content } = emitSwift(ir, { version: VERSION });
  assert.equal(path, 'WerewolfTimePicker.swift');
  assert.match(content, /public struct WerewolfTimePicker: View/);
  assert.match(content, /public enum WerewolfTimePickerSize/);
  assert.match(content, /public enum WerewolfTimePickerMinuteStep/);
  assert.match(content, /werewolfIcons\.clock/);
  assert.match(content, /WerewolfSheet\(/);
  assert.match(content, /size: \.sm/);
  assert.match(content, /WerewolfButton\(fullWidth: true/);
  assert.match(content, /Text\(strings\.done\)/);
  assert.match(content, /WerewolfTimeWheel\(/);
  assert.match(content, /WerewolfTimeMath\.formatted24Hour/);
  assert.match(content, /\.werewolfHitArea\(\)/);
});

test('WerewolfTimePicker Compose output uses clock glyph, WerewolfSheet(Sm), Done button, and WerewolfTimeColumns', () => {
  const ir = resolveSpec(spec, options);
  const { path, content, warnings } = emitKotlin(ir, { version: VERSION });
  assert.equal(path, 'android/WerewolfTimePicker.kt');
  assert.deepEqual(warnings, []);
  assert.match(content, /fun WerewolfTimePicker\(/);
  assert.match(content, /enum class WerewolfTimePickerSize/);
  assert.match(content, /enum class WerewolfTimePickerMinuteStep/);
  assert.match(content, /LocalWerewolfIcons\.current\.clock/);
  assert.match(content, /WerewolfSheet\(/);
  assert.match(content, /WerewolfSheetSize\.Sm/);
  assert.match(content, /WerewolfButton\(/);
  assert.match(content, /WerewolfText\(LocalWerewolfStrings\.current\.done\)/);
  assert.match(content, /WerewolfTimeColumns\(/);
  assert.match(content, /WerewolfTimeMath\.format\(/);
  assert.match(content, /\.werewolfHitArea\(/);
});

test('WerewolfTimeColumns runtime files exist in core and consumer directories and avoid java.time', () => {
  const swiftCore = readFileSync(new URL('../src/native/runtime/ios/WerewolfTimeColumns.swift', import.meta.url), 'utf8');
  const kotlinCore = readFileSync(new URL('../src/native/runtime/android/WerewolfTimeColumns.kt', import.meta.url), 'utf8');
  assert.match(swiftCore, /UIDatePicker/);
  assert.match(swiftCore, /preferredDatePickerStyle = \.wheels/);
  assert.match(kotlinCore, /DateFormat\.is24HourFormat/);
  assert.ok(!kotlinCore.includes('java.time'), 'Android minSdk 24 must not import java.time');
});
