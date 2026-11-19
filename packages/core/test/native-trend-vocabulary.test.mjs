import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = ({ speak = ['name', 'amount'] } = {}) => ({
  name: 'probe',
  props: {
    name: { type: 'string', description: 'Name.' },
    amount: { type: 'string', description: 'Amount.' },
  },
  states: ['default'],
  a11y: { role: 'generic' },
  structure: {
    root: {
      kind: 'box',
      axis: 'vertical',
      children: [
        {
          part: 'row',
          kind: 'box',
          axis: 'horizontal',
          speak,
          children: [
            { part: 'name', kind: 'text', slot: 'name' },
            { part: 'amount', kind: 'text', slot: 'amount', tabular: true },
          ],
        },
      ],
    },
  },
  tokens: {
    base: {
      row: { gap: 'spacing-sm' },
      name: { 'font-size': 'font-size-sm', color: 'color-text-secondary' },
      amount: { 'font-size': 'font-size-sm', color: 'color-text-primary' },
    },
  },
  native: { status: { ios: 'draft', android: 'draft' } },
});

test('the spec schema takes tabular on a text only and speak on a box only', () => {
  const node = schema.$defs.structureNode;
  assert.equal(node.properties.tabular.type, 'boolean');
  assert.equal(node.properties.speak.type, 'array');
  assert.equal(node.properties.speak.minItems, 1);
  const rule = (key) => node.allOf.find((entry) => entry.if?.required?.[0] === key);
  assert.equal(rule('tabular').then.properties.kind.const, 'text');
  assert.equal(rule('speak').then.properties.kind.const, 'box');
});

test('a speak list must name string props', () => {
  checkNativeSpec(probe(), options);
  assert.throws(() => checkNativeSpec(probe({ speak: ['name', 'missing'] }), options), (error) => error.code === 'WW_NATIVE_SPEC' && /missing, which is not a string prop/.test(error.message));
});

test('swift: a tabular text uses monospaced digits and a speak box reads one joined label', () => {
  const swift = emitSwift(resolveSpec(probe(), options), { version: VERSION }).content;
  assert.match(swift, /Text\(amount\)[\s\S]*?\.monospacedDigit\(\)/);
  assert.doesNotMatch(swift, /Text\(name\)[^]*?\.monospacedDigit\(\)[^]*?Text\(amount\)/);
  assert.match(swift, /\.accessibilityElement\(children: \.ignore\)\n\s+\.accessibilityLabel\(\[name, amount\]\.joined\(separator: " "\)\)/);
});

test('compose: a tabular text sets the tnum font feature and a speak box replaces its semantics', () => {
  const kotlin = emitKotlin(resolveSpec(probe(), options), { version: VERSION });
  assert.deepEqual(kotlin.warnings, []);
  const amount = kotlin.content.slice(kotlin.content.indexOf('text = amount'));
  assert.match(amount, /fontFeatureSettings = "tnum"/);
  assert.doesNotMatch(kotlin.content.slice(kotlin.content.indexOf('text = name'), kotlin.content.indexOf('text = amount')), /tnum/);
  assert.match(kotlin.content, /clearAndSetSemantics \{ contentDescription = listOf\(name, amount\)\.joinToString\(" "\) \}/);
  assert.match(kotlin.content, /import androidx\.compose\.ui\.semantics\.clearAndSetSemantics/);
  assert.match(kotlin.content, /import androidx\.compose\.ui\.semantics\.contentDescription/);
});
