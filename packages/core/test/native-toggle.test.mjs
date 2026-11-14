import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/toggle.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Toggle spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.behavior.toggle, { prop: 'pressed', default: 'defaultPressed', event: 'onPressedChange', on: 'press' });
  assert.deepEqual(spec.props.label.platforms, ['ios', 'android']);
  assert.deepEqual(spec.props.accessibilityLabel.platforms, ['ios', 'android']);
});

test('swift: pressed, onPressedChange and defaultPressed follow the web names and the on look is derived', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfToggle: View \{/);
  assert.match(swift, /pressed: Bool,\n\s+onPressedChange: @escaping \(Bool\) -> Void,/);
  assert.match(swift, /defaultPressed: Bool = false/);
  assert.match(swift, /isOn: Binding<Bool>/);
  assert.match(swift, /selected: resolvedChecked/);
  assert.doesNotMatch(swift, /selected: Bool = false/);
  assert.doesNotMatch(swift, /pressed: pressed/);
  assert.match(swift, /\.werewolfToggleTrait\(\)/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.werewolfPressScale\(/);
});

test('compose: toggleable on the pressed prop, with the interaction state under another name', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfToggle\(\n\s+pressed: Boolean,\n\s+onPressedChange: \(Boolean\) -> Unit,/);
  assert.match(code, /defaultPressed: Boolean = false,/);
  assert.match(code, /val pressedNow by interactionSource\.collectIsPressedAsState\(\)/);
  assert.doesNotMatch(code, /val pressed by interactionSource/);
  assert.match(code, /value = pressed,/);
  assert.match(code, /role = Role\.Button,/);
  assert.match(code, /if \(pressed && pressedNow\)|if \(pressedNow\)/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
