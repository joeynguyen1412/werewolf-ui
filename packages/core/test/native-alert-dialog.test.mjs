import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/alert-dialog.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfLayers.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfLayers.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the AlertDialog spec passes the native completeness checks, is stable and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['defaultOpen']);
  assert.deepEqual(spec.native.deferred.components, ['AlertDialogTrigger']);
  assert.deepEqual(spec.native.deferred.size, ['sm']);
  assert.equal(spec.behavior.present.layer, 'dialog');
  assert.equal(spec.behavior.present.dismissOnScrim, false);
  assert.equal(spec.behavior.present.swipe, undefined);
});

test('swift: the view calls werewolfPresent on the dialog layer with the title as its name and no scrim dismissal', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfAlertDialog<ActionContent: View, CancelContent: View>: View \{/);
  assert.match(swift, /isPresented: Binding<Bool>,\n\s+title: String,/);
  assert.match(swift, /\.werewolfPresent\(isPresented, layer: \.dialog, title: title, dismissOnScrim: false\) \{/);
  assert.doesNotMatch(swift, /swipeToDismiss|DragGesture|\.sheet\(|colorOverlayScrim|defaultOpen|onOpenChange/);
});

test('compose: open and onOpenChange are parameters, WerewolfPresent is the Dialog layer and back is the runtime Cancel', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /open: Boolean,\n\s+onOpenChange: \(Boolean\) -> Unit,\n\s+title: String,/);
  assert.match(code, /layer = WerewolfLayer\.Dialog,\n\s+title = title,\n\s+onDismissRequest = \{ onOpenChange\(false\) \},\n\s+dismissOnScrim = false,\n\s+\) \{/);
  assert.doesNotMatch(code, /swipeToDismiss|BackHandler|androidx\.activity|androidx\.compose\.material/);
});

test('the runtime names the dialog by its title, makes it modal and treats back and escape as dismissal', () => {
  assert.match(iosRuntime, /\.accessibilityLabel\(live\.title\)/);
  assert.match(iosRuntime, /\.accessibilityAddTraits\(\.isModal\)/);
  assert.match(iosRuntime, /\.accessibilityAction\(\.escape\) \{ entry\.dismiss\(\) \}/);
  assert.match(androidRuntime, /paneTitle = spec\.title/);
  assert.match(androidRuntime, /BackHandler\(enabled = !entry\.closing\) \{ spec\.onDismissRequest\(\) \}/);
});

test('the title and the required description are text, and the action sits above Cancel', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /Text\(title\)/);
  assert.match(swift, /Text\(description\)/);
  assert.ok(swift.search(/^\s+action$/m) > 0 && swift.search(/^\s+action$/m) < swift.search(/^\s+cancel$/m), 'action before cancel');
  assert.match(kotlin.content, /text = title,/);
  assert.match(kotlin.content, /text = description,/);
  assert.ok(kotlin.content.indexOf('action()') < kotlin.content.indexOf('cancel()'), 'action before cancel');
});

test('focus starts on Cancel, not on the action', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /@AccessibilityFocusState private var initialFocus: Bool/);
  assert.match(swift, /^\s+cancel\n\s+\.accessibilityFocused\(\$initialFocus\)\n\s+\.onAppear \{ DispatchQueue\.main\.async \{ initialFocus = true \} \}$/m);
  assert.equal((swift.match(/accessibilityFocused/g) ?? []).length, 1);
  const code = kotlin.content;
  assert.match(code, /val initialFocus = remember \{ FocusRequester\(\) \}/);
  assert.match(code, /\.focusRequester\(initialFocus\)\n\s+\.focusGroup\(\)/);
  assert.equal((code.match(/focusRequester\(initialFocus\)/g) ?? []).length, 1);
  assert.ok(code.indexOf('focusRequester(initialFocus)') > code.indexOf('action()'), 'the focus wrapper is the Cancel slot');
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
  for (const token of ['colorBackgroundRaised', 'radiusShell', 'shadowHigh', 'spacingXl', 'spacingLg']) {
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

test('the native examples use the secondary Cancel and the destructive action', () => {
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfAlertDialog\(isPresented:/);
    assert.match(example.swift, /variant: \.destructive/);
    assert.match(example.kotlin, /WerewolfAlertDialog\(/);
    assert.match(example.kotlin, /WerewolfButtonVariant\.Destructive/);
  }
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
