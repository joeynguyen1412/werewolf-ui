import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys, behaviorWarnings, discloseOf } from '../src/native/mapping/behaviors.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (change = (spec) => spec) => change({
  name: 'probe',
  props: {
    value: { type: 'string', description: 'Open item value.' },
    defaultValue: { type: 'string', description: 'Initial open item value.' },
    onValueChange: { type: 'function', tsType: '(value: string) => void', description: 'Called when open item changes.' },
    collapsible: { type: 'boolean', default: true, description: 'Allows closing the open item.' },
    disabled: { type: 'boolean', default: false, description: 'Disables the item.' },
    title: { type: 'node', description: 'Trigger label.' },
  },
  slots: {
    items: { description: 'The sections.', required: true },
    title: { description: 'Trigger label.', required: true },
    content: { description: 'Disclosed content.', required: true },
  },
  states: ['default', 'disabled'],
  a11y: { role: 'region' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'vertical',
      align: 'stretch',
      children: [{ kind: 'slot', slot: 'items' }],
    },
    item: {
      part: 'item',
      kind: 'box',
      axis: 'vertical',
      align: 'stretch',
      children: [
        {
          part: 'trigger',
          kind: 'box',
          axis: 'horizontal',
          align: 'center',
          justify: 'between',
          children: [
            { part: 'title', kind: 'text', slot: 'title' },
            { part: 'icon', kind: 'icon', glyph: 'chevron-down' },
          ],
        },
        {
          part: 'content',
          kind: 'box',
          axis: 'vertical',
          align: 'stretch',
          children: [{ kind: 'slot', slot: 'content' }],
        },
      ],
    },
  },
  behavior: {
    disclose: {
      prop: 'value',
      default: 'defaultValue',
      event: 'onValueChange',
      collapsible: 'collapsible',
      trigger: 'trigger',
      content: 'content',
      indicator: 'icon',
    },
  },
  tokens: {
    base: {
      item: { 'border-color': 'color-border', 'border-bottom-width': 'border-width' },
      trigger: { color: 'color-text-primary' },
      icon: { color: 'color-icon-secondary' },
      content: { color: 'color-text-secondary' },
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

test('the spec schema has a disclose behavior', () => {
  const disclose = schema.properties.behavior.properties.disclose;
  assert.deepEqual(disclose.required, ['prop', 'event', 'trigger', 'content']);
  assert.deepEqual(Object.keys(disclose.properties).sort(), ['collapsible', 'content', 'default', 'event', 'indicator', 'prop', 'trigger']);
  assert.equal(disclose.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema, and disclose is registered', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('disclose'));
  assert.deepEqual(behaviorWarnings({ disclose: {} }), []);
  assert.deepEqual(discloseOf(probe()), {
    prop: 'value',
    fallback: 'defaultValue',
    event: 'onValueChange',
    collapsible: 'collapsible',
    trigger: 'trigger',
    content: 'content',
    indicator: 'icon',
  });
});

test('a valid disclose spec passes completeness checks', () => {
  assert.equal(rule(probe()), null);
});

test('disclose validates structure.item, props, and item parts', () => {
  assert.equal(rule(probe((spec) => { delete spec.structure.item; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.behavior.disclose.prop = 'missing'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.behavior.disclose.event = 'missing'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.props.onValueChange.type = 'string'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.behavior.disclose.default = 'missing'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.behavior.disclose.collapsible = 'missing'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.props.collapsible.type = 'string'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.behavior.disclose.trigger = 'missing'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.behavior.disclose.content = 'missing'; return spec; })), 'disclose');
  assert.equal(rule(probe((spec) => { spec.behavior.disclose.indicator = 'missing'; return spec; })), 'disclose');
});
