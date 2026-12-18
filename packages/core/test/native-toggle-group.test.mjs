import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/toggle-group.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the ToggleGroup spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.behavior.select, { prop: 'value', default: 'defaultValue', event: 'onValueChange', item: 'root', clearable: true });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['dir', 'loop', 'type']);
  assert.deepEqual(spec.native.deferred.type, ['multiple']);
  assert.deepEqual(spec.native.deferred.keyboard, ['ArrowLeft, ArrowRight', 'ArrowUp, ArrowDown', 'Home, End']);
});

test('a deferred keyboard row must name a keys entry of the spec', () => {
  const broken = structuredClone(spec);
  broken.native.deferred.keyboard = ['PageUp'];
  assert.throws(() => checkNativeSpec(broken, options), /keyboard/);
});

test('swift: the group and the item are two public views, and the item has the toggle look', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfToggleGroup<ItemsContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfToggleGroupItem: View \{/);
  assert.doesNotMatch(swift, /WerewolfToggleGroupType/);
  assert.match(swift, /WerewolfToggleGroupSelection\(value: resolvedValue, select: select, size: size, variant: variant, markNamespace: markNamespace\)/);
  assert.match(swift, /selected: checked/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
});

test('swift: pressing the picked item clears the value, and an uncontrolled group forgets it', () => {
  const { swift } = emitted();
  assert.match(swift, /let next = picked == resolvedValue \? "" : picked/);
  assert.match(swift, /if let onValueChange \{ onValueChange\(next\) \}\n\s+else \{ storedValue = next\.isEmpty \? nil : next \}/);
});

test('compose: the same clearing rule on the callback and the stored value', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /ToggleGroupSelection\(value, \{ onValueChange\(if \(it == value\) "" else it\) \}, enabled, size, variant, rememberWerewolfMarkSlide\(\)\)/);
  assert.match(code, /onValueChange = \{ value = it\.ifEmpty \{ null \} \}/);
  assert.match(code, /role = Role\.RadioButton,/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('swift: an item takes iconOnly and accessibilityLabel, and a label alone is enough', () => {
  const { swift } = emitted();
  const item = swift.slice(swift.indexOf('public struct WerewolfToggleGroupItem'), swift.indexOf('private struct WerewolfToggleGroupItemRendering'));
  assert.match(item, /public init<Label: View>\(\n\s+value: String,\n\s+label: Label,/);
  assert.match(item, /accessibilityLabel: String = "",/);
  assert.match(item, /iconOnly: Bool = false/);
});
