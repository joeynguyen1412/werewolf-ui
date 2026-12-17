import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const runtime = (name) => readFileSync(new URL(`../src/native/runtime/ios/${name}`, import.meta.url), 'utf8');

// A drag that a scroll view takes is cancelled and never reaches onEnded. Each of these drags tracks
// its own engaged or ignoring flags, so each needs a gesture state that resets on cancel too.
for (const [file, handler] of [
  ['WerewolfListRuntime.swift', 'settleCancelledDrag'],
  ['WerewolfSliderRuntime.swift', 'finishCancelledDrag'],
  ['WerewolfChartInteraction.swift', 'endCancelledDrag'],
]) {
  test(`ios ${file}: a cancelled drag clears its flags`, () => {
    const source = runtime(file);
    assert.match(source, /@GestureState private var dragActive = false/);
    assert.match(source, /\.updating\(\$dragActive\) \{ _, active, _ in active = true \}/);
    assert.match(source, new RegExp(`\\.onChange\\(of: dragActive\\) \\{ active in\\s+if !active \\{ ${handler}\\(\\) \\}`));
    assert.match(source, new RegExp(`private func ${handler}\\(\\) \\{\\s+DispatchQueue\\.main\\.async \\{`));
  });
}

test('android rememberReduceMotion follows the setting while the screen is open', () => {
  const source = readFileSync(new URL('../src/native/runtime/android/WerewolfModifiers.kt', import.meta.url), 'utf8');
  const body = source.slice(source.indexOf('fun rememberReduceMotion'), source.indexOf('private fun readReduceMotion'));
  assert.match(body, /registerContentObserver\(Settings\.Global\.getUriFor\(Settings\.Global\.ANIMATOR_DURATION_SCALE\)/);
  assert.match(body, /onDispose \{ if \(registered\) resolver\.unregisterContentObserver\(observer\) \}/);
});

test('android meter pulses only while the value is unknown', () => {
  const source = readFileSync(new URL('../src/native/runtime/android/WerewolfMeter.kt', import.meta.url), 'utf8');
  assert.match(source, /val accentAlpha = if \(fraction == null && !reduced\) meterPulseAlpha\(pulseMs\) else 1f/);
  const meter = source.slice(0, source.indexOf('private fun meterPulseAlpha'));
  assert.doesNotMatch(meter.slice(meter.indexOf('val reduced = rememberReduceMotion()')), /rememberInfiniteTransition/);
});

test('android reply and forward glyphs mirror in a right-to-left layout', () => {
  const source = readFileSync(new URL('../src/native/runtime/android/WerewolfMessageActionsRuntime.kt', import.meta.url), 'utf8');
  assert.match(source, /actionGlyph\("WerewolfMessageReply", autoMirror = true\)/);
  assert.match(source, /actionGlyph\("WerewolfMessageForward", autoMirror = true\)/);
  assert.match(source, /autoMirror = autoMirror,/);
});

test('android pending rows keep their own state description when not pending', () => {
  const source = readFileSync(new URL('../src/native/runtime/android/WerewolfTableRuntime.kt', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /stateDescription = if \(pending\) label else ""/);
  assert.match(source, /if \(pending\) stateDescription = label/);
});

test('android slider: a TalkBack step moves by the slider step', () => {
  const source = readFileSync(new URL('../src/native/runtime/android/WerewolfSliderRuntime.kt', import.meta.url), 'utf8');
  assert.match(source, /val keyStep = \(max\(lower, upper\) - lower\) \/ \(if \(stepCount > 0\) stepCount \+ 1 else 20\)/);
  assert.match(source, /isStep -> WerewolfRange\.adjusted\(currentValue, if \(delta > 0f\) 1 else -1, lower, upper, step, snaps\)/);
});

test('android emoji category tabs are one node each, pressable across the hit area', () => {
  const source = readFileSync(new URL('../src/native/runtime/android/WerewolfEmojiPickerRuntime.kt', import.meta.url), 'utf8');
  assert.match(source, /\.werewolfHitArea\(\)\s+\.hoverable\(interactionSource = interaction, enabled = enabled\)\s+\.clickable\(\s+interactionSource = interaction,\s+indication = null,\s+enabled = enabled,\s+role = Role\.Tab,/);
  assert.match(source, /\}\s+\.semantics \{\s+contentDescription = section\.label\s+selected = isCurrent\s+\}/);
});
