import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys, behaviorWarnings } from '../src/native/mapping/behaviors.mjs';
import { stackOf } from '../src/native/mapping/stack.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const real = () => JSON.parse(readFileSync(new URL('../../../components/avatar-stack.spec.json', import.meta.url), 'utf8'));

const rule = (spec) => {
  try {
    checkNativeSpec(spec, options);
  } catch (error) {
    return error.details?.rule;
  }
  return null;
};

test('the spec schema has a stack behavior with five required names and an optional press', () => {
  const stack = schema.properties.behavior.properties.stack;
  assert.deepEqual([...stack.required].sort(), ['count', 'item', 'label', 'max', 'more']);
  assert.deepEqual(Object.keys(stack.properties).sort(), ['count', 'item', 'label', 'max', 'more', 'press']);
  assert.equal(stack.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema, and stack is emitted', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('stack'));
  assert.deepEqual(behaviorWarnings({ stack: {} }), []);
});

test('stackOf reads the repeated part, its one slot and the overflow part from the structure', () => {
  assert.deepEqual(stackOf(real()), {
    count: 'count',
    max: 'max',
    item: 'ring',
    more: 'more',
    label: 'label',
    press: 'onPress',
    slot: 'avatar',
    hasText: true,
  });
  assert.equal(stackOf({ behavior: {} }), null);
});

test('the check passes on the real spec and names each broken reference', () => {
  assert.equal(rule(real()), null);
  const broken = (change) => {
    const spec = real();
    change(spec);
    return rule(spec);
  };
  assert.equal(broken((spec) => { spec.behavior.stack.count = 'size'; }), 'stack');
  assert.equal(broken((spec) => { spec.behavior.stack.max = 'label'; }), 'stack');
  assert.equal(broken((spec) => { spec.behavior.stack.label = 'max'; }), 'stack');
  assert.equal(broken((spec) => { spec.behavior.stack.press = 'label'; }), 'stack');
  assert.equal(broken((spec) => { spec.behavior.stack.item = 'nowhere'; }), 'stack');
  assert.equal(broken((spec) => { spec.behavior.stack.more = 'nowhere'; }), 'stack');
  assert.equal(broken((spec) => { delete spec.structure.root.children[0].children; spec.structure.root.children[0].children = []; }), 'stack');
  assert.equal(broken((spec) => { spec.structure.root.children[1].children = []; }), 'stack');
  assert.equal(broken((spec) => { delete spec.behavior.stack.press; }), null);
});
