import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/tokenizer.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfTokenizerRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfTokenizerRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Tokenizer spec passes the native completeness checks and requires token', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['token']);
  assert.deepEqual([...spec.native.deferred.props].sort(), ['name', 'removeLabel']);
  assert.deepEqual(spec.props.label.platforms, ['ios', 'android']);
});

test('swift: emits WerewolfTokenizer using WerewolfTokenizerControl and WerewolfToken inside WerewolfFlowLayout', () => {
  const { swift } = emitted();
  assert.match(swift, /public enum WerewolfTokenizerSize \{/);
  assert.match(swift, /public struct WerewolfTokenizer: View \{/);
  assert.match(swift, /WerewolfTokenizerControl\(/);
  assert.match(swift, /WerewolfToken\(color: \.gray\)/);
  assert.match(swift, /WerewolfTokenizerChipContent\(/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(iosRuntime, /werewolfIcons\.x/);
  assert.match(iosRuntime, /struct WerewolfFlowLayout: Layout/);
});

test('compose: emits WerewolfTokenizer using WerewolfTokenizerControl and WerewolfToken inside FlowRow', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /enum class WerewolfTokenizerSize \{/);
  assert.match(code, /fun WerewolfTokenizer\(/);
  assert.match(code, /WerewolfTokenizerControl\(/);
  assert.match(code, /WerewolfToken\(color = WerewolfTokenColor\.Gray\)/);
  assert.match(code, /WerewolfTokenizerChipContent\(/);
  assert.match(code, /\.werewolfHitArea\(\)/);
  assert.match(androidRuntime, /icons\.x/);
  assert.match(androidRuntime, /FlowRow\(/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('ios WerewolfFlowLayout keeps a too-wide item inside the row and centers each row once it is measured', () => {
  const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfTokenizerRuntime.swift', import.meta.url), 'utf8');
  assert.match(iosRuntime, /if size\.width > maxWidth \{\s+size = subview\.sizeThatFits\(ProposedViewSize\(width: maxWidth, height: nil\)\)/);
  assert.match(iosRuntime, /guard let width = proposal\.width, width\.isFinite else \{ return \.infinity \}/);
  assert.match(iosRuntime, /y: y \+ \(row\.height - item\.size\.height\) \/ 2/);
});

test('android tokenizer: backspace in an empty field removes the last token on a soft keyboard too', () => {
  const runtime = readFileSync(new URL('../src/native/runtime/android/WerewolfTokenizerRuntime.kt', import.meta.url), 'utf8');
  assert.match(runtime, /private const val TokenizerSentinel = "\\u200B"/);
  assert.match(runtime, /!text\.startsWith\(TokenizerSentinel\) -> \{\s+if \(draft\.isEmpty\(\) && text\.isEmpty\(\) && currentValues\.isNotEmpty\(\)\) removeAt\(currentValues\.lastIndex\)/);
  assert.match(runtime, /\.onPreviewKeyEvent \{ event ->/, 'a hardware Backspace still works');
});
