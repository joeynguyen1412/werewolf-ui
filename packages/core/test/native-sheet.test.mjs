import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/sheet.spec.json', import.meta.url), 'utf8'));
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Sheet spec passes the native completeness checks and is stable on both platforms', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
});

test('the deferred list leaves out sides other than bottom and runtime-owned overlay/close parts', () => {
  const { deferred } = spec.native;
  assert.equal(deferred.props, undefined);
  assert.deepEqual(deferred.side, ['top', 'right', 'left']);
  assert.deepEqual(Object.keys(deferred).sort(), ['bindings', 'parts', 'side', 'states']);
  assert.deepEqual(deferred.parts, ['overlay', 'close', 'icon', 'hitArea']);
  assert.deepEqual(deferred.states, ['hover', 'pressed', 'focus-visible']);
});

test('the spec presents on the sheet layer with open, onOpenChange, the swipe prop and the scrim tap', () => {
  assert.deepEqual(spec.behavior.present, {
    layer: 'sheet', prop: 'open', default: 'defaultOpen', event: 'onOpenChange', dismissOnScrim: true, swipe: 'swipeToDismiss',
  });
  assert.equal(spec.props.size.default, 'md');
  assert.deepEqual(spec.props.size.values, ['sm', 'md', 'lg', 'full']);
});

test('swift: each size maps to its WerewolfDetent and the call is the sheet layer with the title and close button', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfSheet<ContentContent: View>: View \{/);
  for (const size of ['sm', 'md', 'lg', 'full']) assert.match(swift, new RegExp(`case \\.${size}: return \\.${size}`), size);
  assert.match(swift, /\.werewolfPresent\(isPresented, layer: \.sheet, title: title, detent: detent, dismissOnScrim: true, swipeToDismiss: swipeToDismiss\) \{/);
  assert.match(swift, /showCloseButton: Bool = true/);
  assert.match(swift, /WerewolfSheetCloseButton \{ dismiss\(\) \}/);
  assert.match(swift, /isPresented: Binding<Bool>,\n\s+title: String,/);
  assert.match(swift, /size: WerewolfSheetSize = \.md/);
  assert.doesNotMatch(swift, /defaultOpen|onOpenChange/);
  assert.doesNotMatch(swift, /handleShape/);
});

test('compose: each size maps to its WerewolfDetent and WerewolfPresent wraps the surface with close button', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  for (const [size, detent] of [['Sm', 'Sm'], ['Md', 'Md'], ['Lg', 'Lg'], ['Full', 'Full']]) {
    assert.match(code, new RegExp(`WerewolfSheetSize\\.${size} -> WerewolfDetent\\.${detent}`), size);
  }
  assert.match(code, /fun WerewolfSheet\(\n\s+open: Boolean,\n\s+onOpenChange: \(Boolean\) -> Unit,\n\s+title: String,/);
  assert.match(code, /showCloseButton: Boolean = true,/);
  assert.match(code, /WerewolfSheetCloseButton\(onClick = \{ onOpenChange\(false\) \}\)/);
  assert.match(code, /layer = WerewolfLayer\.Sheet,/);
  assert.match(code, /detent = detent,/);
  assert.match(code, /onDismissRequest = \{ onOpenChange\(false\) \},/);
  assert.match(code, /dismissOnScrim = true,/);
  assert.match(code, /swipeToDismiss = swipeToDismiss,/);
  assert.doesNotMatch(code, /dismissLabel = handleLabel/);
});

test('the title is the modal name and the description and footer are optional', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /if let description \{/);
  assert.match(swift, /if let footer \{/);
  assert.match(swift, /@ViewBuilder content: \(\) -> ContentContent/);
  assert.match(kotlin.content, /description: \(@Composable \(\) -> Unit\)\? = null,/);
  assert.match(kotlin.content, /footer: \(@Composable \(\) -> Unit\)\? = null,/);
  assert.match(swift, /Text\(title\)/);
});

