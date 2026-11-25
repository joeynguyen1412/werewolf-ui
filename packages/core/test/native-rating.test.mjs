import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/rating.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfRatingRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfRatingRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Rating spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['allowHalf', 'itemLabel', 'locale', 'name', 'required', 'valueText']);
  assert.deepEqual(spec.props.label.platforms, ['ios', 'android']);
});

test('swift: emits whole-star Rating with star and starFilled icons, target-min hit area, and readOnly image role', () => {
  const { swift } = emitted();
  assert.match(swift, /public enum WerewolfRatingSize \{/);
  assert.match(swift, /public struct WerewolfRating: View \{/);
  assert.match(swift, /defaultValue: Int = 0,/);
  assert.match(swift, /WerewolfRatingControl\(/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(iosRuntime, /werewolfIcons\.starFilled : werewolfIcons\.star/);
  assert.match(iosRuntime, /\.werewolfHitArea\(\)/);
  assert.match(iosRuntime, /t\.colorWarning/);
  assert.match(iosRuntime, /t\.colorIconSecondary/);
  assert.match(iosRuntime, /t\.colorIconDisabled/);
  assert.match(iosRuntime, /t\.radiusInner/);
  assert.match(iosRuntime, /t\.spacingXs/);
  assert.match(iosRuntime, /\.accessibilityAddTraits\(readOnly \? \.isImage : \[\]\)/);
});

test('compose: emits whole-star Rating with star and starFilled icons, target-min hit area, and readOnly image role', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /enum class WerewolfRatingSize \{/);
  assert.match(code, /fun WerewolfRating\(/);
  assert.match(code, /defaultValue: Int = 0,/);
  assert.match(code, /WerewolfRatingControl\(/);
  assert.match(code, /\.werewolfHitArea\(\)/);
  assert.match(androidRuntime, /icons\.starFilled else icons\.star/);
  assert.match(androidRuntime, /\.werewolfHitArea\(\)/);
  assert.match(androidRuntime, /t\.colorWarning/);
  assert.match(androidRuntime, /t\.colorIconSecondary/);
  assert.match(androidRuntime, /t\.colorIconDisabled/);
  assert.match(androidRuntime, /t\.radiusInner/);
  assert.match(androidRuntime, /t\.spacingXs/);
  assert.match(androidRuntime, /Role\.Image/);
  assert.match(androidRuntime, /Role\.RadioButton/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
