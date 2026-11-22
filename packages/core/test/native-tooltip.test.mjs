import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/tooltip.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfLayers.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfLayers.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Tooltip spec passes native completeness checks, is stable, and lists deferred items', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['defaultOpen', 'delayDuration', 'sideOffset']);
  assert.deepEqual([...spec.native.deferred.components].sort(), ['TooltipGroup']);
  assert.deepEqual([...spec.native.deferred.keyboard].sort(), ['Escape', 'Tab']);
  assert.deepEqual(spec.behavior.tip, {
    content: 'content',
    side: 'side',
    align: 'align',
    disabled: 'disabled',
    open: 'open',
    onOpenChange: 'onOpenChange',
  });
});

test('swift: WerewolfTooltip wraps trigger with werewolfTip and inverse surface tokens', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfTooltip<TriggerContent: View>: View \{/);
  assert.match(swift, /_ content: String,\s+side: WerewolfOverlaySide = \.top,\s+align: WerewolfOverlayAlign = \.center,\s+disabled: Bool = false,\s+isPresented: Binding<Bool>\? = nil,/);
  assert.match(swift, /\.werewolfTip\(content, side: side, align: align, disabled: disabled, isPresented: isPresented\)/);
  assert.doesNotMatch(swift, /onLongPressGesture|LongPressGesture/);
  for (const token of ['colorBackgroundInverse', 'colorTextInverse', 'radiusElement', 'shadowMed', 'fontSizeSm', 'fontFamilySans', 'spacingSm', 'spacingXs', 'borderWidth']) {
    assert.match(swift, new RegExp(`t\\.${token}\\b`), `swift ${token}`);
  }
});

test('compose: WerewolfTooltip wraps trigger with WerewolfTip and inverse surface tokens', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfTooltip\(/);
  assert.match(code, /content: String,\s+modifier: Modifier = Modifier,\s+side: WerewolfOverlaySide = WerewolfOverlaySide\.Top,\s+align: WerewolfOverlayAlign = WerewolfOverlayAlign\.Center,\s+disabled: Boolean = false,\s+open: Boolean\? = null,\s+onOpenChange: \(\(Boolean\) -> Unit\)\? = null,/);
  assert.match(code, /WerewolfTip\(/);
  assert.doesNotMatch(code, /detectTapGestures|combinedClickable|androidx\.compose\.material/);
  for (const token of ['colorBackgroundInverse', 'colorTextInverse', 'radiusElement', 'shadowMed', 'fontSizeSm', 'fontFamilySans', 'spacingSm', 'spacingXs', 'borderWidth']) {
    assert.match(code, new RegExp(`t\\.${token}\\b`), `kotlin ${token}`);
  }
});

test('runtime: touch uses accessibilityHint/stateDescription without long press, hover uses pointer enter/exit, and tooltip sits above toast', () => {
  assert.match(iosRuntime, /\.accessibilityHint\(disabled \? "" : content\)/);
  assert.match(iosRuntime, /\.onHover \{/);
  assert.match(iosRuntime, /static let hoverDelay: TimeInterval = 0\.2/);
  assert.match(iosRuntime, /public static let tooltip = 4/);
  assert.doesNotMatch(iosRuntime, /onLongPressGesture|LongPressGesture/);

  assert.match(androidRuntime, /stateDescription = content/);
  assert.match(androidRuntime, /PointerEventType\.Enter/);
  assert.match(androidRuntime, /PointerEventType\.Exit/);
  assert.match(androidRuntime, /const val HoverDelayMs = 200L/);
  assert.match(androidRuntime, /const val Tooltip = 4/);
  assert.doesNotMatch(androidRuntime, /onLongPress/);
});

test('native examples cover Tooltip in Swift and Kotlin', () => {
  assert.ok(spec.native.examples.length >= 2);
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfTooltip\("/);
    assert.match(example.kotlin, /WerewolfTooltip\(content = "/);
  }
});

test('both outputs pass generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
