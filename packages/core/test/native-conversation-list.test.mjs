import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/conversation-list.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swift = emitSwift(ir, { version: VERSION });
const kotlin = emitKotlin(ir, { version: VERSION });

test('ConversationList spec passes native completeness checks and defers web-only props', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['list', 'avatar']);
  assert.deepEqual(spec.native.deferred.props, ['href', 'asChild', 'dateTime', 'labels']);
});

test('ConversationList emits WerewolfConversationList and WerewolfConversationListItem on both platforms', () => {
  assert.equal(swift.path, 'WerewolfConversationList.swift');
  assert.match(swift.content, /public struct WerewolfConversationList<ContentContent: View>: View/);
  assert.match(swift.content, /public struct WerewolfConversationListItem<TitleContent: View>: View/);
  assert.match(swift.content, /WerewolfList\(label: label, variant: \.grouped\)/);
  assert.match(swift.content, /WerewolfListItem\(/);
  assert.match(swift.content, /WerewolfTypingDots\(\)/);

  assert.equal(kotlin.path, 'android/WerewolfConversationList.kt');
  assert.deepEqual(kotlin.warnings, []);
  assert.match(kotlin.content, /fun WerewolfConversationList\(/);
  assert.match(kotlin.content, /fun WerewolfConversationListItem\(/);
  assert.match(kotlin.content, /WerewolfList\(/);
  assert.match(kotlin.content, /WerewolfListVariant\.Grouped/);
  assert.match(kotlin.content, /WerewolfListItem\(/);
  assert.match(kotlin.content, /WerewolfTypingDots\(\)/);
});

test('ConversationList binds spec tokens for title, time, preview, typing, and unread', () => {
  for (const token of [
    't.fontSizeSm',
    't.fontWeightMedium',
    't.fontWeightSemibold',
    't.colorTextPrimary',
    't.colorTextOnMuted',
    't.fontSizeXs',
    't.colorTextTertiary',
    't.colorTextSecondary',
    't.spacingXs',
    't.colorAccent',
    't.sizeInlineSm',
    't.colorTextOnAccent',
  ]) {
    assert.ok(swift.content.includes(token), `Swift missing ${token}`);
    assert.ok(kotlin.content.includes(token), `Kotlin missing ${token}`);
  }
});

test('ConversationList supports 99+ cap, unread dot, and swipe actions without hardcoded colors', () => {
  for (const code of [swift.content, kotlin.content]) {
    assert.ok(code.includes('werewolfUnreadBadgeText'));
    assert.ok(code.includes('unreadDot'));
    assert.ok(code.includes('leadingActions'));
    assert.ok(code.includes('trailingActions'));
    assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}/.test(code));
  }
  const swiftRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfChatRuntime.swift', import.meta.url), 'utf8');
  const kotlinRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfChatRuntime.kt', import.meta.url), 'utf8');
  assert.ok(swiftRuntime.includes('99+'));
  assert.match(kotlinRuntime, /MAX_UNREAD_BADGE\s*=\s*99/);
});

test('WerewolfChatRuntime defines WerewolfTypingDots reading durationLoop and reduce-motion', () => {
  const swiftRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfChatRuntime.swift', import.meta.url), 'utf8');
  const kotlinRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfChatRuntime.kt', import.meta.url), 'utf8');
  assert.match(swiftRuntime, /public struct WerewolfTypingDots: View/);
  assert.match(swiftRuntime, /theme\.durationLoop/);
  assert.match(swiftRuntime, /WerewolfMotion\(\)/);
  assert.match(swiftRuntime, /motion\.reduced/);

  assert.match(kotlinRuntime, /fun WerewolfTypingDots\(/);
  assert.match(kotlinRuntime, /theme\.durationLoopMs/);
  assert.match(kotlinRuntime, /rememberReduceMotion\(\)/);
});
