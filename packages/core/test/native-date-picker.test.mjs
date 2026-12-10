import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/date-picker.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

test('date-picker spec passes native checks, declares calendar leaf + glyph, invalid prop, and captionLayout v1 note', () => {
  assert.doesNotThrow(() => checkNativeSpec(spec, options));
  assert.equal(spec.structure.item.kind, 'calendar');
  assert.equal(spec.structure.root.children[0].glyph, 'calendar');
  assert.equal(spec.props.invalid.type, 'boolean');
  assert.equal(spec.props.invalid.default, false);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['calendar', 'sheet', 'button']);
  assert.deepEqual(spec.native.deferred.captionLayout, ['dropdown', 'dropdown-months', 'dropdown-years']);
  assert.match(spec.props.captionLayout.description, /On native v1, all captionLayout values/);
});

test('WerewolfDatePicker SwiftUI output uses calendar glyph, WerewolfSheet(size: .lg), WerewolfCalendar, and range draft footer', () => {
  const ir = resolveSpec(spec, options);
  const { path, content } = emitSwift(ir, { version: VERSION });
  assert.equal(path, 'WerewolfDatePicker.swift');
  assert.match(content, /public struct WerewolfDatePicker: View/);
  assert.match(content, /public enum WerewolfDatePickerSize/);
  assert.match(content, /werewolfIcons\.calendar/);
  assert.match(content, /WerewolfSheet\(/);
  assert.match(content, /size: \.lg/);
  assert.match(content, /WerewolfCalendar\(/);
  assert.match(content, /WerewolfCalendarMath\.displayText/);
  assert.match(content, /Text\(strings\.clear\)/);
  assert.match(content, /Text\(strings\.done\)/);
  assert.match(content, /\.werewolfHitArea\(\)/);
  assert.deepEqual(checkOutputRules(content, ir, 'swift'), []);
});

test('WerewolfDatePicker Compose output uses calendar glyph, WerewolfSheet(Lg), WerewolfCalendar, and range draft footer', () => {
  const ir = resolveSpec(spec, options);
  const { path, content, warnings } = emitKotlin(ir, { version: VERSION });
  assert.equal(path, 'android/WerewolfDatePicker.kt');
  assert.deepEqual(warnings, []);
  assert.match(content, /fun WerewolfDatePicker\(/);
  assert.match(content, /enum class WerewolfDatePickerSize/);
  assert.match(content, /LocalWerewolfIcons\.current\.calendar/);
  assert.match(content, /WerewolfSheet\(/);
  assert.match(content, /WerewolfSheetSize\.Lg/);
  assert.match(content, /WerewolfCalendar\(/);
  assert.match(content, /WerewolfCalendarMath\.displayText/);
  assert.match(content, /WerewolfText\(LocalWerewolfStrings\.current\.clear\)/);
  assert.match(content, /WerewolfText\(LocalWerewolfStrings\.current\.done\)/);
  assert.match(content, /\.werewolfHitArea\(/);
  assert.doesNotMatch(content, /androidx\.compose\.material|java\.time/);
  assert.deepEqual(checkOutputRules(content, ir, 'kotlin'), []);
});

test('native examples cover DatePicker in Swift and Kotlin', () => {
  assert.ok(spec.native.examples.length >= 2);
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfDatePicker\(/);
    assert.match(example.kotlin, /WerewolfDatePicker\(/);
  }
});
