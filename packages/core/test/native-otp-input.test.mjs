import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/otp-input.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const irFor = () => resolveSpec(spec, options);
const swift = () => emitSwift(irFor(), { version: VERSION }).content;
const kotlin = () => emitKotlin(irFor(), { version: VERSION });

test('otp-input spec passes completeness checks, is stable on both platforms, and lists deferrals', () => {
  checkNativeSpec(spec, options);
  const ir = irFor();
  assert.equal(spec.native.status.ios, 'stable');
  assert.equal(spec.native.status.android, 'stable');
  assert.deepEqual(ir.deferred.props, ['defaultValue', 'required', 'name']);
  assert.deepEqual(spec.native.deferred.keyboard, ['Left / Right', 'Paste']);
  assert.equal(ir.props.defaultValue, undefined);
  assert.equal(ir.props.required, undefined);
  assert.equal(ir.props.name, undefined);
  assert.deepEqual(ir.behavior.cells, spec.behavior.cells);
});

test('swift: emits WerewolfOtpInput with joined/split cells, oneTimeCode, keyboard type, and output rules', () => {
  const ir = irFor();
  const content = swift();
  assert.match(content, /public struct WerewolfOtpInput: View/);
  assert.match(content, /public enum WerewolfOtpInputVariant/);
  assert.match(content, /public enum WerewolfOtpInputPattern/);
  assert.match(content, /public enum WerewolfOtpInputSize/);
  assert.match(content, /\.textContentType\(\.oneTimeCode\)/);
  assert.match(content, /\.keyboardType\(pattern == \.numeric \? \.numberPad : \.asciiCapable\)/);
  assert.match(content, /UnevenRoundedRectangle/);
  assert.match(content, /onComplete\?\(next\)/);
  assert.match(content, /\.werewolfFocusRing\(/);
  assert.match(content, /\.werewolfHitArea\(\)/);
  assert.equal(content.match(/^import .+$/gm).join('\n'), 'import SwiftUI');
  assert.deepEqual(checkOutputRules(content, ir, 'swift'), []);
  assert.doesNotMatch(content, /\u2014/);
});

test('kotlin: emits WerewolfOtpInput with joined/split cells, SmsOtpCode autofill, keyboard type, and output rules', () => {
  const ir = irFor();
  const file = kotlin();
  assert.deepEqual(file.warnings, []);
  const content = file.content;
  assert.match(content, /fun WerewolfOtpInput\(/);
  assert.match(content, /enum class WerewolfOtpInputVariant/);
  assert.match(content, /enum class WerewolfOtpInputPattern/);
  assert.match(content, /enum class WerewolfOtpInputSize/);
  assert.match(content, /ContentType\.SmsOtpCode/);
  assert.match(content, /KeyboardType\.Number/);
  assert.match(content, /KeyboardType\.Ascii/);
  assert.match(content, /onComplete\?\.invoke\(next\)/);
  assert.match(content, /\.werewolfFocusRing\(/);
  assert.match(content, /\.werewolfHitArea\(\)/);
  assert.deepEqual(checkOutputRules(content, ir, 'kotlin'), []);
  assert.doesNotMatch(content, /\u2014/);
});

test('output is deterministic across repeated calls', () => {
  assert.equal(swift(), swift());
  assert.equal(kotlin().content, kotlin().content);
});
