import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/message-list.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swift = emitSwift(ir, { version: VERSION });
const kotlin = emitKotlin(ir, { version: VERSION });

test('MessageList spec passes native completeness checks and defers v1 selection props', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['button', 'avatar-stack']);
  assert.deepEqual(spec.native.deferred.props, [
    'selectionMode',
    'onSelectionModeChange',
    'selected',
    'defaultSelected',
    'onSelectedChange',
  ]);
});

test('MessageList emits WerewolfMessageList on both platforms using WerewolfMessageScroll and WerewolfTypingDots', () => {
  assert.equal(swift.path, 'WerewolfMessageList.swift');
  assert.match(swift.content, /public struct WerewolfMessageList<ContentContent: View>: View/);
  assert.match(swift.content, /WerewolfMessageScroll\(/);
  assert.match(swift.content, /WerewolfTypingDots\(/);
  assert.match(swift.content, /WerewolfButton\(/);
  assert.match(swift.content, /WerewolfAvatarStack\(/);

  assert.equal(kotlin.path, 'android/WerewolfMessageList.kt');
  assert.deepEqual(kotlin.warnings, []);
  assert.match(kotlin.content, /fun WerewolfMessageList\(/);
  assert.match(kotlin.content, /WerewolfMessageScroll\(/);
  assert.match(kotlin.content, /WerewolfTypingDots\(/);
  assert.match(kotlin.content, /WerewolfButton\(/);
  assert.match(kotlin.content, /WerewolfAvatarStack\(/);
});

test('MessageList binds spec tokens for viewport, content, typing, typingBubble, typingText, and jump', () => {
  for (const token of [
    't.radiusContainer',
    't.spacingMd',
    't.spacingSm',
    't.durationMedium',
    't.easeEnter',
    't.borderWidth',
    't.colorBorder',
    't.colorBackgroundSurface',
    't.colorIconSecondary',
    't.fontSizeXs',
    't.colorTextSecondary',
    't.durationFast',
    't.easeStandard',
  ]) {
    assert.ok(swift.content.includes(token), `Swift missing ${token}`);
  }
  for (const token of [
    't.radiusContainer',
    't.spacingMd',
    't.spacingSm',
    't.durationMediumMs',
    't.easeEnter',
    't.borderWidth',
    't.colorBorder',
    't.colorBackgroundSurface',
    't.colorIconSecondary',
    't.fontSizeXs',
    't.colorTextSecondary',
    't.durationFastMs',
    't.easeStandard',
  ]) {
    assert.ok(kotlin.content.includes(token), `Kotlin missing ${token}`);
  }
});

test('MessageList avoids hardcoded colors and uses WerewolfMessageScroll in WerewolfChatRuntime', () => {
  for (const code of [swift.content, kotlin.content]) {
    assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}/.test(code));
  }
  const swiftRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfChatRuntime.swift', import.meta.url), 'utf8');
  const kotlinRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfChatRuntime.kt', import.meta.url), 'utf8');
  assert.match(swiftRuntime, /public struct WerewolfMessageScroll<Content: View, JumpButton: View>: View/);
  assert.match(swiftRuntime, /public struct WerewolfMessageListLabels/);
  assert.match(swiftRuntime, /public struct WerewolfMessageListTypingUser/);
  assert.match(kotlinRuntime, /fun WerewolfMessageScroll\(/);
  assert.match(kotlinRuntime, /data class WerewolfMessageListLabels/);
  assert.match(kotlinRuntime, /data class WerewolfMessageListTypingUser/);
  assert.match(kotlinRuntime, /rememberReduceMotion\(\)/);
});

test('iOS message scroll re-sticks to the end only when content grows, so the user can scroll up', () => {
  const swiftRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfChatRuntime.swift', import.meta.url), 'utf8');
  assert.match(swiftRuntime, /let grew = metrics\.contentHeight > contentHeight/);
  assert.match(swiftRuntime, /if stickToBottom && isAtEnd && grew && !atEndNow \{/);
});
