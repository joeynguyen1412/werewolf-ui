import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys, behaviorWarnings } from '../src/native/mapping/behaviors.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (change = (spec) => spec) => change({
  name: 'probe',
  props: {
    value: { type: 'number', description: 'The number.' },
    defaultValue: { type: 'number', default: 0, description: 'The first number.' },
    onValueChange: { type: 'function', tsType: '(value: number) => void', description: 'Called with the next number.' },
    min: { type: 'number', default: 0, description: 'Lowest value.' },
    max: { type: 'number', description: 'Highest value.' },
    step: { type: 'number', default: 1, description: 'Amount per step.' },
  },
  states: ['default'],
  a11y: { role: 'spinbutton' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'horizontal',
      align: 'center',
      children: [
        { part: 'decrement', kind: 'box', children: [{ part: 'minusMark', kind: 'icon', glyph: 'minus' }] },
        { part: 'display', kind: 'text' },
        { part: 'increment', kind: 'box', children: [{ part: 'plusMark', kind: 'icon', glyph: 'plus' }] },
      ],
    },
  },
  behavior: {
    step: {
      prop: 'value',
      default: 'defaultValue',
      event: 'onValueChange',
      min: 'min',
      max: 'max',
      step: 'step',
      decrement: 'decrement',
      increment: 'increment',
      display: 'display',
    },
  },
  tokens: {
    base: {
      root: { 'background-color': 'color-background-raised' },
      display: { color: 'color-text-primary' },
    },
  },
  native: { status: { ios: 'draft', android: 'draft' } },
});

const rule = (spec) => {
  try {
    checkNativeSpec(spec, options);
  } catch (error) {
    return error.details?.rule;
  }
  return null;
};

test('the spec schema has a step behavior and a plus glyph', () => {
  const step = schema.properties.behavior.properties.step;
  assert.deepEqual(step.required, ['prop', 'event', 'decrement', 'increment', 'display']);
  assert.deepEqual(Object.keys(step.properties).sort(), ['clampOnBlur', 'decrement', 'default', 'display', 'event', 'increment', 'max', 'min', 'nullable', 'prop', 'step']);
  assert.equal(step.additionalProperties, false);
  assert.deepEqual(schema.$defs.structureNode.properties.glyph, { enum: ['check', 'check-double', 'minus', 'plus', 'x', 'chevron-end', 'chevron-down', 'chevron-up', 'arrow-up', 'arrow-down', 'alert-triangle', 'alert-circle', 'info-circle', 'circle-check', 'circle-check-filled', 'circle-dashed', 'copy', 'calendar', 'clock'] });
});

test('behavior keys stay the closed vocabulary in the spec schema, and step is emitted', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('step'));
  assert.deepEqual(behaviorWarnings({ step: {} }), []);
});

test('a step spec with two buttons and a display passes the completeness checks', () => {
  assert.equal(rule(probe()), null);
});

test('step names number props, an event prop and parts that exist', () => {
  assert.equal(rule(probe((spec) => { spec.behavior.step.prop = 'total'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.props.value.type = 'string'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.behavior.step.event = 'onTotal'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.behavior.step.default = 'initial'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.behavior.step.min = 'low'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.props.max.type = 'string'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.behavior.step.step = 'amount'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.behavior.step.decrement = 'less'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.behavior.step.increment = 'more'; return spec; })), 'step');
  assert.equal(rule(probe((spec) => { spec.behavior.step.display = 'readout'; return spec; })), 'step');
});

test('the icon runtime has a plus glyph on both platforms', () => {
  const swift = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlin = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  assert.match(swift, /public var plus: Image/);
  assert.ok(swift.includes('Image(systemName: "plus")'));
  assert.match(kotlin, /val plus: ImageVector/);
  assert.match(swift, /public var chevronUp: Image/);
  assert.ok(swift.includes('Image(systemName: "chevron.up")'));
  assert.match(kotlin, /val chevronUp: ImageVector/);
});

test('step accepts nullable object value/default with field display and boolean clampOnBlur', () => {
  const fieldStep = probe((spec) => {
    spec.props.value = { type: 'object', tsType: 'number | null', description: 'Nullable number.' };
    spec.props.defaultValue = { type: 'object', tsType: 'number | null', default: null, description: 'Nullable default.' };
    spec.props.clampOnBlur = { type: 'boolean', default: true, description: 'Clamp on blur.' };
    delete spec.props.min.default;
    spec.structure.root.children[1] = { part: 'display', kind: 'field' };
    spec.behavior.step.nullable = true;
    spec.behavior.step.clampOnBlur = 'clampOnBlur';
    return spec;
  });
  assert.equal(rule(fieldStep), null);
  assert.equal(rule(probe((spec) => {
    spec.props.clampOnBlur = { type: 'string', description: 'Not boolean.' };
    spec.behavior.step.clampOnBlur = 'clampOnBlur';
    return spec;
  })), 'step');
});
