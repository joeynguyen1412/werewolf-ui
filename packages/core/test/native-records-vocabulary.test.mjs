import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { behaviorKeys, behaviorWarnings, recordsOf, runtimeOwned } from '../src/native/mapping/behaviors.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const schema = JSON.parse(read('../../../components/spec.schema.json'));
const swift = read('../src/native/runtime/ios/WerewolfTableRuntime.swift');
const kotlin = read('../src/native/runtime/android/WerewolfTableRuntime.kt');

const records = {
  label: 'label',
  pending: 'pending',
  pendingLabel: 'pendingLabel',
  empty: 'isEmpty',
  selecting: 'selectionMode',
  bodyPart: 'body',
  emptyPart: 'empty',
  barPart: 'selectionBar',
};

function spec(overrides = {}) {
  return {
    name: 'rows',
    props: {
      label: { type: 'string', description: 'v' },
      pending: { type: 'boolean', description: 'v' },
      pendingLabel: { type: 'string', description: 'v' },
      isEmpty: { type: 'boolean', description: 'v' },
      selectionMode: { type: 'boolean', description: 'v' },
      content: { type: 'node', description: 'v' },
      empty: { type: 'node', description: 'v' },
      selectionBar: { type: 'node', description: 'v' },
    },
    behavior: { records },
    structure: {
      root: {
        kind: 'box',
        axis: 'vertical',
        children: [
          { part: 'body', kind: 'box', axis: 'vertical', children: [{ kind: 'slot', slot: 'content' }] },
          { part: 'empty', kind: 'box', axis: 'vertical', when: 'isEmpty', children: [{ kind: 'slot', slot: 'empty' }] },
          { part: 'selectionBar', kind: 'box', axis: 'horizontal', when: 'selectionMode', children: [{ kind: 'slot', slot: 'selectionBar' }] },
        ],
      },
    },
    tokens: { base: { selectionBar: { 'background-color': 'color-background-surface' } } },
    native: { status: { ios: 'stable', android: 'stable' } },
    ...overrides,
  };
}

const options = { bindingProperties: { 'background-color': { role: 'fill' } }, tokens: { defaults: { dark: { 'color-background-surface': '#000000' } } } };

test('records is a closed behavior key, emitted, and described by the schema', () => {
  assert.ok(behaviorKeys.includes('records'));
  assert.deepEqual(behaviorWarnings({ records }), []);
  const described = schema.properties.behavior.properties.records;
  assert.deepEqual(described.required, ['label', 'pending', 'pendingLabel', 'empty', 'selecting', 'bodyPart', 'emptyPart', 'barPart']);
  for (const key of Object.keys(records)) assert.ok(described.properties[key], key);
  assert.equal(described.additionalProperties, false);
});

test('recordsOf reads the behavior and the slot each part holds', () => {
  assert.equal(recordsOf({ behavior: {} }), null);
  const shaped = recordsOf({ behavior: { records }, structure: spec().structure });
  assert.equal(shaped.pending, 'pending');
  assert.equal(shaped.selecting, 'selectionMode');
  assert.deepEqual(shaped.slots, { body: 'content', empty: 'empty', bar: 'selectionBar' });
});

test('a transition on a records part belongs to the runtime', () => {
  const ir = { behavior: { records }, structure: { root: {} } };
  assert.equal(runtimeOwned(ir, { property: 'transition-duration', part: 'body' }, 'swift'), true);
  assert.equal(runtimeOwned(ir, { property: 'background-color', part: 'selectionBar' }, 'swift'), false);
});

test('the native check names what a records behavior gets wrong', () => {
  checkNativeSpec(spec(), options);
  const broken = (patch, place) => {
    const bad = spec({ behavior: { records: { ...records, ...patch } } });
    assert.throws(() => checkNativeSpec(bad, options), (error) => error.code === 'WW_NATIVE_SPEC' && error.details.rule === 'records' && error.details.place === place);
  };
  broken({ label: 'pending' }, 'behavior.records.label');
  broken({ pendingLabel: 'pending' }, 'behavior.records.pendingLabel');
  broken({ pending: 'label' }, 'behavior.records.pending');
  broken({ empty: 'label' }, 'behavior.records.empty');
  broken({ selecting: 'label' }, 'behavior.records.selecting');
  broken({ bodyPart: 'missing' }, 'behavior.records.bodyPart');
  broken({ barPart: 'missing' }, 'behavior.records.barPart');
  const noSlot = spec();
  noSlot.structure.root.children[2].children = [];
  noSlot.behavior = { records };
  assert.throws(() => checkNativeSpec(noSlot, options), (error) => error.details.rule === 'records' && error.details.place === 'behavior.records.barPart');
});

test('iOS runtime dims, marks busy and announces politely, and follows reduce motion', () => {
  assert.match(swift, /extension View \{\s+public func werewolfPending\(_ pending: Bool, label: String\) -> some View/);
  assert.match(swift, /\.opacity\(pending \? theme\.opacityPending : 1\)/);
  assert.match(swift, /\.accessibilityValue\(pending \? label : ""\)/);
  assert.match(swift, /motion\.animation\(theme\.easeStandard, duration: theme\.durationMedium\)/);
  assert.match(swift, /UIAccessibility\.post\(notification: \.announcement, argument: label\)/);
  assert.match(swift, /#if canImport\(UIKit\)/);
  assert.doesNotMatch(swift, /\.animation\(\.easeInOut|withAnimation/);
});

test('Android runtime dims, marks busy and announces politely, and follows reduce motion', () => {
  assert.match(kotlin, /@Composable\s+fun Modifier\.werewolfPending\(pending: Boolean, label: String\): Modifier \{/);
  assert.match(kotlin, /val reduced = rememberReduceMotion\(\)/);
  assert.match(kotlin, /theme\.opacityPending/);
  assert.match(kotlin, /if \(reduced\) snap\(\) else tween\(durationMillis = theme\.durationMediumMs, easing = theme\.easeStandard\.toCubicBezierEasing\(\)\)/);
  assert.match(kotlin, /stateDescription = if \(pending\) label else ""/);
  assert.match(kotlin, /liveRegion = LiveRegionMode\.Polite/);
  assert.doesNotMatch(kotlin, /androidx\.compose\.material/);
});
