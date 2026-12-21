import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { pressParts, withoutPressStates } from '../src/native/mapping/press.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const spec = JSON.parse(read('../../../components/toast.spec.json'));
const schema = JSON.parse(read('../../../components/spec.schema.json'));
const runtime = (platform, file) => read(`../src/native/runtime/${platform}/${file}`);
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

const nodes = (node) => [node, ...(node.children ?? []).flatMap(nodes)];

test('the Toast spec passes the native completeness checks, is stable on both platforms and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['position', 'duration', 'open', 'onOpenChange']);
  assert.deepEqual(spec.native.deferred.keyboard, ['F8']);
  assert.deepEqual(spec.native.deferred.parts, ['viewport']);
  assert.equal(spec.status, 'draft');
});

test('the surface has no behavior key: the toaster owns the queue, the timer and the placement', () => {
  assert.equal(spec.behavior, undefined);
  const { ir } = emitted();
  assert.equal(ir.behavior, undefined);
  for (const name of ['open', 'onOpenChange', 'position']) assert.deepEqual(spec.props[name].platforms, ['web']);
});

test('the surface carries at most one action: one node slot, not a list', () => {
  const actions = nodes(spec.structure.root).filter((node) => node.part === 'action');
  assert.equal(actions.length, 1);
  assert.equal(spec.props.action.type, 'node');
  const { swift, kotlin } = emitted();
  assert.match(swift, /private let action: AnyView\?/);
  assert.doesNotMatch(swift, /actions: \[/);
  assert.match(kotlin.content, /action: \(@Composable \(\) -> Unit\)\? = null/);
});

test('Dismiss is a pressed box with the x glyph, a label prop and the hit area', () => {
  const close = nodes(spec.structure.root).find((node) => node.part === 'close');
  assert.deepEqual({ press: close.press, label: close.label, when: close.when }, { press: 'onDismiss', label: 'dismissLabel', when: 'dismissible' });
  assert.equal(close.children[0].glyph, 'x');
  assert.equal(spec.props.dismissLabel.default, 'Dismiss');
  assert.equal(spec.props.dismissible.default, true);
  assert.deepEqual(schema.$defs.structureNode.properties.glyph.enum, ['check', 'check-double', 'minus', 'plus', 'x', 'chevron-end', 'chevron-down', 'chevron-up', 'arrow-up', 'arrow-down', 'alert-triangle', 'alert-circle', 'info-circle', 'circle-check', 'circle-check-filled', 'circle-dashed', 'copy', 'calendar', 'clock']);
  const { swift, kotlin } = emitted();
  assert.match(swift, /if dismissible \{/);
  assert.match(swift, /Button\(action: onDismiss\) \{/);
  assert.match(swift, /werewolfIcons\.x/);
  assert.match(swift, /\.accessibilityLabel\(dismissLabel\)/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /dismissLabel: String\? = nil/);
  assert.match(swift, /dismissLabel: dismissLabel \?\? strings\.dismiss/);
  assert.match(kotlin.content, /LocalWerewolfIcons\.current\.x/);
  assert.match(kotlin.content, /contentDescription = dismissLabel|contentDescription = dismissLabel/);
  assert.match(kotlin.content, /\.werewolfHitArea\(\)/);
  assert.match(kotlin.content, /onClick = onDismiss/);
  assert.match(kotlin.content, /dismissLabel: String = LocalWerewolfStrings\.current\.dismiss/);
});

test('the x glyph is in the icon runtime on both platforms', () => {
  assert.match(runtime('ios', 'WerewolfIcons.swift'), /public var x: Image/);
  assert.ok(runtime('ios', 'WerewolfIcons.swift').includes('Image(systemName: "xmark")'));
  assert.match(runtime('android', 'WerewolfIcons.kt'), /val x: ImageVector/);
  assert.match(runtime('android', 'WerewolfIcons.kt'), /WerewolfX/);
});

test('the surface binds the variant icon color, the raised fill, the container radius and shadow-med', () => {
  const { swift, kotlin } = emitted();
  for (const token of ['colorBackgroundRaised', 'colorBorder', 'radiusContainer', 'shadowMed', 'colorTextSuccess', 'colorTextDanger', 'colorTextWarning', 'colorTextInfo', 'colorIconSecondary', 'sizeIconMd', 'spacingLg', 'spacingMd']) {
    assert.ok(swift.includes(`t.${token}`), `swift ${token}`);
    assert.ok(kotlin.content.includes(`t.${token}`), `kotlin ${token}`);
  }
  assert.match(swift, /public enum WerewolfToastVariant \{/);
  assert.match(kotlin.content, /enum class WerewolfToastVariant \{/);
});

test('the toaster draws every toast announced politely and without taking focus', () => {
  const swift = runtime('ios', 'WerewolfToaster.swift');
  const kt = runtime('android', 'WerewolfToaster.kt');
  assert.match(swift, /UIAccessibility\.post\(notification: \.announcement/);
  assert.doesNotMatch(swift, /accessibilityFocused|AccessibilityFocusState|\.screenChanged|\.layoutChanged/);
  assert.match(kt, /liveRegion = LiveRegionMode\.Polite/);
  assert.doesNotMatch(kt, /FocusRequester|requestFocus/);
});

test('the toaster places the stack above werewolfBottomInset and the safe area, at bottom center', () => {
  const swift = runtime('ios', 'WerewolfToaster.swift') + runtime('ios', 'WerewolfLayers.swift');
  const kt = runtime('android', 'WerewolfToaster.kt') + runtime('android', 'WerewolfLayers.kt');
  assert.match(swift, /\.padding\(\.bottom, theme\.spacingLg \+ bottomInset\)/);
  assert.match(swift, /werewolfBottomInset/);
  assert.match(swift, /alignment: \.bottom/);
  assert.match(kt, /LocalWerewolfBottomInset\.current/);
  assert.match(kt, /Alignment\.BottomCenter/);
  assert.match(kt, /WindowInsets\.navigationBars/);
  assert.match(swift, /frame\(maxWidth: theme\.sizePanelMd/);
  assert.match(kt, /widthIn\(max = theme\.sizePanelMd\)/);
  assert.match(swift, /\.padding\(\.horizontal, theme\.spacingLg\)/);
  assert.match(kt, /padding\(horizontal = theme\.spacingLg\)/);
});

test('the queue keeps order, shows at most maxVisible and holds the rest', () => {
  const swift = runtime('ios', 'WerewolfToaster.swift');
  const kt = runtime('android', 'WerewolfToaster.kt');
  assert.match(swift, /waiting\.append\(item\)/);
  assert.match(swift, /waiting\.removeFirst\(\)/);
  assert.match(swift, /items\.filter\(\{ !\$0\.closing \}\)\.count < maxVisible/);
  assert.match(kt, /waiting\.add\(item\)/);
  assert.match(kt, /waiting\.removeAt\(0\)/);
  assert.match(kt, /items\.count \{ it\.id !in closing \} < maxVisible/);
});

test('reduce motion goes through the runtime and leaves only a fade', () => {
  const swift = runtime('ios', 'WerewolfLayers.swift');
  const kt = runtime('android', 'WerewolfLayers.kt');
  assert.match(runtime('ios', 'WerewolfToaster.swift'), /WerewolfLayerAppearance\(surface: \.toast/);
  assert.match(runtime('android', 'WerewolfToaster.kt'), /rememberReduceMotion\(\)/);
  assert.match(runtime('android', 'WerewolfToaster.kt'), /WerewolfLayerMotion\.hiddenOffsetFraction\(WerewolfLayerSurface\.Toast, reduced\)/);
  assert.match(swift, /WerewolfMotion/);
  assert.match(kt, /reduced/);
  const { swift: surface, kotlin } = emitted();
  assert.doesNotMatch(surface, /\.transition\(|withAnimation/);
  assert.doesNotMatch(kotlin.content, /AnimatedVisibility|animateFloatAsState/);
});

test('heights are minimums only: the surface sets no fixed height', () => {
  const { swift, kotlin } = emitted();
  assert.doesNotMatch(swift, /\.frame\(height:/);
  assert.doesNotMatch(kotlin.content, /\.height\(|fillMaxHeight/);
  const heightTokens = ['size-element', 'size-toast'];
  const bound = JSON.stringify(spec.tokens);
  for (const token of heightTokens) assert.ok(!bound.includes(`"${token}`), token);
});

test('the toaster can draw the generated surface instead of its built-in card', () => {
  const swift = runtime('ios', 'WerewolfToaster.swift');
  const kt = runtime('android', 'WerewolfToaster.kt');
  assert.match(swift, /public var surface: \(\(WerewolfToastItem, @escaping \(\) -> Void\) -> AnyView\)\?/);
  assert.match(kt, /var surface: \(@Composable \(WerewolfToastItem, \(\) -> Unit\) -> Unit\)\? = null/);
  assert.match(swift, /enum WerewolfToastKind/);
  assert.match(kt, /enum class WerewolfToastKind/);
  assert.doesNotMatch(swift, /enum WerewolfToastVariant/);
  assert.doesNotMatch(kt, /enum class WerewolfToastVariant/);
});

test('both outputs follow the generated output rules and emit no warnings', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('a pressed box needs a label, only a box can be pressed, and its state bindings leave the root', () => {
  const node = schema.$defs.structureNode;
  assert.ok(node.properties.press && node.properties.label);
  assert.ok(node.allOf.some((rule) => rule.if?.required?.[0] === 'press' && rule.then?.required?.[0] === 'label' && rule.then?.properties?.kind?.const === 'box'));
  const ir = resolveSpec(spec, options);
  assert.deepEqual([...pressParts(ir)].sort(), ['close', 'closeIcon']);
  const stripped = withoutPressStates(ir);
  assert.ok(ir.combinations.some((row) => row.state !== 'default'));
  assert.ok(stripped.combinations.every((row) => row.state === 'default'));
  assert.ok(stripped.combinations.every((row) => row.bindings.some((binding) => binding.part === 'close')));
});
