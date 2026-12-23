import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/dialog.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfLayers.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfLayers.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Dialog spec passes the native completeness checks, is stable and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['defaultOpen', 'dismissible', 'modal', 'showCloseButton', 'size']);
  assert.deepEqual([...spec.native.deferred.components].sort(), ['DialogBody', 'DialogClose', 'DialogTrigger']);
  assert.deepEqual([...spec.native.deferred.parts].sort(), ['close', 'hitArea', 'icon', 'overlay']);
  assert.equal(spec.behavior.present.layer, 'dialog');
  assert.equal(spec.behavior.present.swipe, undefined);
});

test('swift: the view calls werewolfPresent on the dialog layer with the title as its name', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfDialog: View \{/);
  assert.match(swift, /isPresented: Binding<Bool>,\n\s+title: String,/);
  assert.match(swift, /\.werewolfPresent\(isPresented, layer: \.dialog, title: title, dismissOnScrim: true\) \{/);
  assert.doesNotMatch(swift, /swipeToDismiss|DragGesture|\.sheet\(|colorOverlayScrim|defaultOpen|onOpenChange|dismissible|showCloseButton/);
});

test('compose: open and onOpenChange are parameters and WerewolfPresent is the Dialog layer', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /open: Boolean,\n\s+onOpenChange: \(Boolean\) -> Unit,\n\s+title: String,/);
  assert.match(code, /layer = WerewolfLayer\.Dialog,\n\s+title = title,\n\s+onDismissRequest = \{ onOpenChange\(false\) \},\n\s+dismissOnScrim = true,\n\s+\) \{/);
  assert.doesNotMatch(code, /swipeToDismiss|BackHandler|androidx\.activity|androidx\.compose\.material/);
});

test('the runtime names the dialog by its title, makes it modal and closes it on scrim, back and escape', () => {
  assert.match(iosRuntime, /\.accessibilityLabel\(live\.title\)/);
  assert.match(iosRuntime, /\.accessibilityAddTraits\(\.isModal\)/);
  assert.match(iosRuntime, /\.onTapGesture \{ if entry\.dismissOnScrim \{ entry\.dismiss\(\) \} \}/);
  assert.match(androidRuntime, /paneTitle = spec\.title/);
  assert.match(androidRuntime, /BackHandler\(enabled = !entry\.closing\) \{ spec\.onDismissRequest\(\) \}/);
});

test('the title is text, the description shows only when given, and the body and footer are optional slots', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /Text\(title\)/);
  assert.match(swift, /if !description\.isEmpty \{\n\s+Text\(description\)/);
  assert.match(swift, /if let content \{/);
  assert.match(swift, /if let footer \{/);
  assert.match(kotlin.content, /text = title,/);
  assert.match(kotlin.content, /if \(description\.isNotEmpty\(\)\) \{\n\s+BasicText\(\n\s+text = description,/);
  assert.match(kotlin.content, /if \(content != null\) \{/);
  assert.match(kotlin.content, /if \(footer != null\) \{/);
});

test('no corner close is drawn and focus is left to the layer runtime', () => {
  const { swift, kotlin } = emitted();
  assert.doesNotMatch(swift, /accessibilityFocused|werewolfIcons|\.werewolfHitArea|werewolfPressScale/);
  assert.doesNotMatch(kotlin.content, /focusRequester|WerewolfIcons|werewolfHitArea|LocalWerewolfIcons/);
});

test('the panel is not focusable itself: web focus ring bindings are deferred', () => {
  const { swift, kotlin } = emitted();
  assert.doesNotMatch(swift, /@FocusState|keyboardFocus|werewolfFocusRing/);
  assert.doesNotMatch(kotlin.content, /focusable\(|werewolfFocusRing|collectIsFocusedAsState/);
});

test('heights are minimums only and the panel draws its own surface from tokens', () => {
  const { swift, kotlin } = emitted();
  const rendering = swift.slice(swift.indexOf('private struct'));
  assert.doesNotMatch(rendering, /\.frame\(height:|\.frame\(width:/);
  assert.doesNotMatch(kotlin.content, /\.height\(|\.size\(|\.width\(/);
  for (const token of ['colorBackgroundRaised', 'radiusShell', 'shadowHigh', 'spacingXl', 'spacingLg', 'colorBorder']) {
    assert.match(swift, new RegExp(`t\\.${token}\\b`), `swift ${token}`);
    assert.match(kotlin.content, new RegExp(`t\\.${token}\\b`), `kotlin ${token}`);
  }
});

test('motion belongs to the layer runtime: the generated surface animates nothing itself', () => {
  const { swift, kotlin } = emitted();
  assert.doesNotMatch(swift, /scaleEffect|withAnimation|\.transition\(/);
  assert.doesNotMatch(kotlin.content, /graphicsLayer|animate\w*AsState|AnimatedVisibility/);
  assert.match(iosRuntime, /motion\.reduced/);
  assert.match(androidRuntime, /rememberReduceMotion\(\)/);
});

test('the native examples pass a title, an optional description and a footer of Buttons', () => {
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfDialog\(isPresented:/);
    assert.match(example.swift, /title: "/);
    assert.match(example.kotlin, /WerewolfDialog\(open = /);
  }
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
