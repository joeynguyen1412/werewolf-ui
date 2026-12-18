import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/progress.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Progress spec passes the native completeness checks', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.behavior.progress, { value: 'value', max: 'max' });
  assert.deepEqual(spec.behavior.pulse, { part: 'indicator', duration: 'duration-loop' });
});

test('swift: value is optional, the fraction is clamped and the meter draws all three forms', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfProgress: View \{/);
  assert.match(swift, /value: Double\? = nil/);
  assert.match(swift, /max: Double = 100/);
  assert.match(swift, /private var progressFraction: Double\? \{\n\s+guard let value, max > 0 else \{ return nil \}\n\s+return Swift\.min\(Swift\.max\(value \/ max, 0\), 1\)\n\s+\}/);
  for (const form of ['.bar', '.ring', '.halfRing']) assert.match(swift, new RegExp(`WerewolfMeter\\(\\n\\s+form: \\${form},`));
  assert.match(swift, /fraction: progressFraction,/);
  assert.match(swift, /pulse: t\.durationLoop/);
  assert.match(swift, /animation: /);
});

test('swift: the percentage is tabular, hidden from assistive tech, and the meter reads its value', () => {
  const { swift } = emitted();
  assert.match(swift, /Text\(WerewolfMeterText\.percent\(progressFraction\)\)/);
  assert.match(swift, /\.monospacedDigit\(\)/);
  assert.match(swift, /\.accessibilityElement\(children: \.combine\)/);
  assert.match(swift, /\.accessibilityValue\(Text\(progressValueText\)\)/);
  assert.match(swift, /alignment: \.bottom/);
});

test('compose: value is a nullable Float, progressSemantics names the value and the bottom text sits low', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /value: Float\? = null,/);
  assert.match(code, /max: Float = 100f,/);
  assert.match(code, /val progressFraction: Float\? = value\?\.let \{ if \(max > 0f\) \(it \/ max\)\.coerceIn\(0f, 1f\) else 0f \}/);
  assert.match(code, /import androidx\.compose\.foundation\.progressSemantics/);
  assert.match(code, /\.then\(if \(progressFraction != null\) Modifier\.progressSemantics\(progressFraction\) else Modifier\.progressSemantics\(\)\)/);
  for (const form of ['Bar', 'Ring', 'HalfRing']) assert.match(code, new RegExp(`WerewolfMeter\\(\\n\\s+form = WerewolfMeterForm\\.${form},`));
  assert.match(code, /WerewolfMeterText\.percent\(progressFraction\)/);
  assert.match(code, /Alignment\.BottomCenter/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('only the bar receives the inset, recessed rail and indicator glow', () => {
  const { swift, kotlin } = emitted();
  for (const code of [swift, kotlin.content]) {
    assert.equal(code.match(/trackShadow[: =]+trackInsetShadow/g)?.length, 1);
    assert.equal(code.match(/glow[: =]+indicatorBoxShadow/g)?.length, 1);
    assert.match(code, /inset[: =]+\(trackBorderWidth .*\) \+ \(trackPadding /);
  }
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('the meter runtime has a bar, a ring and a half ring in both languages and no hardcoded color', () => {
  const swift = readFileSync(new URL('../src/native/runtime/ios/WerewolfMeter.swift', import.meta.url), 'utf8');
  const kotlin = readFileSync(new URL('../src/native/runtime/android/WerewolfMeter.kt', import.meta.url), 'utf8');
  for (const name of ['bar', 'ring', 'halfRing']) assert.match(swift, new RegExp(`case ${name}`));
  for (const name of ['Bar', 'Ring', 'HalfRing']) assert.match(kotlin, new RegExp(`\\b${name},`));
  assert.match(swift, /werewolfPulse\(duration: pulse\)/);
  assert.match(kotlin, /rememberReduceMotion\(\)/);
  assert.doesNotMatch(swift + kotlin, /#[0-9A-Fa-f]{3,8}\b|Color\(0x/);
});
