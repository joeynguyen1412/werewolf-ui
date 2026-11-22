import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/popover.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfLayers.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfLayers.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Popover spec passes the native completeness checks, is stable and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['defaultOpen', 'sideOffset']);
  assert.deepEqual([...spec.native.deferred.components].sort(), ['PopoverAnchor', 'PopoverClose']);
  assert.deepEqual([...spec.native.deferred.bindings].sort(), ['ring-offset-color']);
  assert.equal(spec.behavior.present.layer, 'popover');
  assert.equal(spec.behavior.present.prop, 'open');
  assert.equal(spec.behavior.present.event, 'onOpenChange');
});

test('swift: WerewolfPopover wraps trigger with werewolfPopover and keeps modal as a no-op parameter', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfPopover<TriggerContent: View, ContentContent: View>: View \{/);
  assert.match(swift, /isPresented: Binding<Bool>,\n\s+align: WerewolfOverlayAlign = \.center,\n\s+modal: Bool = false,\n\s+side: WerewolfOverlaySide = \.bottom,/);
  assert.match(swift, /trigger\n\s+\.werewolfPopover\(isPresented, modal: modal, side: side, align: align\) \{/);
  assert.doesNotMatch(swift, /enum WerewolfPopoverSide|enum WerewolfPopoverAlign|WerewolfPopoverAnchor|PopoverClose/);
});

test('compose: WerewolfPopover uses WerewolfPopoverAnchor, WerewolfOverlaySide and WerewolfOverlayAlign', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /open: Boolean,\n\s+onOpenChange: \(Boolean\) -> Unit,\n\s+modifier: Modifier = Modifier,\n\s+align: WerewolfOverlayAlign = WerewolfOverlayAlign\.Center,\n\s+modal: Boolean = false,\n\s+side: WerewolfOverlaySide = WerewolfOverlaySide\.Bottom,\n\s+trigger: @Composable \(\) -> Unit,\n\s+content: @Composable \(\) -> Unit,/);
  assert.match(code, /WerewolfPopoverAnchor\(\n\s+open = open,\n\s+onOpenChange = onOpenChange,\n\s+modifier = modifier,\n\s+modal = modal,\n\s+side = side,\n\s+align = align,\n\s+trigger = trigger,\n\s+\) \{/);
  assert.doesNotMatch(code, /enum class WerewolfPopoverSide|enum class WerewolfPopoverAlign|androidx\.compose\.material|androidx\.activity/);
});

test('both outputs bind raised surface, border, radius-container, shadow-med and padding tokens', () => {
  const { swift, kotlin } = emitted();
  for (const token of ['colorBackgroundRaised', 'colorBorder', 'radiusContainer', 'shadowMed', 'spacingLg', 'spacingMd', 'fontSizeSm', 'colorTextPrimary']) {
    assert.match(swift, new RegExp(`t\\.${token}\\b`), `swift ${token}`);
    assert.match(kotlin.content, new RegExp(`t\\.${token}\\b`), `kotlin ${token}`);
  }
});

test('runtime: iOS uses system .popover with idealWidth sizePanelPopover; Android uses anchored WerewolfLayerHost, BackHandler and sizePanelPopover', () => {
  assert.match(iosRuntime, /\.popover\(\n\s+isPresented: isPresented,\n\s+attachmentAnchor: \.rect\(\.bounds\),\n\s+arrowEdge: side\.arrowEdge\(layoutDirection: layoutDirection\)/);
  assert.match(iosRuntime, /theme\.sizePanelPopover/);
  assert.match(androidRuntime, /fun WerewolfPopoverAnchor\(/);
  assert.match(androidRuntime, /onGloballyPositioned/);
  assert.match(androidRuntime, /theme\.sizePanelPopover/);
  assert.match(androidRuntime, /theme\.spacingXs/);
  assert.match(androidRuntime, /theme\.spacingSm/);
  assert.match(androidRuntime, /BackHandler\(enabled = !entry\.closing\)/);
  assert.match(androidRuntime, /WerewolfLayerSurface\.Popover/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
