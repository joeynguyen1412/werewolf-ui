import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { generateEmojiDataFiles } from '../scripts/build-emoji-data.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/emoji-picker.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfEmojiPickerRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfEmojiPickerRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the EmojiPicker spec is native ready, stable, and lists deferred web items', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['showPreview']);
  assert.deepEqual(spec.native.deferred.parts, ['preview']);
  assert.deepEqual(spec.native.deferred.keyboard, ['Arrow Down', 'Arrow keys', 'Home / End', 'Enter / Space', 'Tab']);
});

test('WerewolfEmojiData.swift and WerewolfEmojiData.kt are deterministic and in sync with emoji-data.ts', () => {
  const { categories, swift, kotlin } = generateEmojiDataFiles();
  assert.equal(categories.length, 8);
  assert.equal(categories.reduce((sum, category) => sum + category.emojis.length, 0), 536);

  const swiftData = readFileSync(new URL('../src/native/runtime/ios/WerewolfEmojiData.swift', import.meta.url), 'utf8');
  const kotlinData = readFileSync(new URL('../src/native/runtime/android/WerewolfEmojiData.kt', import.meta.url), 'utf8');
  assert.equal(swiftData, swift);
  assert.equal(kotlinData, kotlin);
});

test('swift: emits WerewolfEmojiPicker using WerewolfEmojiData and WerewolfEmojiPickerView', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfEmojiPicker: View \{/);
  assert.match(swift, /categories: \[WerewolfEmojiCategory\] = WerewolfEmojiData\.categories/);
  assert.match(swift, /columns: Int = 8/);
  assert.match(swift, /WerewolfEmojiPickerView\(/);
  assert.match(iosRuntime, /LazyVGrid\(/);
  assert.match(iosRuntime, /\.werewolfHitArea\(\)/);
  assert.match(iosRuntime, /\.werewolfPressScale\(/);
});

test('compose: emits WerewolfEmojiPicker using WerewolfEmojiData and WerewolfEmojiPickerView (foundation only)', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfEmojiPicker\(/);
  assert.match(code, /categories: List<WerewolfEmojiCategory> = WerewolfEmojiData\.categories/);
  assert.match(code, /columns: Int = 8/);
  assert.match(code, /WerewolfEmojiPickerView\(/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
  assert.match(androidRuntime, /LazyVerticalGrid\(/);
  assert.doesNotMatch(androidRuntime, /androidx\.compose\.material/);
});

test('native examples cover EmojiPicker in Swift and Kotlin', () => {
  assert.ok(spec.native.examples.length >= 3);
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfEmojiPicker\(/);
    assert.match(example.kotlin, /WerewolfEmojiPicker\(/);
  }
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('android runtime caps the lazy grid height so a scrolling sheet does not crash it', () => {
  assert.match(androidRuntime, /LazyVerticalGrid\([\s\S]*?\.fillMaxWidth\(\)\s*\n\s*\.heightIn\(max = t\.sizeElementXl \* 6\)/);
});

test('both runtimes drop repeated frequent emoji so grid keys stay unique', () => {
  assert.match(androidRuntime, /frequent\.distinct\(\)\.map/);
  const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfEmojiPickerRuntime.swift', import.meta.url), 'utf8');
  assert.match(iosRuntime, /frequent\.filter \{ seen\.insert\(\$0\)\.inserted \}/);
});
