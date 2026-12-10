import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/checkbox.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Checkbox spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['name', 'requiredText', 'value']);
  assert.deepEqual(spec.native.deferred.checked, ['indeterminate']);
  assert.equal(spec.props.indeterminate.type, 'boolean');
  assert.deepEqual(spec.props.indeterminate.platforms, ['ios', 'android']);
});

test('the marks are check and minus icons, shown by checked and indeterminate', () => {
  const marks = spec.structure.root.children[0].children;
  assert.deepEqual(marks.map((node) => [node.kind, node.glyph, node.when]), [
    ['icon', 'check', 'checked'],
    ['icon', 'minus', 'indeterminate'],
  ]);
});

test('swift: a button with the toggle trait whose value is checked, unchecked or mixed', () => {
  const { swift } = emitted();
  assert.match(swift, /werewolfIcons\.check/);
  assert.match(swift, /werewolfIcons\.minus/);
  assert.match(swift, /indeterminate: Bool = false/);
  assert.match(swift, /\.werewolfToggleTrait\(\)/);
  assert.match(swift, /\.accessibilityValue\(Text\(resolvedIndeterminate \? strings\.mixed : resolvedChecked \? strings\.checked : strings\.unchecked\)\)/);
  assert.doesNotMatch(swift, /"On" : "Off"/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.werewolfPressScale\(/);
});

test('swift: a press on a partly on box turns it on, and an uncontrolled box leaves the partly on state', () => {
  const { swift } = emitted();
  assert.match(swift, /onToggle: \{ toggleBinding\.wrappedValue = resolvedIndeterminate \? true : !toggleBinding\.wrappedValue \}/);
  assert.match(swift, /@State private var storedIndeterminate: Bool/);
  assert.match(swift, /if isOn != nil \|\| onCheckedChange != nil \{ return indeterminate \}\n\s+return storedIndeterminate/);
});

test('swift: the partly on state wins over checked for the marks and the fill', () => {
  const { swift } = emitted();
  assert.match(swift, /checked: resolvedChecked && !resolvedIndeterminate/);
});

test('compose: triStateToggleable with Role.Checkbox, partly on first', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /import androidx\.compose\.foundation\.selection\.triStateToggleable/);
  assert.match(code, /import androidx\.compose\.ui\.state\.ToggleableState/);
  assert.match(code, /triStateToggleable\(\n\s+state = if \(indeterminate\) ToggleableState\.Indeterminate else if \(checked\) ToggleableState\.On else ToggleableState\.Off,/);
  assert.match(code, /role = Role\.Checkbox,/);
  assert.match(code, /onClick = \{ onCheckedChange\(indeterminate \|\| !checked\) \}/);
  assert.match(code, /LocalWerewolfIcons\.current\.check/);
  assert.match(code, /LocalWerewolfIcons\.current\.minus/);
  assert.doesNotMatch(code, /toggleable\(/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('compose: the uncontrolled form clears the partly on state on the first press', () => {
  const { kotlin } = emitted();
  assert.match(kotlin.content, /var mixed by remember \{ mutableStateOf\(indeterminate\) \}/);
  assert.match(kotlin.content, /onCheckedChange = \{ mixed = false; checked = it \}/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
