import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nativeNames } from '../../../scripts/native-components.mjs';
import { createCore } from '../src/index.mjs';
import { createNativeGenerator } from '../src/native/index.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';

const manifestUrl = new URL('../data/manifest.json', import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
const context = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const PILOTS = nativeNames({ status: 'pilot' });
const DRAFTS = nativeNames({ status: 'draft' });

const spec = (name) => structuredClone(manifest.items.find((item) => item.name === name).spec);
const fails = (candidate, pattern) =>
  assert.throws(() => checkNativeSpec(candidate, context), (error) => {
    assert.equal(error.code, 'WW_NATIVE_SPEC');
    assert.match(error.message, new RegExp(`^${candidate.name}: `));
    assert.match(error.message, pattern);
    return true;
  });
const passes = (candidate) => assert.doesNotThrow(() => checkNativeSpec(candidate, context));

for (const name of PILOTS) {
  test(`the ${name} pilot spec passes every completeness check`, () => {
    passes(spec(name));
  });
}

for (const name of DRAFTS) {
  test(`the ${name} draft spec passes every completeness check`, () => {
    passes(spec(name));
  });
}

test('the card draft spec passes every completeness check', () => {
  passes(spec('card'));
});

test('a spec without a native block is skipped, whatever it holds', () => {
  const candidate = spec('badge');
  delete candidate.native;
  candidate.tokens.base.ghost = { color: 'color-made-up' };
  candidate.states.push('tilt');
  passes(candidate);
});

test('every enum value used in tokens must exist in props', () => {
  const candidate = spec('badge');
  candidate.tokens.variants.variant.bogus = { root: { color: 'color-text-primary' } };
  fails(candidate, /tokens\.variants\.variant\.bogus.*props\.variant/);

  const noProp = spec('badge');
  noProp.tokens.variants.shape = { round: { root: { 'border-radius': 'radius-full' } } };
  fails(noProp, /tokens\.variants\.shape.*unknown prop shape/);

  const notEnum = spec('badge');
  notEnum.props.label = { type: 'string', description: 'x' };
  notEnum.tokens.variants.label = { yes: { root: { color: 'color-text-primary' } } };
  fails(notEnum, /tokens\.variants\.label.*not an enum/);

  const boolean = spec('badge');
  boolean.tokens.variants.dot = { true: { dot: { 'background-color': 'color-gray' } } };
  passes(boolean);
  boolean.tokens.variants.dot = { maybe: { dot: { 'background-color': 'color-gray' } } };
  fails(boolean, /tokens\.variants\.dot\.maybe.*props\.dot/);

  const compound = spec('badge');
  compound.tokens.compoundVariants = [{ when: { variant: 'default', size: 'huge' }, bindings: { root: { color: 'color-text-primary' } } }];
  fails(compound, /compoundVariants.*props\.size/);

  const variantState = spec('button');
  variantState.tokens.variantStates.variant.bogus = { hover: { root: { overlay: 'color-overlay-hover' } } };
  fails(variantState, /tokens\.variantStates\.variant\.bogus.*props\.variant/);
});

test('every part bound in tokens must appear in structure, except the hit area rule', () => {
  const candidate = spec('badge');
  candidate.tokens.base.ghost = { color: 'color-text-primary' };
  fails(candidate, /part ghost.*structure/);

  const hitArea = spec('switch');
  assert.ok(hitArea.tokens.base.hitArea);
  passes(hitArea);

  const missingStructure = spec('badge');
  delete missingStructure.structure;
  fails(missingStructure, /structure/);

  const variantPart = spec('badge');
  variantPart.tokens.variants.size.sm.badgeRing = { color: 'color-text-primary' };
  fails(variantPart, /part badgeRing.*structure/);
});

test('every rendered state must have a native source in the state table', () => {
  const candidate = spec('badge');
  candidate.states.push('tilt');
  fails(candidate, /state tilt.*native source/);

  const compound = spec('switch');
  assert.ok(compound.states.includes('checked+hover'));
  passes(compound);

  const bound = spec('badge');
  bound.tokens.states = { tilt: { root: { color: 'color-text-primary' } } };
  fails(bound, /state tilt.*native source/);
});

test('every token in an expr must exist, for each value of the props it names', () => {
  const unknown = spec('badge');
  unknown.tokens.base.dot.height = { expr: 'spacing-2xs * 3 + made-up-token' };
  fails(unknown, /made-up-token/);

  const unknownProp = spec('switch');
  unknownProp.tokens.base.root.height = { expr: 'size-element-${color} / 2' };
  fails(unknownProp, /unknown prop color/);

  const unknownValue = spec('switch');
  unknownValue.tokens.base.root.height = { expr: 'nope-${size} / 2' };
  fails(unknownValue, /nope-sm/);

  const notEnum = spec('switch');
  notEnum.tokens.base.root.height = { expr: 'size-element-${disabled} / 2' };
  fails(notEnum, /\$\{disabled\}.*not an enum/);

  const syntax = spec('switch');
  syntax.tokens.base.root.height = { expr: 'size-element-md / (2' };
  fails(syntax, /invalid expression/);
});

test('a binding key that native skips needs an entry in native.deferred.bindings', () => {
  const candidate = spec('badge');
  candidate.tokens.base.root['z-index'] = 'z-index-sticky';
  fails(candidate, /z-index.*native\.deferred\.bindings/);

  const listed = spec('badge');
  listed.tokens.base.root['z-index'] = 'z-index-sticky';
  listed.native.deferred = { bindings: ['z-index'] };
  passes(listed);

  const unknownKey = spec('badge');
  unknownKey.tokens.base.root.glow = 'color-text-primary';
  fails(unknownKey, /unknown binding property glow/);

  const deferredVariant = spec('button');
  assert.ok(deferredVariant.native.deferred.variant.includes('glossy'));
  deferredVariant.tokens.variants.variant.glossy.root['z-index'] = 'z-index-sticky';
  passes(deferredVariant);
});

test('every prop is generated or listed in native.deferred', () => {
  const candidate = spec('badge');
  candidate.props.href = { type: 'string', description: 'Link target.', platforms: ['web'] };
  fails(candidate, /prop href.*native\.deferred\.props/);

  const listed = spec('badge');
  listed.props.href = { type: 'string', description: 'Link target.', platforms: ['web'] };
  listed.native.deferred = { props: ['href'] };
  passes(listed);

  const staleProp = spec('button');
  staleProp.native.deferred.props.push('nope');
  fails(staleProp, /deferred prop nope/);

  const staleValue = spec('button');
  staleValue.native.deferred.variant.push('sparkly');
  fails(staleValue, /deferred value sparkly.*props\.variant/);

  const notEnum = spec('button');
  notEnum.native.deferred.loading = ['true'];
  fails(notEnum, /deferred loading.*not an enum/);

  const unknownKey = spec('button');
  unknownKey.native.deferred.bindings = ['made-up'];
  fails(unknownKey, /unknown binding property made-up/);
});

test('the first failure names the component, the rule and the place, with details', () => {
  const candidate = spec('badge');
  candidate.states.push('tilt');
  try {
    checkNativeSpec(candidate, context);
    assert.fail('expected a failure');
  } catch (error) {
    assert.equal(error.code, 'WW_NATIVE_SPEC');
    assert.equal(error.details.component, 'badge');
    assert.equal(error.details.rule, 'state-source');
  }
});

test('native.resolve runs the checks before building the IR', () => {
  const broken = spec('badge');
  broken.states.push('tilt');
  const generator = createNativeGenerator({ items: [{ name: 'badge', spec: broken }], bindingProperties: manifest.bindingProperties, tokens: manifest.tokens });
  assert.throws(() => generator.resolve({ name: 'badge' }), { code: 'WW_NATIVE_SPEC' });

  const good = createNativeGenerator({ items: [{ name: 'badge', spec: spec('badge') }], bindingProperties: manifest.bindingProperties, tokens: manifest.tokens });
  assert.equal(good.resolve({ name: 'badge' }).name, 'badge');
});

test('native.resolve resolves every pilot through the packaged core', async () => {
  const core = await createCore({ dataUrl: manifestUrl });
  for (const name of PILOTS) {
    const ir = core.native.resolve({ name });
    assert.equal(ir.name, name);
    assert.ok(ir.combinations.length > 0, name);
  }
});

test('native.list returns every pilot and draft for ios and for android', async () => {
  const core = await createCore({ dataUrl: manifestUrl });
  for (const platform of ['ios', 'android']) {
    const listed = core.native.list({ platform });
    assert.deepEqual(listed.map((entry) => entry.name).sort(), nativeNames(), platform);
    for (const entry of listed) assert.equal(entry.status, DRAFTS.includes(entry.name) ? 'draft' : 'pilot');
  }
});
