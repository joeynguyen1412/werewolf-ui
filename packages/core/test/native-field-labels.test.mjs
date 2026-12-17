import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const golden = (platform, name) => readFileSync(new URL(`./golden/${platform}/${name}`, import.meta.url), 'utf8');

for (const name of ['WerewolfInput.swift', 'WerewolfTextarea.swift', 'WerewolfNumberInput.swift']) {
  test(`ios ${name}: VoiceOver reads the placeholder once, as the field's label`, () => {
    const code = golden('ios', name);
    assert.match(code, /Text\(placeholder\)\s+\.allowsHitTesting\(false\)\s+\.accessibilityHidden\(true\)/);
    assert.match(code, /\.accessibilityLabel\(placeholder\)/);
  });
}

test('the one-time code field is labelled on both platforms', () => {
  assert.match(golden('ios', 'WerewolfOtpInput.swift'), /\.textContentType\(\.oneTimeCode\)\s+\.accessibilityLabel\(strings\.verificationCode\)/);
  const kotlin = golden('android', 'WerewolfOtpInput.kt');
  assert.match(kotlin, /val codeLabel = LocalWerewolfStrings\.current\.verificationCode/);
  assert.match(kotlin, /contentType = ContentType\.SmsOtpCode; contentDescription = codeLabel/);
});

test('ios toggles flip when the finger lifts, not when it lands', () => {
  for (const name of ['WerewolfSwitch.swift', 'WerewolfCheckbox.swift']) {
    const code = golden('ios', name);
    assert.doesNotMatch(code, /onLongPressGesture\(minimumDuration: 0/, name);
    assert.match(code, /\.werewolfToggleTap\(isPressed: \$isPressed, perform: onToggle\)/, name);
  }
  const runtime = readFileSync(new URL('../src/native/runtime/ios/WerewolfModifiers.swift', import.meta.url), 'utf8');
  assert.match(runtime, /\.onTapGesture\(perform: action\)\s+\.onLongPressGesture\(minimumDuration: \.infinity, maximumDistance: 10, pressing:/);
});
