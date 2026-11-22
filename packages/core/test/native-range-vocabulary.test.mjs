import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { behaviorKeys, behaviorWarnings, rangeOf, runtimeOwned } from '../src/native/mapping/behaviors.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const schema = JSON.parse(read('../../../components/spec.schema.json'));
const vectors = JSON.parse(read('./fixtures/range-vectors.json'));
const swift = {
  math: read('../src/native/runtime/ios/WerewolfRangeMath.swift'),
  control: read('../src/native/runtime/ios/WerewolfSliderRuntime.swift'),
  chart: read('../src/native/runtime/ios/WerewolfChartInteraction.swift'),
};
const kotlin = {
  math: read('../src/native/runtime/android/WerewolfRangeMath.kt'),
  slider: read('../src/native/runtime/android/WerewolfSliderRuntime.kt'),
  chart: read('../src/native/runtime/android/WerewolfChartInteraction.kt'),
};

const range = { prop: 'value', default: 'defaultValue', event: 'onValueChange', commit: 'onValueCommit', min: 'min', max: 'max', step: 'step', variant: 'variant', label: 'label', haptics: 'haptics', disabled: 'disabled' };

function spec(overrides = {}) {
  return {
    name: 'ranger',
    props: {
      value: { type: 'number', description: 'v' },
      defaultValue: { type: 'number', description: 'v' },
      onValueChange: { type: 'function', description: 'v' },
      onValueCommit: { type: 'function', description: 'v' },
      min: { type: 'number', description: 'v' },
      max: { type: 'number', description: 'v' },
      step: { type: 'number', description: 'v' },
      variant: { type: 'enum', values: ['default', 'steps'], default: 'default', description: 'v' },
      label: { type: 'string', description: 'v' },
      haptics: { type: 'boolean', description: 'v' },
      disabled: { type: 'boolean', description: 'v' },
    },
    behavior: { range },
    structure: { root: { part: 'track', kind: 'box' } },
    tokens: { base: { track: { 'background-color': 'color-background-gray' } } },
    native: { status: { ios: 'stable', android: 'stable' } },
    ...overrides,
  };
}

const options = { bindingProperties: { 'background-color': { role: 'fill' } }, tokens: { defaults: { dark: { 'color-background-gray': '#000000' } } } };

test('range is a closed behavior key, emitted, and described by the schema', () => {
  assert.ok(behaviorKeys.includes('range'));
  assert.deepEqual(behaviorWarnings({ range }), []);
  const described = schema.properties.behavior.properties.range;
  assert.deepEqual(described.required, ['prop', 'default', 'event', 'min', 'max', 'step', 'variant', 'label']);
  for (const key of Object.keys(range)) assert.ok(described.properties[key], key);
  assert.equal(described.additionalProperties, false);
});

test('rangeOf reads the behavior and a transition on a range part belongs to the runtime', () => {
  assert.equal(rangeOf({ behavior: {} }), null);
  const shaped = rangeOf({ behavior: { range } });
  assert.equal(shaped.prop, 'value');
  assert.equal(shaped.steps, 'steps');
  assert.equal(shaped.commit, 'onValueCommit');
  assert.equal(runtimeOwned({ behavior: { range }, structure: { root: {} } }, { property: 'transition-duration', part: 'range' }, 'swift'), true);
  assert.equal(runtimeOwned({ behavior: { range }, structure: { root: {} } }, { property: 'background-color', part: 'range' }, 'swift'), false);
});

test('the native check names the prop a range behavior gets wrong', () => {
  checkNativeSpec(spec(), options);
  const broken = (patch, rule) => {
    const bad = spec({ behavior: { range: { ...range, ...patch } } });
    assert.throws(() => checkNativeSpec(bad, options), (error) => error.code === 'WW_NATIVE_SPEC' && error.details.rule === 'range' && error.details.place === rule);
  };
  broken({ prop: 'label' }, 'behavior.range.prop');
  broken({ event: 'min' }, 'behavior.range.event');
  broken({ commit: 'min' }, 'behavior.range.commit');
  broken({ variant: 'step' }, 'behavior.range.variant');
  broken({ label: 'min' }, 'behavior.range.label');
  broken({ haptics: 'label' }, 'behavior.range.haptics');
  broken({ steps: 'ticks' }, 'behavior.range.steps');
});

