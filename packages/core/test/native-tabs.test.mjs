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
  assert.deepEqual([...spec.native.deferred.props].sort(), ['activationMode', 'dir', 'iconOnly', 'orientation', 'pending', 'pendingLabel']);
  assert.deepEqual(spec.native.deferred.components, ['TabsContent']);
  assert.deepEqual(spec.native.deferred.parts, ['content']);
  assert.deepEqual(spec.native.deferred.bindings, ['indicator.background-color', 'indicator.box-shadow']);
});

test('the selected tab mark slides, timed by the indicator part', () => {
  const tabs = splitSelect(resolveSpec(spec, options));
  assert.equal(tabs.group.selectSlides, true);
  const timing = new Set(tabs.item.combinations.flatMap(row => row.bindings.filter(binding => binding.part === 'indicator').map(binding => binding.property)));
  assert.deepEqual([...timing].sort(), ['transition-duration', 'transition-timing-function']);
});

test('slides goes only on the first shape of an overlay select item', () => {
  const misplaced = structuredClone(spec);
  misplaced.structure.item.children.reverse();
  assert.throws(() => checkNativeSpec(misplaced, options), /slides goes on the first child/);
  const untimed = structuredClone(spec);
  delete untimed.tokens.base.indicator;
  assert.throws(() => checkNativeSpec(untimed, options), /binds no transition-duration/);
});

test('an option inherits the group props its look depends on, and no others', () => {
  const tabs = splitSelect(resolveSpec(spec, options));
  assert.deepEqual(tabs.item.selectInherited, ['fullWidth', 'size', 'variant']);
  const group = splitSelect(resolveSpec(radio, options));
  assert.deepEqual(group.item.selectInherited ?? [], []);
});

test('swift: the list passes variant and size to its triggers, which are not trigger parameters', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfTabs<ListContent: View, ContentContent: View>: View|public struct WerewolfTabs<[^>]+>: View \{/);
  assert.match(swift, /public struct WerewolfTabsTrigger: View \{/);
  assert.match(swift, /WerewolfTabsSelection\(value: resolvedValue, select: select, fullWidth: fullWidth, size: size, variant: variant, markNamespace: markNamespace, markOffsetY: 0\)/);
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

test('swift: the mark is the trigger background and slides by matched geometry', () => {
  const { swift } = emitted();
  const trigger = swift.slice(swift.indexOf('private struct WerewolfTabsTriggerRendering'));
  assert.doesNotMatch(trigger, /ZStack\(alignment: \.bottom\) \{\n\s+if selected \{\n[\s\S]*?\n\s+HStack/);
  assert.match(trigger, /\.background\(alignment: \.bottom\) \{\n\s+ZStack\(alignment: \.bottom\) \{\n\s+if selected \{/);
  assert.match(trigger, /\.matchedGeometryEffect\(id: "mark", in: \$1\)/);
  assert.match(trigger, /\.animation\(indicatorTransitionTimingFunction[^\n]+value: selected\)/);
  assert.match(swift, /@Namespace private var markNamespace/);
  assert.match(swift, /markNamespace: selection\.markNamespace/);
  assert.match(swift, /\.zIndex\(checked \? 0 : 1\)/);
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

test('compose: the mark fills the trigger and slides from the tab selected before', () => {
  const code = emitted().kotlin.content;
  assert.match(code, /rememberWerewolfMarkSlide\(\)/);
  assert.match(code, /\.werewolfMarkBounds\(group\.markSlide, value\)/);
  assert.match(code, /\.zIndex\(if \(checked\) 0f else 1f\)/);
  assert.match(code, /\.matchParentSize\(\)\n\s+\.werewolfSlidingMark\(group\.markSlide, value, if \(reduced\) null else indicatorTransitionDuration, indicatorTransitionTimingFunction\.toCubicBezierEasing\(\)\)/);
  assert.match(code, /Modifier\.wrapContentHeight\(Alignment\.Bottom\)\.height\(markHeight\)/);
});

test('fullWidth stretches the list and shares the row equally between the triggers', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /fullWidth: Bool = false/);
  assert.equal(swift.match(/\.frame\(maxWidth: fullWidth \? \.infinity : nil\)/g)?.length, 2, 'the list and each trigger fill');
  assert.match(swift, /fullWidth: selection\.fullWidth/);
  const code = kotlin.content;
  assert.match(code, /fullWidth: Boolean = false/);
  assert.match(code, /if \(fullWidth\) \{\n\s+WerewolfEqualRow\(/);
  assert.match(code, /val fullWidth = group\.fullWidth/);
  assert.match(code, /\.then\(if \(fullWidth\) Modifier\.fillMaxWidth\(\) else Modifier\)/);
});

test('fills names a boolean prop', () => {
  const broken = structuredClone(spec);
  broken.structure.root.children[0].fills = 'variant';
  assert.throws(() => checkNativeSpec(broken, options), /fills by variant, which is not a boolean prop/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
