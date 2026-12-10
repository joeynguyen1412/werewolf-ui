import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/composer.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Composer spec passes native completeness checks, is stable on both platforms, and lists deferrals', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['button']);
  assert.deepEqual([...spec.native.deferred.props].sort(), ['labels', 'name', 'onTypingChange', 'submitOnEnter', 'typingTimeout']);
  assert.deepEqual(spec.native.deferred.keyboard, ['Enter', 'Shift + Enter', 'Tab']);
  for (const name of spec.native.deferred.props) {
    assert.deepEqual(spec.props[name].platforms, ['web'], name);
  }
  assert.equal(spec.props.autoFocus.platforms, undefined);
});

test('swift: emits WerewolfComposer with growing multiline field, autoFocus, reply bar, slots, and send/stop buttons', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfComposerReply: Equatable \{/);
  assert.match(swift, /public struct WerewolfComposer: View \{/);
  assert.match(swift, /label: String,/);
  assert.match(swift, /value: String\? = nil,/);
  assert.match(swift, /defaultValue: String = "",/);
  assert.match(swift, /maxRows: Int = 8,/);
  assert.match(swift, /autoFocus: Bool = false,/);
  assert.match(swift, /replyTo: WerewolfComposerReply\? = nil,/);
  assert.match(swift, /TextField\("", text: fieldBinding, axis: \.vertical\)/);
  assert.match(swift, /\.lineLimit\(1\.\.\.max\(1, maxRows\)\)/);
  assert.match(swift, /\.submitLabel\(\.send\)/);
  assert.match(swift, /if autoFocus && !effectiveDisabled \{ isFocused = true \}/);
  assert.match(swift, /WerewolfButton\(iconOnly: true, accessibilityLabel: stopLabel \?\? strings\.stop, size: \.sm, variant: \.secondary, action: onStop\)/);
  assert.match(swift, /WerewolfButton\(iconOnly: true, accessibilityLabel: sendLabel \?\? strings\.send, size: \.sm, variant: \.solid, action: send\)/);
  assert.match(swift, /werewolfIcons\.arrowBackUp/);
  assert.match(swift, /werewolfIcons\.send/);
  assert.match(swift, /werewolfIcons\.stop/);
  assert.match(swift, /werewolfIcons\.x/);
  assert.match(swift, /WerewolfMotion\(\)/);
});

test('compose: emits WerewolfComposer with growing multiline field, autoFocus, reply bar, slots, and send/stop buttons', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /data class WerewolfComposerReply\(/);
  assert.match(code, /fun WerewolfComposer\(/);
  assert.match(code, /label: String,/);
  assert.match(code, /value: String\? = null,/);
  assert.match(code, /defaultValue: String = "",/);
  assert.match(code, /maxRows: Int = 8,/);
  assert.match(code, /autoFocus: Boolean = false,/);
  assert.match(code, /replyTo: WerewolfComposerReply\? = null,/);
  assert.match(code, /BasicTextField\(/);
  assert.match(code, /minLines = 1,/);
  assert.match(code, /maxLines = maxRows\.coerceAtLeast\(1\),/);
  assert.match(code, /imeAction = ImeAction\.Send/);
  assert.match(code, /if \(autoFocus && enabled\) fieldFocus\.requestFocus\(\)/);
  assert.match(code, /icons\.arrowBackUp/);
  assert.match(code, /icons\.send/);
  assert.match(code, /icons\.stop/);
  assert.match(code, /icons\.x/);
  assert.match(code, /rememberReduceMotion\(\)/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('composer icons exist in core and consumer WerewolfIcons on both platforms', () => {
  const swiftCore = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const swiftConsumer = readFileSync(new URL('../../cli/consumers/native/ios/Sources/Generated/Runtime/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlinCore = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  const kotlinConsumer = readFileSync(new URL('../../cli/consumers/native/android/src/main/kotlin/dev/werewolfui/runtime/WerewolfIcons.kt', import.meta.url), 'utf8');
  assert.equal(swiftCore, swiftConsumer);
  assert.equal(kotlinCore, kotlinConsumer);
  for (const name of ['arrowBackUp', 'send', 'stop']) {
    assert.match(swiftCore, new RegExp(`public var ${name}: Image`), name);
    assert.match(kotlinCore, new RegExp(`val ${name}: ImageVector = WerewolfIconDefaults\\.${name}`), name);
  }
});
