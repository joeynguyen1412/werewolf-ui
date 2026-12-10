import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/message-bubble.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swiftFile = emitSwift(ir, { version: VERSION });
const swift = swiftFile.content;
const kotlinFile = emitKotlin(ir, { version: VERSION });
const kotlin = kotlinFile.content;

test('the MessageBubble spec passes native completeness checks, is stable on both platforms, and lists deferrals', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['dateTime', 'replyTo', 'toolbar', 'actions']);
  assert.deepEqual(spec.native.deferred.parts, ['select', 'reply', 'toolbar', 'actions']);
  assert.deepEqual(spec.native.deferred.states, ['selected']);
  assert.deepEqual(spec.native.deferred.keyboard, ['Tab', 'Arrow Left / Arrow Right', 'Space']);
  for (const name of spec.native.deferred.props) {
    assert.deepEqual(spec.props[name].platforms, ['web'], name);
  }
});

test('Swift and Kotlin emit WerewolfMessageBubble, enums, reaction and label types with zero Kotlin warnings', () => {
  assert.equal(swiftFile.path, 'WerewolfMessageBubble.swift');
  assert.equal(kotlinFile.path, 'android/WerewolfMessageBubble.kt');
  assert.deepEqual(kotlinFile.warnings, []);

  assert.match(swift, /public enum WerewolfMessageBubbleSide \{\n    case start\n    case end\n\}/);
  assert.match(swift, /public enum WerewolfMessageBubbleVariant \{\n    case `default`\n    case accent\n    case plain\n\}/);
  assert.match(swift, /public enum WerewolfMessageBubbleStatus \{\n    case sending\n    case sent\n    case delivered\n    case read\n    case failed\n\}/);
  assert.match(swift, /public struct WerewolfMessageReaction: Equatable \{/);
  assert.match(swift, /public struct WerewolfMessageBubbleLabels: Equatable \{/);
  assert.match(swift, /public struct WerewolfMessageBubble<Content: View>: View \{/);

  assert.match(kotlin, /^enum class WerewolfMessageBubbleSide \{/m);
  assert.match(kotlin, /^enum class WerewolfMessageBubbleVariant \{/m);
  assert.match(kotlin, /^enum class WerewolfMessageBubbleStatus \{/m);
  assert.match(kotlin, /^data class WerewolfMessageReaction\(/m);
  assert.match(kotlin, /^data class WerewolfMessageBubbleLabels\(/m);
  assert.match(kotlin, /^fun WerewolfMessageBubble\(/m);
});

test('delivery statuses use clock, check, checkDouble, and alertTriangle with accent read and danger failed + onRetry', () => {
  for (const [text, pattern] of [
    [swift, /werewolfIcons\.clock/],
    [swift, /werewolfIcons\.check\b/],
    [swift, /werewolfIcons\.checkDouble/],
    [swift, /werewolfIcons\.alertTriangle/],
    [swift, /t\.colorIconAccent/],
    [swift, /t\.colorTextDanger/],
    [swift, /if status == \.failed, let onRetry/],
    [kotlin, /icons\.clock/],
    [kotlin, /icons\.check\b/],
    [kotlin, /icons\.checkDouble/],
    [kotlin, /icons\.alertTriangle/],
    [kotlin, /t\.colorIconAccent/],
    [kotlin, /t\.colorTextDanger/],
    [kotlin, /if \(status == WerewolfMessageBubbleStatus\.Failed && onRetry != null\)/],
  ]) {
    assert.match(text, pattern);
  }
});

test('reactions wrap in 24pt/dp pill chips with 44pt/dp hit areas and accent-muted when reacted', () => {
  assert.match(swift, /WerewolfFlowLayout\(spacing: t\.spacingXs\)/);
  assert.match(swift, /\.frame\(minHeight: t\.sizeInlineMd\)/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /t\.colorAccentMuted/);
  assert.match(swift, /t\.colorTextOnMuted/);

  assert.match(kotlin, /FlowRow\(/);
  assert.match(kotlin, /\.heightIn\(min = t\.sizeInlineMd\)/);
  assert.match(kotlin, /\.werewolfHitArea\(\)/);
  assert.match(kotlin, /t\.colorAccentMuted/);
  assert.match(kotlin, /t\.colorTextOnMuted/);
});

test('grouped messages hide author and avatar while preserving the avatar column width', () => {
  assert.match(swift, /if !grouped \{/);
  assert.match(swift, /if let author, !grouped \{/);
  assert.match(swift, /\.frame\(width: t\.spacing2xl\)/);

  assert.match(kotlin, /if \(!grouped\) avatar\(\)/);
  assert.match(kotlin, /if \(author != null && !grouped\)/);
  assert.match(kotlin, /\.width\(t\.spacing2xl\)/);
});

test('accessibility combines message content, hides decorative icons, and exposes reaction toggles', () => {
  assert.match(swift, /\.accessibilityElement\(children: \.combine\)/);
  assert.match(swift, /\.accessibilityHidden\(true\)/);
  assert.match(swift, /\.accessibilityAddTraits\(reaction\.reacted \? \[\.isButton, \.isSelected\] : \[\.isButton\]\)/);

  assert.match(kotlin, /semantics\(mergeDescendants = true\)/);
  assert.match(kotlin, /contentDescription = null/);
  assert.match(kotlin, /role = Role\.Checkbox/);
});

test('motion respects reduced motion and uses durationMedium and easeEnter', () => {
  assert.match(swift, /WerewolfMotion\(\)/);
  assert.match(swift, /t\.durationMedium/);
  assert.match(swift, /t\.easeEnter/);

  assert.match(kotlin, /rememberReduceMotion\(\)/);
  assert.match(kotlin, /t\.durationMediumMs/);
  assert.match(kotlin, /t\.easeEnter\.toCubicBezierEasing\(\)/);
});
