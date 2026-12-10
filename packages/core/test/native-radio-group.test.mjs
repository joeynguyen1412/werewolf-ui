import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/radio-group.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the RadioGroup spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['name', 'required', 'variant']);
  assert.deepEqual(spec.native.deferred.variant, ['card']);
  assert.deepEqual(spec.native.deferred.bindings, ['row-gap']);
  assert.deepEqual(spec.behavior.select, { prop: 'value', default: 'defaultValue', event: 'onValueChange', item: 'item' });
});

test('swift: the group and the option are two public views in one file', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfRadioGroup<ItemsContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfRadioGroupItem: View \{/);
  assert.match(swift, /public enum WerewolfRadioGroupOrientation \{\n\s+case vertical\n\s+case horizontal\n\}/);
  assert.doesNotMatch(swift, /WerewolfRadioGroupVariant/);
  assert.match(swift, /value: String\?,\n\s+onValueChange: @escaping \(String\) -> Void,/);
  assert.match(swift, /defaultValue: String\? = nil,/);
  assert.match(swift, /@ViewBuilder items: \(\) -> ItemsContent/);
});

test('swift: the group hands the picked value and the pick action to its options and keeps them together', () => {
  const { swift } = emitted();
  assert.match(swift, /\.environment\(\\\.werewolfRadioGroup, WerewolfRadioGroupSelection\(value: resolvedValue, select: select\)\)/);
  assert.match(swift, /\.accessibilityElement\(children: \.contain\)/);
  assert.match(swift, /@State private var storedValue: String\?/);
  assert.match(swift, /if onValueChange != nil \{ return value \}\n\s+return storedValue/);
  assert.match(swift, /storedValue = picked/);
});

test('swift: an option is selected when its value is the picked one, and reads selected or not selected', () => {
  const { swift } = emitted();
  assert.match(swift, /@Environment\(\\\.werewolfRadioGroup\) private var selection/);
  assert.match(swift, /value: String,\n\s+label: Label,/);
  assert.match(swift, /private var checked: Bool \{\n\s+selection\.value == value\n\s+\}/);
  assert.match(swift, /Toggle\(isOn: Binding\(get: \{ checked \}, set: \{ _ in selection\.select\(value\) \}\)\)/);
  assert.match(swift, /\.accessibilityAddTraits\(checked \? \.isSelected : \[\]\)/);
  assert.match(swift, /\.accessibilityValue\(Text\(checked \? strings\.selected : strings\.notSelected\)\)/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.werewolfPressScale\(/);
  assert.match(swift, /werewolfIcons|Circle\(\)/);
});

test('swift: neither view takes checked or the picked value as a stored option parameter', () => {
  const { swift } = emitted();
  const item = swift.slice(swift.indexOf('public struct WerewolfRadioGroupItem'), swift.indexOf('private struct WerewolfRadioGroupItemRendering'));
  assert.doesNotMatch(item, /checked: Bool,|onValueChange|defaultValue/);
});

test('compose: selectableGroup on the group and selectable with Role.RadioButton on the option', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /import androidx\.compose\.foundation\.selection\.selectableGroup/);
  assert.match(code, /import androidx\.compose\.foundation\.selection\.selectable/);
  assert.match(code, /fun WerewolfRadioGroup\(\n\s+value: String\?,\n\s+onValueChange: \(String\) -> Unit,/);
  assert.match(code, /fun WerewolfRadioGroup\(\n\s+defaultValue: String\? = null,/);
  assert.match(code, /fun WerewolfRadioGroupItem\(\n\s+value: String,/);
  assert.match(code, /CompositionLocalProvider\(LocalWerewolfRadioGroup provides WerewolfRadioGroupSelection\(value, onValueChange, enabled\)\)/);
  assert.match(code, /\.selectableGroup\(\)/);
  assert.match(code, /selectable\(\n\s+selected = checked,/);
  assert.match(code, /role = Role\.RadioButton,/);
  assert.match(code, /enabled = isEnabled,/);
  assert.match(code, /val isEnabled = enabled && group\.enabled/);
  assert.match(code, /onClick = \{ group\.onValueChange\(value\) \}/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('the same IR gives the same files twice', () => {
  const first = emitted();
  const second = emitted();
  assert.equal(first.swift, second.swift);
  assert.equal(first.kotlin.content, second.kotlin.content);
});