test('both runtimes implement every function the shared vectors exercise', () => {
  assert.deepEqual(Object.keys(vectors).filter((key) => Array.isArray(vectors[key])), ['snap', 'fraction', 'valueAt', 'adjusted', 'tickValues', 'text']);
  for (const name of ['clamp', 'fraction', 'snap', 'value(at', 'adjusted', 'tickValues', 'text']) assert.match(swift.math, new RegExp(`func ${name.replace('(', '\\(')}`), `swift ${name}`);
  for (const name of ['clamp', 'fraction', 'snap', 'valueAt', 'adjusted', 'tickValues', 'text']) assert.match(kotlin.math, new RegExp(`fun ${name}\\(`), `kotlin ${name}`);
  assert.match(swift.math, /static let maxTicks = 21/);
  assert.match(kotlin.math, /MAX_TICKS = 21/);
});

test('the slider runtime reads adjustable actions, snaps only on request and ticks only while snapping with haptics on', () => {
  assert.match(swift.control, /\.accessibilityAdjustableAction \{/);
  assert.match(swift.control, /case \.increment: adjust\(by: 1\)/);
  assert.match(swift.control, /case \.decrement: adjust\(by: -1\)/);
  assert.match(swift.control, /if tick && snaps && haptics \{/);
  assert.match(kotlin.slider, /setProgress \{ target ->/);
  assert.match(kotlin.slider, /ProgressBarRangeInfo\(/);
  assert.match(kotlin.slider, /if \(snaps && haptics\) currentTick\(\)/);
  assert.match(swift.control, /let next = WerewolfRange\.adjusted/);
});

test('the slider runtime shares the scrub haptic and has no haptic call of its own', () => {
  const swiftHaptics = /UI(Selection|Impact|Notification)FeedbackGenerator|CHHapticEngine|sensoryFeedback|AudioServicesPlaySystemSound/;
  const kotlinHaptics = /performHapticFeedback|HapticFeedbackType|Vibrator|VibrationEffect|LocalHapticFeedback/;
  assert.doesNotMatch(swift.control, swiftHaptics);
  assert.doesNotMatch(swift.math, swiftHaptics);
  assert.doesNotMatch(kotlin.slider, kotlinHaptics);
  assert.doesNotMatch(kotlin.math, kotlinHaptics);
  assert.match(swift.control, /WerewolfScrubFeedback\(\)/);
  assert.match(kotlin.slider, /rememberWerewolfSelectionTick\(\)/);
  assert.match(kotlin.chart, /fun rememberWerewolfSelectionTick\(\)/);
  assert.match(kotlin.chart, /WerewolfScrub\.shouldTick\(now, last\[0\]\)/);
});

test('the slider runtime yields vertical drags, mirrors in right to left and drops motion under reduce motion', () => {
  assert.match(swift.control, /DragGesture\(minimumDistance: WerewolfScrub\.slop/);
  assert.match(swift.control, /abs\(gesture\.translation\.height\) > abs\(gesture\.translation\.width\)/);
  assert.match(swift.control, /direction == \.rightToLeft \? width - x : x/);
  assert.match(swift.control, /WerewolfMotion\(\)/);
  assert.match(swift.control, /dragging \? nil : motion\.animation/);
  assert.match(swift.control, /\.werewolfPressScale\(dragging\)/);
  assert.match(kotlin.slider, /detectHorizontalDragGestures\(/);
  assert.match(kotlin.slider, /change\.consume\(\)/);
  assert.match(kotlin.slider, /LocalLayoutDirection\.current == LayoutDirection\.Rtl/);
  assert.match(kotlin.slider, /rememberReduceMotion\(\)/);
  assert.match(kotlin.slider, /if \(reduced \|\| dragging\) snap\(\)/);
  assert.match(kotlin.slider, /\.werewolfPressScale\(dragging\)/);
});

test('the touch row is never shorter than the target minimum and the runtime holds no raw color or component library', () => {
  assert.match(swift.control, /Swift\.max\(style\.thumbHeight, t\.sizeTargetMin\)/);
  assert.match(kotlin.slider, /max\(style\.thumbHeight\.value, t\.sizeTargetMin\.value\)/);
  for (const code of [swift.control, swift.math, kotlin.slider]) {
    assert.doesNotMatch(code, /#[0-9A-Fa-f]{6,8}\b|Color\(0x|Color\(red:|androidx\.compose\.material/);
  }
});
