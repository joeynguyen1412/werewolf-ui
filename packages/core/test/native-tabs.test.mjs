import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { splitSelect } from '../src/native/mapping/select.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/tabs.spec.json', import.meta.url), 'utf8'));
const radio = JSON.parse(readFileSync(new URL('../../../components/radio-group.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Tabs spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.behavior.select, { prop: 'value', default: 'defaultValue', event: 'onValueChange', item: 'trigger' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['activationMode', 'fullWidth', 'iconOnly', 'orientation', 'pending', 'pendingLabel']);
  assert.deepEqual(spec.native.deferred.components, ['TabsContent']);
  assert.deepEqual(spec.native.deferred.parts, ['indicator', 'content']);
});

test('an option inherits the group props its look depends on, and no others', () => {
  const tabs = splitSelect(resolveSpec(spec, options));
  assert.deepEqual(tabs.item.selectInherited, ['size', 'variant']);
  const group = splitSelect(resolveSpec(radio, options));
  assert.deepEqual(group.item.selectInherited ?? [], []);
});

test('swift: the list passes variant and size to its triggers, which are not trigger parameters', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfTabs<ListContent: View, ContentContent: View>: View|public struct WerewolfTabs<[^>]+>: View \{/);
  assert.match(swift, /public struct WerewolfTabsTrigger: View \{/);
  assert.match(swift, /WerewolfTabsSelection\(value: resolvedValue, select: select, size: size, variant: variant\)/);
  assert.match(swift, /size: selection\.size, variant: selection\.variant/);
  const trigger = swift.slice(swift.indexOf('public struct WerewolfTabsTrigger'), swift.indexOf('private struct WerewolfTabsTriggerRendering'));
  assert.doesNotMatch(trigger, /size: WerewolfTabsSize|variant: WerewolfTabsVariant/);
  assert.match(swift, /selected: checked/);
  assert.match(swift, /\.accessibilityAddTraits\(checked \? \.isSelected : \[\]\)/);
});

test('swift: the underline list draws its bottom border and the mark is a shape behind the label', () => {
  const { swift } = emitted();
  assert.match(swift, /\.overlay\(alignment: \.bottom\)/);
  assert.match(swift, /if selected \{/);
});

test('compose: triggers read the list context and the mark and the bottom border are drawn', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfTabsTrigger\(\n\s+value: String,/);
  assert.match(code, /val size = group\.size\n\s+val variant = group\.variant|val variant = group\.variant\n\s+val size = group\.size/);
  assert.match(code, /val selected = checked/);
  assert.match(code, /role = Role\.Tab,/);
  assert.match(code, /drawBehind/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
