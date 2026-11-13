import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (underline) => ({
  name: 'probe',
  props: { children: { type: 'node', description: 'The text.' } },
  states: ['default'],
  a11y: { role: 'generic' },
  structure: { root: { kind: 'box', axis: 'horizontal', align: 'center', children: [{ part: 'label', kind: 'text', slot: 'children', ...(underline ? { underline: true } : {}) }] } },
  tokens: { base: { label: { 'font-family': 'font-family-sans', 'font-size': 'font-size-sm', color: 'color-text-accent' } } },
  native: { status: { ios: 'draft', android: 'draft' } },
});

test('the spec schema accepts underline on a structure node', () => {
  assert.deepEqual(schema.$defs.structureNode.properties.underline, { type: 'boolean' });
});

test('an underlined text node underlines its content on both platforms', () => {
  const ir = resolveSpec(probe(true), options);
  const swift = emitSwift(ir, { version: VERSION });
  assert.match(swift.content, /\.underline\(\)/);
  const kotlin = emitKotlin(ir, { version: VERSION });
  assert.deepEqual(kotlin.warnings, []);
  assert.match(kotlin.content, /textDecoration = TextDecoration\.Underline/);
  assert.match(kotlin.content, /import androidx\.compose\.ui\.text\.style\.TextDecoration/);
});

test('a text node without underline is unchanged', () => {
  const ir = resolveSpec(probe(false), options);
  assert.doesNotMatch(emitSwift(ir, { version: VERSION }).content, /underline/);
  assert.doesNotMatch(emitKotlin(ir, { version: VERSION }).content, /TextDecoration/);
});
