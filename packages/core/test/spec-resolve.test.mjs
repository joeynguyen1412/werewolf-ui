import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveBindings } from '../src/spec/resolve.mjs';
import { resolveBindings as exportedResolveBindings } from '../src/index.mjs';

const spec = JSON.parse(readFileSync(new URL('../../../components/button.spec.json', import.meta.url), 'utf8'));
const fixture = JSON.parse(readFileSync(new URL('./fixtures/button-bindings.json', import.meta.url), 'utf8'));
const compound = JSON.parse(readFileSync(new URL('./fixtures/spec-resolve-compound.json', import.meta.url), 'utf8'));

test('button bindings for every variant and size match the docs flattening, without class names', () => {
  assert.equal(exportedResolveBindings, resolveBindings);
  const variants = spec.props.variant.values;
  const sizes = spec.props.size.values;
  assert.deepEqual(Object.keys(fixture), variants);
  for (const variant of variants) {
    assert.deepEqual(Object.keys(fixture[variant]), sizes, variant);
    for (const size of sizes) {
      const actual = resolveBindings(spec, { variant, size });
      assert.deepEqual(actual, withoutClassName(fixture[variant][size]), `${variant} ${size}`);
    }
  }
  assert.deepEqual(resolveBindings(spec, {}), withoutClassName(fixture.solid.md));
  assert.deepEqual(resolveBindings(spec, { variant: 'ghost' }), withoutClassName(fixture.ghost.md));
  assert.deepEqual(resolveBindings(spec, { size: 'xl' }), withoutClassName(fixture.solid.xl));
});

test('compound variants and defaults match the docs flattening, without class names', () => {
  for (const { selection, bindings } of compound.cases) {
    assert.deepEqual(resolveBindings(compound.spec, selection), withoutClassName(bindings), JSON.stringify(selection));
  }
});

function withoutClassName(bindings) {
  return bindings.map(binding => {
    assert.equal(typeof binding.className, 'string');
    assert.notEqual(binding.className, '');
    return Object.fromEntries(Object.entries(binding).filter(([key]) => key !== 'className'));
  });
}
