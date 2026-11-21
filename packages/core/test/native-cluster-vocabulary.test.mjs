import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys, behaviorWarnings } from '../src/native/mapping/behaviors.mjs';
import { clusterOf } from '../src/native/mapping/cluster.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (change = (spec) => spec) => change({
  name: 'probe',
  props: {
    count: { type: 'number', required: true, description: 'Member count.' },
    alt: { type: 'string', required: true, description: 'Group name.' },
    size: { type: 'enum', values: ['sm', 'md', 'lg'], default: 'md', description: 'Size.' },
  },
  slots: {
    tile: { description: 'Member tile at index.', required: true },
  },
  states: ['default'],
  a11y: { role: 'img' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'overlay',
      align: 'center',
      children: [
        {
          part: 'tile',
          kind: 'box',
          axis: 'overlay',
          align: 'center',
          children: [{ kind: 'slot', slot: 'tile' }],
        },
        {
          part: 'more',
          kind: 'box',
          axis: 'overlay',
          align: 'center',
          children: [{ kind: 'text' }],
        },
      ],
    },
  },
  behavior: {
    cluster: {
      count: 'count',
      item: 'tile',
      more: 'more',
      label: 'alt',
    },
  },
  tokens: {
    base: {
      root: { 'font-family': 'font-family-sans', 'font-weight': 'font-weight-medium' },
      tile: { 'border-radius': 'radius-full', 'font-size': 'font-size-xs' },
      more: {
        'background-color': 'color-background-gray',
        'border-radius': 'radius-full',
        color: 'color-text-gray',
        'font-family': 'font-family-sans',
        'font-weight': 'font-weight-medium',
        'font-size': 'font-size-xs',
      },
    },
    variants: {
      size: {
        sm: { root: { width: { expr: 'spacing-xl' }, height: { expr: 'spacing-xl' } } },
        md: { root: { width: { expr: 'spacing-2xl' }, height: { expr: 'spacing-2xl' } } },
        lg: { root: { width: { expr: 'spacing-2xl + spacing-sm' }, height: { expr: 'spacing-2xl + spacing-sm' } } },
      },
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

test('the spec schema has a cluster behavior with four required names', () => {
  const cluster = schema.properties.behavior.properties.cluster;
  assert.deepEqual([...cluster.required].sort(), ['count', 'item', 'label', 'more']);
  assert.deepEqual(Object.keys(cluster.properties).sort(), ['count', 'item', 'label', 'more']);
  assert.equal(cluster.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema, and cluster is emitted', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('cluster'));
  assert.deepEqual(behaviorWarnings({ cluster: {} }), []);
});

test('clusterOf reads the repeated tile part, its one slot, and the overflow part from the structure', () => {
  assert.deepEqual(clusterOf(probe()), {
    count: 'count',
    item: 'tile',
    more: 'more',
    label: 'alt',
    slot: 'tile',
    hasText: true,
  });
  assert.equal(clusterOf({ behavior: {} }), null);
});

test('the cluster check passes on a valid spec and names each broken reference', () => {
  assert.equal(rule(probe()), null);
  assert.equal(rule(probe((spec) => { spec.behavior.cluster.count = 'size'; return spec; })), 'cluster');
  assert.equal(rule(probe((spec) => { spec.behavior.cluster.label = 'count'; return spec; })), 'cluster');
  assert.equal(rule(probe((spec) => { spec.behavior.cluster.item = 'nowhere'; return spec; })), 'cluster');
  assert.equal(rule(probe((spec) => { spec.behavior.cluster.more = 'nowhere'; return spec; })), 'cluster');
  assert.equal(rule(probe((spec) => { spec.structure.root.children[0].children = []; return spec; })), 'cluster');
  assert.equal(rule(probe((spec) => { spec.structure.root.children[1].children = []; return spec; })), 'cluster');
});

test('cluster emits Swift and Kotlin that pass the output rules', () => {
  const spec = probe();
  const ir = resolveSpec(spec, options);
  const swift = emitSwift(ir, { version: '0.0.0-test' }).content;
  const kotlin = emitKotlin(ir, { version: '0.0.0-test' });
  assert.deepEqual(kotlin.warnings, []);
  assert.match(swift, /WerewolfCluster\(/);
  assert.match(kotlin.content, /WerewolfCluster\(/);
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