test('Android draws the adjustable handle when swipeToDismiss or expandable; iOS uses the system drag indicator', () => {
  const { swift, kotlin } = emitted();
  const ir = resolveSpec(spec, options);
  const handle = ir.combinations[0].bindings.filter(binding => binding.part === 'handle').map(binding => `${binding.property}=${binding.token ?? binding.expr}`).sort();
  assert.deepEqual(handle, ['background-color=color-border-strong', 'border-radius=radius-full', 'height=spacing-xs', 'width=spacing-2xl + spacing-md']);
  assert.doesNotMatch(swift, /colorBorderStrong|sizeElementXl/);
  assert.match(swift, /\.werewolfSheetMeasuredHeight\(/);
  for (const token of ['colorBorderStrong', 'radiusFull', 'spacing2xl', 'spacingMd', 'spacingXs']) {
    assert.match(kotlin.content, new RegExp(token), token);
  }
  assert.match(kotlin.content, /if \(swipeToDismiss \|\| sheetController\?\.canExpand == true\) \{/);
  assert.match(kotlin.content, /\.werewolfSheetHandleSemantics\(label = handleLabel, swipeToDismiss = swipeToDismiss\)/);
  assert.match(kotlin.content, /LaunchedEffect\(sheetBodyScroll\.maxValue\) \{ sheetController\?\.reportBodyOverflow\(sheetBodyScroll\.maxValue\) \}/);
});

test('the height is never fixed on the surface or its content, only the handle has one', () => {
  const { swift, kotlin } = emitted();
  const rendering = swift.slice(swift.indexOf('private struct'));
  for (const line of rendering.split('\n').filter(line => /\.frame\((?:[^)]*\b)?(?:height|maxHeight)\b/.test(line))) {
    assert.match(line, /handle/i, line);
  }
  for (const line of kotlin.content.split('\n').filter(line => /Modifier\.height\(|\.height\(|fillMaxHeight|fillMaxSize|heightIn/.test(line))) {
    assert.match(line, /handle/i, line);
  }
});

test('the generated code never builds a gesture, scrim, animation or system sheet itself', () => {
  const { swift, kotlin } = emitted();
  for (const [name, code] of [['swift', swift], ['kotlin', kotlin.content]]) {
    assert.doesNotMatch(code, /DragGesture|detectVerticalDragGestures|colorOverlayScrim|withAnimation|\.animation\(|animate\w*AsState|WerewolfMotion|rememberReduceMotion|BackHandler|presentationDetents|\.sheet\(/, name);
  }
});

test('the sheet draws the raised fill, padding and gap on both, and the shadow and top edge only on Android', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /colorBackgroundRaised/);
  assert.match(swift, /spacingXl/);
  assert.match(swift, /spacingLg/);
  assert.doesNotMatch(swift, /shadowHigh|colorBorder\b|radiusShell/);
  assert.match(kotlin.content, /colorBackgroundRaised/);
  assert.match(kotlin.content, /shadowHigh/);
  assert.match(kotlin.content, /radiusShell/);
  assert.match(kotlin.content, /werewolfCornerShape\(topStart = /);
  assert.match(kotlin.content, /colorBorder\b/);
});

test('reduce motion follows decision 7 through the runtime: movement is dropped and the fade stays', () => {
  const ios = read('../src/native/runtime/ios/WerewolfLayers.swift');
  assert.match(ios, /if reduced \{ return 0 \}\n\s+return surface == \.sheet/);
  assert.match(ios, /\.opacity\(shown \? 1 : 0\)/);
  const android = read('../src/native/runtime/android/WerewolfLayers.kt');
  assert.match(android, /rememberReduceMotion\(\)/);
  assert.match(android, /dragged\.snapTo\(0f\)/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('the iOS body scrolls inside a bleed, so shadows and focus rings are not cut at its edges', () => {
  const { swift } = emitted();
  assert.match(swift, /\.werewolfMeasureHeight \{ bodyHeight = \$0 \}\n\s+\.padding\(\.horizontal, contentPadding \?\? 0\)\n\s+\.padding\(\.vertical, t\.spacingSm\)\n\s+\}\n\s+\.modifier\(WerewolfSheetDecoration\(viewport: true\)\)\n\s+\.padding\(\.horizontal, -\(contentPadding \?\? 0\)\)\n\s+\.padding\(\.vertical, -t\.spacingSm\)/);
});
