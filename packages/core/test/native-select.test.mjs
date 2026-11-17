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
    value: { type: 'string', description: 'The picked value.' },
    defaultValue: { type: 'string', description: 'The value picked at first.' },
    onValueChange: { type: 'function', description: 'Called with the picked value.' },
    label: { type: 'node', description: 'The option name.' },
  },
  states: ['default', 'checked'],
  a11y: { role: 'radiogroup' },
  structure: {
    root: { part: 'root', kind: 'box', axis: 'vertical', children: [{ kind: 'slot', slot: 'items' }] },
    item: {
      part: 'row',
      kind: 'box',
      axis: 'horizontal',
      children: [
        { part: 'item', kind: 'box', axis: 'overlay', children: [{ part: 'indicator', kind: 'shape', shape: 'circle', when: 'checked' }] },
        { part: 'label', kind: 'text', slot: 'label' },
      ],
    },
  },
  behavior: { select: { prop: 'value', default: 'defaultValue', event: 'onValueChange', item: 'item' } },
  tokens: { base: { item: { 'background-color': 'color-background-raised' }, indicator: { 'background-color': 'color-icon-on-accent' } } },
  native: { status: { ios: 'draft', android: 'draft' } },
});

test('the spec schema has a select behavior and a second structure tree for the option', () => {
  const select = schema.properties.behavior.properties.select;
  assert.deepEqual(select.required, ['prop', 'event', 'item']);
  assert.deepEqual(Object.keys(select.properties).sort(), ['clearable', 'default', 'event', 'indicator', 'item', 'itemProp', 'prop']);
  assert.equal(select.additionalProperties, false);
  assert.deepEqual(schema.properties.structure.properties.item, { $ref: '#/$defs/structureNode' });
});

test('select can be clearable: pressing the picked option clears the value', () => {
  const select = schema.properties.behavior.properties.select;
  assert.deepEqual(select.properties.clearable, { type: 'boolean' });
  assert.deepEqual(select.required, ['prop', 'event', 'item']);
});

test('behavior keys stay the closed vocabulary in the spec schema, and select is emitted', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('select'));
  assert.deepEqual(behaviorWarnings({ select: {} }), []);
});

test('a select spec with an option tree passes the completeness checks', () => {
  checkNativeSpec(probe(), options);
});

test('the option parts are known parts, so bindings on them pass', () => {
  const spec = probe((value) => {
    value.tokens.base.row = { gap: 'spacing-sm' };
    return value;
  });
  checkNativeSpec(spec, options);
});

test('select needs an option tree and names props and a part that exist', () => {
  const rule = (spec) => {
    try {
      checkNativeSpec(spec, options);
    } catch (error) {
      return error.details?.rule;
    }
    return null;
  };
  assert.equal(rule(probe((value) => { delete value.structure.item; return value; })), 'select');
  assert.equal(rule(probe((value) => { value.behavior.select.prop = 'picked'; return value; })), 'select');
  assert.equal(rule(probe((value) => { value.behavior.select.event = 'onPick'; return value; })), 'select');
  assert.equal(rule(probe((value) => { value.behavior.select.default = 'initial'; return value; })), 'select');
  assert.equal(rule(probe((value) => { value.behavior.select.item = 'radio'; return value; })), 'select');
});
