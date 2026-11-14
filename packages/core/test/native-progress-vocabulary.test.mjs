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
    value: { type: 'number', description: 'How much is done.' },
    max: { type: 'number', default: 100, description: 'The value when done.' },
  },
  states: ['default'],
  a11y: { role: 'progressbar' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'vertical',
      children: [
        { part: 'track', kind: 'meter', form: 'bar', indicator: 'indicator' },
        { part: 'value', kind: 'text', percent: true },
      ],
    },
  },
  behavior: { progress: { value: 'value', max: 'max' } },
  tokens: {
    base: {
      track: { 'background-color': 'color-background-gray' },
      indicator: { 'background-color': 'color-accent' },
      value: { color: 'color-text-secondary' },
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

test('the spec schema has a meter kind with a closed form, a progress behavior and a percent text', () => {
  const node = schema.$defs.structureNode;
  assert.ok(node.properties.kind.enum.includes('meter'));
  assert.deepEqual(node.properties.form, { enum: ['bar', 'ring', 'half-ring'] });
  assert.deepEqual(node.properties.percent, { type: 'boolean' });
  const meter = node.allOf.find((entry) => entry.if?.properties?.kind?.const === 'meter');
  assert.deepEqual(meter?.then?.required, ['form', 'indicator']);
  const progress = schema.properties.behavior.properties.progress;
  assert.deepEqual(progress.required, ['value', 'max']);
  assert.equal(progress.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema, and progress is not emitted yet', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('progress'));
  assert.deepEqual(behaviorWarnings({ progress: {} }), ['progress behavior is not emitted yet']);
});

test('a progress spec with a meter and a percent text passes the completeness checks', () => {
  checkNativeSpec(probe(), options);
});

test('the indicator named by a meter is a known part, so bindings on it pass', () => {
  assert.equal(rule(probe()), null);
  assert.equal(rule(probe((spec) => { spec.tokens.base.thumb = { 'background-color': 'color-accent' }; return spec; })), 'part');
});

test('a meter or a percent text needs the progress behavior and number props that exist', () => {
  assert.equal(rule(probe((spec) => { delete spec.behavior; return spec; })), 'progress');
  assert.equal(rule(probe((spec) => { spec.behavior.progress.value = 'done'; return spec; })), 'progress');
  assert.equal(rule(probe((spec) => { spec.behavior.progress.max = 'total'; return spec; })), 'progress');
  assert.equal(rule(probe((spec) => { spec.props.max.type = 'string'; return spec; })), 'progress');
});
