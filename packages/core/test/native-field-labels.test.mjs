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
