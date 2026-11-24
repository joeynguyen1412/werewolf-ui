import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys, behaviorWarnings, pageOf } from '../src/native/mapping/behaviors.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (change = () => {}) => {
  const spec = {
  name: 'probe',
  props: {
    label: { type: 'string', required: true, description: 'Region label.' },
    count: { type: 'number', required: true, description: 'Slide count.' },
    index: { type: 'number', description: 'Active slide index.' },
    defaultIndex: { type: 'number', default: 0, description: 'Initial slide index.' },
    onIndexChange: { type: 'function', tsType: '(index: number) => void', description: 'Index callback.' },
    loop: { type: 'boolean', default: false, description: 'Wrap between ends.' },
  },
  states: ['default', 'current'],
  a11y: { role: 'region' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'overlay',
      children: [
        {
          part: 'viewport',
          kind: 'box',
          axis: 'overlay',
          children: [{ kind: 'slot', slot: 'slide' }],
        },
        {
          part: 'pill',
          kind: 'box',
          axis: 'horizontal',
          glass: 'thin',
          children: [
            {
              part: 'dot',
              kind: 'box',
              axis: 'overlay',
              children: [{ part: 'icon', kind: 'shape', shape: 'circle' }],
            },
          ],
        },
      ],
    },
  },
  behavior: {
    page: {
      prop: 'index',
      default: 'defaultIndex',
      event: 'onIndexChange',
      count: 'count',
      loop: 'loop',
      label: 'label',
      viewport: 'viewport',
      pill: 'pill',
      dot: 'dot',
      icon: 'icon',
    },
  },
  tokens: {
    base: {
      viewport: { 'border-radius': 'radius-container' },
      pill: {
        'background-color': 'color-background-material-thin',
        'border-radius': 'radius-full',
        'padding-inline': 'spacing-sm',
        'padding-block': 'spacing-xs',
      },
      dot: { 'border-radius': 'radius-full' },
      icon: { color: 'color-text-tertiary' },
    },
    states: {
      current: {
        icon: { color: 'color-icon-primary' },
      },
    },
  },
  native: { status: { ios: 'draft', android: 'draft' } },
  };
  change(spec);
  return spec;
};

const rule = (spec) => {
  try {
    checkNativeSpec(spec, options);
  } catch (error) {
    return error.details?.rule;
  }
  return null;
};

test('the spec schema has a page behavior with nine required names and an optional default', () => {
  const page = schema.properties.behavior.properties.page;
  assert.deepEqual([...page.required].sort(), ['count', 'dot', 'event', 'icon', 'label', 'loop', 'pill', 'prop', 'viewport']);
  assert.deepEqual(Object.keys(page.properties).sort(), ['count', 'default', 'dot', 'event', 'icon', 'label', 'loop', 'pill', 'prop', 'viewport']);
  assert.equal(page.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema, and page is emitted', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('page'));
  assert.deepEqual(behaviorWarnings({ page: {} }), []);
});

test('pageOf reads the page behavior and viewport slide slot from the structure', () => {
  assert.deepEqual(pageOf(probe()), {
    prop: 'index',
    fallback: 'defaultIndex',
    event: 'onIndexChange',
    count: 'count',
    loop: 'loop',
    label: 'label',
    viewport: 'viewport',
    pill: 'pill',
    dot: 'dot',
    icon: 'icon',
    slot: 'slide',
  });
  assert.equal(pageOf({ behavior: {} }), null);
});

test('the page check passes on a valid spec and rejects broken prop or part references', () => {
  assert.equal(rule(probe()), null);
  assert.equal(rule(probe((spec) => { delete spec.behavior.page.default; })), null);
  assert.equal(rule(probe((spec) => { spec.behavior.page.prop = 'label'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.default = 'label'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.count = 'loop'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.event = 'index'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.loop = 'count'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.label = 'count'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.viewport = 'missing'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.pill = 'missing'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.dot = 'missing'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.behavior.page.icon = 'missing'; })), 'page');
  assert.equal(rule(probe((spec) => { spec.structure.root.children[0].children = []; })), 'page');
});
