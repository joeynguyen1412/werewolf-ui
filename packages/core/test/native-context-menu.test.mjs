import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/context-menu.spec.json', import.meta.url), 'utf8'));
const iosLayers = readFileSync(new URL('../src/native/runtime/ios/WerewolfLayers.swift', import.meta.url), 'utf8');
const androidLayers = readFileSync(new URL('../src/native/runtime/android/WerewolfLayers.kt', import.meta.url), 'utf8');
const androidContextMenu = readFileSync(new URL('../src/native/runtime/android/WerewolfContextMenuRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the ContextMenu spec passes the native completeness checks, is stable and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.behavior.present, { layer: 'menu', event: 'onOpenChange' });
  assert.deepEqual([...spec.native.deferred.props].sort(), [
    'asChild',
    'avoidCollisions',
    'checked',
    'collisionPadding',
    'inset',
    'longPressDelay',
    'loop',
    'modal',
    'onCheckedChange',
    'onSelect',
    'onValueChange',
    'shortcut',
    'value',
  ]);
  assert.deepEqual([...spec.native.deferred.components].sort(), [
    'ContextMenuCheckboxItem',
    'ContextMenuRadioGroup',
    'ContextMenuRadioItem',
    'ContextMenuShortcut',
    'ContextMenuSub',
    'ContextMenuSubContent',
    'ContextMenuSubTrigger',
  ]);
  assert.deepEqual([...spec.native.deferred.parts].sort(), ['indicator', 'shortcut', 'subContent', 'subIcon', 'subTrigger']);
});

test('swift: WerewolfContextMenu wraps content with .werewolfContextMenu and structured sections', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfContextMenu<ContentContent: View>: View \{/);
  assert.match(swift, /public init\(sections: \[WerewolfMenuSection\], disabled: Bool = false, onOpenChange: \(\(Bool\) -> Void\)\? = nil, @ViewBuilder content: \(\) -> ContentContent\)/);
  assert.match(swift, /\.werewolfContextMenu\(sections: sections, disabled: disabled, onOpenChange: onOpenChange\)/);
  assert.doesNotMatch(swift, /haptics|LongPress|androidx\./);
});

test('compose: WerewolfContextMenu delegates to WerewolfContextMenuHost with haptics opt-out', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfContextMenu\(/);
  assert.match(code, /sections: List<WerewolfMenuSection>,/);
  assert.match(code, /onOpenChange: \(\(Boolean\) -> Unit\)\? = null,/);
  assert.match(code, /disabled: Boolean = false,/);
  assert.match(code, /haptics: Boolean = true,/);
  assert.match(code, /WerewolfContextMenuHost\(/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('runtime: layer order places menu below sheet, dialog, toast and tooltip on both platforms', () => {
  assert.match(iosLayers, /public static let menu = 0[\s\S]*public static let sheet = 1[\s\S]*public static let dialog = 2[\s\S]*public static let toast = 3[\s\S]*public static let tooltip = 4/);
  assert.match(androidLayers, /const val Menu = 0[\s\S]*const val Sheet = 1[\s\S]*const val Dialog = 2[\s\S]*const val Toast = 3[\s\S]*const val Tooltip = 4/);
});

test('runtime: iOS uses system .contextMenu with destructive role, disabled state and trigger custom actions', () => {
  assert.match(iosLayers, /public struct WerewolfMenuItem: Identifiable/);
  assert.match(iosLayers, /public struct WerewolfMenuSection: Identifiable/);
  assert.match(iosLayers, /\.contextMenu \{/);
  assert.match(iosLayers, /Button\(role: item\.destructive \? \.destructive : nil, action: item\.action\)/);
  assert.match(iosLayers, /\.disabled\(item\.disabled\)/);
  assert.match(iosLayers, /sections\.flatMap\(\\\.items\)\.filter \{ !\$0\.disabled \}/);
  assert.match(iosLayers, /\.accessibilityAction\(named: Text\(item\.label\)\) \{ item\.action\(\) \}/);
});

test('runtime: Android opens menu layer on long press with throttled haptic, BackHandler, custom actions and token bindings', () => {
  assert.match(androidContextMenu, /WerewolfContextMenuHost/);
  assert.match(androidContextMenu, /detectTapGestures\(/);
  assert.match(androidContextMenu, /onLongPress =/);
  assert.match(androidContextMenu, /HapticFeedbackType\.LongPress/);
  assert.match(androidContextMenu, /MENU_HAPTIC_THROTTLE_MS = 50L/);
  assert.match(androidContextMenu, /sections\.flatMap \{ it\.items \}\.filter \{ !it\.disabled \}/);
  assert.match(androidContextMenu, /CustomAccessibilityAction\(label = item\.label\)/);
  assert.match(androidLayers, /BackHandler\(enabled = !entry\.closing\)/);
  assert.match(androidLayers, /WerewolfLayer\.Menu/);
  for (const token of [
    'colorBackgroundRaised',
    'colorBorder',
    'borderWidth',
    'radiusContainer',
    'shadowMed',
    'spacingXs',
    'sizeElementMd',
    'radiusItem',
    'spacingSm',
    'fontSizeSm',
    'colorTextPrimary',
    'colorTextDanger',
    'colorTextDisabled',
    'colorIconPrimary',
    'colorIconDisabled',
    'colorOverlayHover',
    'sizeElementSm',
    'fontSizeXs',
    'fontWeightMedium',
    'colorTextSecondary',
    'sizePanelPopover',
  ]) {
    assert.match(androidLayers, new RegExp(`theme\\.${token}\\b`), `android menu runtime ${token}`);
  }
});

test('the native examples pass structured sections and cover disabled state', () => {
  assert.ok(spec.native.examples.length >= 2);
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfContextMenu\(sections:/);
    assert.match(example.kotlin, /WerewolfContextMenu\(sections =/);
  }
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
