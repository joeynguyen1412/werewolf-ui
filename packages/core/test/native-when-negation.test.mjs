import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const base = JSON.parse(readFileSync(new URL('../../../components/metadata.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
const withWhen = (when) => {
  const spec = structuredClone(base);
  spec.structure = { root: { kind: 'box', axis: 'horizontal', children: [{ part: 'icon', kind: 'slot', slot: 'leadingIcon', when: 'leadingIcon' }, { kind: 'box', axis: 'horizontal', when, children: [{ kind: 'text', slot: 'label' }] }] } };
  return spec;
};

test('the schema accepts a negated when and rejects a negated comparison or a bare bang', () => {
  assert.equal(validate(withWhen('!leadingIcon')), true, JSON.stringify(validate.errors));
  assert.equal(validate(withWhen('!leadingIcon=x')), false);
  assert.equal(validate(withWhen('!')), false);
  assert.equal(validate(withWhen('!!leadingIcon')), false);
});

test('a negated node prop is an absent check on both platforms', () => {
  const ir = resolveSpec(withWhen('!leadingIcon'), options);
  const swift = emitSwift(ir, { version: '0.0.0-test' }).content;
  const kotlin = emitKotlin(ir, { version: '0.0.0-test' }).content;
  assert.match(swift, /if leadingIcon == nil \{/);
  assert.match(kotlin, /if \(leadingIcon == null\) \{/);
});

test('a negated boolean is a not', () => {
  const spec = withWhen('!clickable');
  spec.props.clickable = { type: 'boolean', default: false };
  const ir = resolveSpec(spec, options);
  assert.match(emitSwift(ir, { version: '0.0.0-test' }).content, /if !clickable \{/);
  assert.match(emitKotlin(ir, { version: '0.0.0-test' }).content, /if \(!clickable\) \{/);
});
