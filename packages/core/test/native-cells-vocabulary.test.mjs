import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys } from '../src/native/mapping/behaviors.mjs';
import { cellsOf } from '../src/native/mapping/cells.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (change = (spec) => spec) => change({
  name: 'probe',
  props: {
    value: { type: 'string', description: 'Code value.' },
    onValueChange: { type: 'function', params: [{ name: 'value', type: 'string' }], description: 'Called on change.' },
    onComplete: { type: 'function', params: [{ name: 'value', type: 'string' }], description: 'Called on complete.' },
    length: { type: 'number', default: 6, description: 'Cell count.' },
    variant: { type: 'enum', values: ['joined', 'split'], default: 'joined', description: 'Grouping.' },
    pattern: { type: 'enum', values: ['numeric', 'alphanumeric'], default: 'numeric', description: 'Allowed characters.' },
  },
  states: ['default', 'focus-visible', 'disabled', 'invalid'],
  a11y: { role: 'textbox' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'overlay',
      align: 'center',
      children: [
        {
          kind: 'box',
          axis: 'horizontal',
          align: 'center',
          children: [
            {
              part: 'group',
              kind: 'box',
              axis: 'horizontal',
              align: 'center',
              children: [
                {
                  part: 'slot',
                  kind: 'box',
                  axis: 'overlay',
                  align: 'center',
                  children: [
                    { kind: 'text' },
                    { part: 'caret', kind: 'shape', shape: 'rect' },
                  ],
                },
              ],
            },
            { part: 'separator', kind: 'divider' },
          ],
        },
        { part: 'input', kind: 'field' },
      ],
    },
  },
  behavior: {
    cells: {
      prop: 'value',
      event: 'onValueChange',
      complete: 'onComplete',
      length: 'length',
      variant: 'variant',
      pattern: 'pattern',
      group: 'group',
      cell: 'slot',
      caret: 'caret',
      separator: 'separator',
    },
  },
  tokens: {
    base: {
      group: { 'border-radius': 'radius-element', 'box-shadow': 'shadow-low' },
      separator: { 'border-color': 'color-border-strong', 'border-top-width': 'border-width' },
      slot: {
        'background-color': 'color-background-raised',
        'border-color': 'color-border-strong',
        'border-width': 'border-width',
        'border-radius': 'radius-element',
        color: 'color-text-primary',
        'font-family': 'font-family-sans',
        'font-size': 'font-size-input',
      },
      caret: { 'background-color': 'color-accent', 'border-radius': 'radius-inner' },
      input: { 'font-family': 'font-family-sans', 'font-size': 'font-size-input' },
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

test('the spec schema has a cells behavior with required and optional keys', () => {
  const cells = schema.properties.behavior.properties.cells;
  assert.deepEqual([...cells.required].sort(), ['caret', 'cell', 'event', 'group', 'length', 'prop']);
  assert.deepEqual(
    Object.keys(cells.properties).sort(),
    ['caret', 'cell', 'complete', 'event', 'group', 'length', 'pattern', 'prop', 'separator', 'variant'],
  );
  assert.equal(cells.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema and include cells', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('cells'));
});

test('cellsOf reads the group, cell, caret, separator and field parts from the structure', () => {
  assert.deepEqual(cellsOf(probe()), {
    prop: 'value',
    event: 'onValueChange',
    complete: 'onComplete',
    length: 'length',
    variant: 'variant',
    pattern: 'pattern',
    group: 'group',
    cell: 'slot',
    caret: 'caret',
    separator: 'separator',
    field: 'input',
    hasField: true,
    hasText: true,
    hasCaret: true,
  });
  assert.equal(cellsOf({ behavior: {} }), null);
});

test('the cells check passes on a valid spec and names each broken reference', () => {
  assert.equal(rule(probe()), null);
  assert.equal(rule(probe((spec) => { spec.behavior.cells.prop = 'length'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.event = 'value'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.complete = 'value'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.length = 'value'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.variant = 'value'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.pattern = 'value'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.group = 'nowhere'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.cell = 'nowhere'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.caret = 'nowhere'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.behavior.cells.separator = 'nowhere'; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.structure.root.children.pop(); return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.structure.root.children[0].children[0].children[0].children = [{ part: 'caret', kind: 'shape', shape: 'rect' }]; return spec; })), 'cells');
  assert.equal(rule(probe((spec) => { spec.structure.root.children[0].children[0].children[0].children = [{ kind: 'text' }]; return spec; })), 'cells');
});
