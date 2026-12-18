import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/message-actions.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfMessageActionsRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfMessageActionsRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the MessageActions spec is native ready, stable, and lists deferred web items', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['emoji-picker', 'sheet']);
  assert.deepEqual(spec.native.deferred.parts, ['popover']);
  assert.deepEqual(spec.native.deferred.keyboard, ['Tab', 'Arrow Left / Arrow Right', 'Home / End', 'Enter / Space', 'Escape']);
});

test('swift: emits WerewolfMessageActions with React submenu, menu items, custom accessibility actions, and EmojiPicker sheet', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfMessageActions<Content: View>: View \{/);
  assert.match(swift, /quickReactions: \[String\] = WerewolfMessageActionsDefaults\.quickReactions/);
  assert.match(swift, /WerewolfMessageActionsView\(/);
  assert.match(swift, /WerewolfEmojiPicker\(/);
  assert.match(swift, /WerewolfSheet\(/);
  assert.match(iosRuntime, /\.contextMenu \{/);
  assert.match(iosRuntime, /Menu \{/);
  assert.match(iosRuntime, /\.accessibilityAction\(named:/);
});

test('compose: emits WerewolfMessageActions with quick reactions strip, + EmojiPicker sheet, and TalkBack custom actions (foundation only)', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfMessageActions\(/);
  assert.match(code, /quickReactions: List<String> = WerewolfMessageActionsDefaults\.quickReactions/);
  assert.match(code, /WerewolfMessageActionsHost\(/);
  assert.match(code, /WerewolfEmojiPicker\(/);
  assert.match(code, /WerewolfSheet\(/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
  assert.match(androidRuntime, /WerewolfMessageActionsQuickStrip\(/);
  assert.match(androidRuntime, /icons\.plus/);
  assert.match(androidRuntime, /CustomAccessibilityAction\(/);
  assert.match(androidRuntime, /HapticFeedbackType\.LongPress/);
  assert.doesNotMatch(androidRuntime, /androidx\.compose\.material/);
});

test('native examples cover MessageActions in Swift and Kotlin', () => {
  assert.ok(spec.native.examples.length >= 3);
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfMessageActions\(/);
    assert.match(example.kotlin, /WerewolfMessageActions\(/);
  }
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('Android quick reaction strip fits the menu, so More reactions keeps its width', () => {
  assert.doesNotMatch(androidRuntime, /\.sizeIn\(minWidth = theme\.sizeElement(Md|Sm), minHeight = theme\.sizeElement(Md|Sm)\)\n\s+\.werewolfHitArea\(\)/);
});
