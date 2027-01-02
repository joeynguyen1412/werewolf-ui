import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nativeNames } from '../../../scripts/native-components.mjs';
import { createCore } from '../src/index.mjs';
import { createNativeGenerator } from '../src/native/index.mjs';

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const badge = readJson('./fixtures/native/badge.json');
const switchSpec = readJson('./fixtures/native/switch.json');
const label = readJson('./fixtures/native/label.json');
const tokenSpec = readJson('./fixtures/native/token.json');
const bindingProperties = readJson('../../../components/binding-properties.json');

const tokens = {
  defaults: {
    dark: {
      'size-element-sm': '28px',
      'size-element-md': '32px',
      'size-element-lg': '36px',
      'size-element-xl': '44px',
      'size-inline-sm': '20px',
      'size-inline-md': '24px',
      'border-width': '1px',
      'color-background-surface': '#111113',
      'color-accent': '#f5f5f5',
      'color-border': '#27272a',
      'color-danger': '#cc3344',
      'color-danger-solid': '#991122',
      'color-text-primary': '#111111',
      'color-text-on-accent': '#ffffff',
      'z-index-sticky': '40',
    },
    light: {
      'size-element-md': '32px',
      'color-background-surface': '#fafafd',
      'color-accent': '#111111',
    },
    touch: {
      'size-element-md': '36px',
      'size-element-lg': '44px',
      'size-element-xl': '48px',
    },
  },
};

const native = createNativeGenerator({
  items: [
    { name: 'badge', spec: badge },
    { name: 'switch', spec: switchSpec },
    { name: 'label', spec: label },
    { name: 'token', spec: tokenSpec },
  ],
  bindingProperties,
  tokens,
});

test('list returns only specs with a native status for that platform', () => {
  assert.deepEqual(native.list({ platform: 'ios' }), [
    { name: 'badge', status: 'pilot' },
    { name: 'switch', status: 'pilot' },
    { name: 'token', status: 'pilot' },
  ]);
  assert.deepEqual(native.list({ platform: 'android' }), [
    { name: 'badge', status: 'pilot' },
    { name: 'token', status: 'pilot' },
  ]);
});

test('an unknown component throws WW_COMPONENT', () => {
  assert.throws(() => native.resolve({ name: 'missing' }), { code: 'WW_COMPONENT', exitCode: 2 });
});

test('the IR uses touch sizes, evaluates expressions, and drops deferred and skipped bindings', () => {
  const badgeIr = native.resolve({ name: 'badge' });
  assert.deepEqual(badgeIr.parts, [
    { part: 'root', kind: 'box' },
    { part: 'label', kind: 'text' },
  ]);
  assert.equal(badgeIr.props.asChild, undefined);
  assert.equal(badgeIr.props.size.values.join(','), 'sm,md');
  assert.deepEqual(badgeIr.deferred, { variant: ['accent'], props: ['asChild'] });
  assert.deepEqual(badgeIr.skipped, [
    { part: 'root', property: 'z-index', role: 'stacking', token: 'z-index-sticky' },
  ]);
  assert.deepEqual(badgeIr.combinations.map(row => [row.variant, row.size, row.state]), [
    ['neutral', 'sm', 'default'],
    ['neutral', 'md', 'default'],
  ]);
  assert.deepEqual(heightBinding(badgeIr, 'sm'), { part: 'root', role: 'size', property: 'height', token: 'size-inline-sm', value: 20 });
  assert.deepEqual(heightBinding(badgeIr, 'md'), { part: 'root', role: 'size', property: 'height', token: 'size-inline-md', value: 24 });
  assert.equal(badgeIr.combinations.some(row => row.variant === 'accent'), false);
  assert.equal(badgeIr.combinations.some(row => row.bindings.some(binding => binding.property === 'z-index')), false);
  const accent = badgeIr.combinations[0].bindings.find(binding => binding.token === 'color-accent');
  assert.deepEqual(accent.value, { light: '#111111', dark: '#f5f5f5' });

  const switchIr = native.resolve({ name: 'switch' });
  assert.equal(switchIr.props.name, undefined);
  assert.deepEqual(switchIr.deferred, { variant: [], props: ['name'] });
  assert.deepEqual(switchIr.behavior, switchSpec.behavior);
  assert.deepEqual(switchIr.parts.map(part => part.part), ['root', 'track', 'thumb']);
  const heights = ['sm', 'md', 'lg', 'xl'].map(size => trackHeight(switchIr, size, 'default'));
  assert.deepEqual(heights, [16, 20, 24, 26]);
  assert.deepEqual(['sm', 'md', 'lg', 'xl'].map(size => trackHeight(switchIr, size, 'checked')), heights);
  for (const row of switchIr.combinations) {
    const width = row.bindings.find(binding => binding.property === 'width');
    assert.deepEqual(width, { part: 'root', role: 'size', property: 'width', token: 'size-element-md', value: 36 });
  }

  const tokenIr = native.resolve({ name: 'token' });
  const selections = [];
  for (const checked of ['false', 'true']) {
    for (const color of ['neutral', 'danger']) {
      for (const size of ['sm', 'md']) {
        for (const variant of ['soft', 'solid']) selections.push({ checked, color, size, variant, state: 'default' });
      }
    }
  }
  assert.deepEqual(tokenIr.combinations.map(({ bindings, ...rest }) => rest), selections);
  for (const row of tokenIr.combinations) {
    const compound = row.bindings.filter(binding => binding.token === 'color-danger-solid');
    const matches = row.color === 'danger' && row.variant === 'solid';
    assert.deepEqual(compound.map(binding => binding.property), matches ? ['background-color'] : []);
  }
  assert.equal(tokenIr.combinations[0].bindings.find(binding => binding.token === 'size-element-md').value, 36);
});

test('resolve is deterministic', () => {
  assert.deepEqual(native.resolve({ name: 'switch' }), native.resolve({ name: 'switch' }));
  assert.equal(JSON.stringify(native.resolve({ name: 'badge' })), JSON.stringify(native.resolve({ name: 'badge' })));
});

test('the packaged catalog lists native specs and rejects an unknown name', async () => {
  const core = await createCore({ dataUrl: new URL('../data/manifest.json', import.meta.url) });
  const listed = core.native.list({ platform: 'ios' });
  assert.ok(listed.every(item => typeof item.name === 'string' && typeof item.status === 'string'));
  assert.throws(() => core.native.resolve({ name: 'missing-component' }), { code: 'WW_COMPONENT' });
  const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
  const probe = createNativeGenerator({
    items: [{ name: 'probe', spec: {
      name: 'probe',
      props: { size: { type: 'enum', values: ['md'], default: 'md' } },
      states: ['default'],
      tokens: { base: { root: { width: 'size-element-md' } } },
      structure: { root: { kind: 'box' } },
      native: { status: { ios: 'pilot' }, deferred: { variant: [], props: [] } },
    } }],
    bindingProperties,
    tokens: manifest.tokens,
  });
  const width = probe.resolve({ name: 'probe' }).combinations[0].bindings[0];
  assert.equal(width.value, 36);
});

function heightBinding(ir, size) {
  return ir.combinations.find(row => row.size === size).bindings.find(binding => binding.property === 'height');
}

function trackHeight(ir, size, state) {
  return ir.combinations.find(row => row.size === size && row.state === state).bindings
    .find(binding => binding.part === 'track').value;
}

const TOKEN_TYPES = ['color', 'dimension', 'duration', 'number', 'fontWeight', 'fontFamily', 'shadow', 'cubicBezier'];
const PILOTS = nativeNames();
const packagedUrl = new URL('../data/manifest.json', import.meta.url);

test('the IR carries the structure tree, the ARIA role and native.a11y, copied from the spec', async () => {
  const core = await createCore({ dataUrl: packagedUrl });
  const manifest = JSON.parse(readFileSync(packagedUrl, 'utf8'));
  for (const name of PILOTS) {
    const spec = manifest.items.find(item => item.name === name).spec;
    const ir = core.native.resolve({ name });
    assert.deepEqual(ir.structure, spec.structure, `${name} structure`);
    assert.notEqual(ir.structure, spec.structure, `${name} structure is a copy`);
    assert.equal(ir.a11y.role, spec.a11y.role, `${name} role`);
    assert.deepEqual(ir.a11y.native, spec.native?.a11y, `${name} native.a11y`);
  }
  const button = core.native.resolve({ name: 'button' });
  assert.deepEqual(button.a11y, { role: 'button', native: { ios: { traits: ['isButton'], label: 'label', hint: null }, android: { role: 'Button' } } });
  assert.equal(core.native.resolve({ name: 'badge' }).a11y.role, 'generic');
  assert.equal(core.native.resolve({ name: 'badge' }).a11y.native, undefined);
});

test('the structure and accessibility fields are deterministic', async () => {
  const core = await createCore({ dataUrl: packagedUrl });
  for (const name of PILOTS) {
    const first = core.native.resolve({ name });
    assert.equal(JSON.stringify(core.native.resolve({ name })), JSON.stringify(first), name);
  }
});

test('a spec without a11y resolves to the generic role', () => {
  const ir = native.resolve({ name: 'badge' });
  assert.deepEqual(ir.a11y, { role: 'generic' });
  assert.deepEqual(ir.structure, badge.structure);
});

test('every token binding carries the type its alias token declares; expression bindings carry none', async () => {
  const core = await createCore({ dataUrl: packagedUrl });
  const seen = new Set();
  for (const name of PILOTS) {
    for (const combination of core.native.resolve({ name }).combinations) {
      for (const binding of combination.bindings) {
        if (binding.expr) {
          assert.equal(binding.type, undefined, `${name} ${binding.part}.${binding.property} is an expression`);
          continue;
        }
        assert.ok(TOKEN_TYPES.includes(binding.type), `${name} ${binding.part}.${binding.property} -> ${binding.token}: ${binding.type}`);
        seen.add(binding.type);
      }
    }
  }
  for (const type of ['color', 'dimension', 'duration', 'number', 'cubicBezier']) assert.ok(seen.has(type), type);
  const find = (name, part, property) => core.native.resolve({ name }).combinations.flatMap(row => row.bindings)
    .find(binding => binding.part === part && binding.property === property);
  assert.equal(find('badge', 'root', 'background-color')?.type ?? find('badge', 'root', 'color')?.type, 'color');
  assert.equal(find('badge', 'root', 'height').type, 'dimension');
  assert.equal(find('button', 'root', 'transition-duration').type, 'duration');
  assert.equal(find('button', 'root', 'transition-timing-function').type, 'cubicBezier');
  assert.equal(find('button', 'root', 'scale').type, 'number');
  assert.equal(find('button', 'root', 'font-weight').type, 'fontWeight');
  assert.equal(find('button', 'root', 'font-family').type, 'fontFamily');
  assert.equal(find('switch', 'root', 'height').expr, 'size-element-${size} / 2 + 2 * border-width');
});

test('the IR carries the slots of the spec, so the emitter knows which are required', async () => {
  const core = await createCore({ dataUrl: packagedUrl });
  const manifest = JSON.parse(readFileSync(packagedUrl, 'utf8'));
  for (const name of PILOTS) {
    const spec = manifest.items.find(item => item.name === name).spec;
    assert.deepEqual(core.native.resolve({ name }).slots, spec.slots, name);
  }
  assert.equal(core.native.resolve({ name: 'badge' }).slots.label.required, true);
  assert.equal(core.native.resolve({ name: 'badge' }).slots.icon.required, undefined);
  assert.equal(native.resolve({ name: 'badge' }).slots, undefined);
});

test('without alias data the bindings keep their old shape', () => {
  const width = native.resolve({ name: 'switch' }).combinations[0].bindings.find(binding => binding.property === 'width');
  assert.deepEqual(width, { part: 'root', role: 'size', property: 'width', token: 'size-element-md', value: 36 });
});

test('values named under native.deferred for any enum prop leave its values and combinations', () => {
  const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
  const probe = createNativeGenerator({
    items: [{ name: 'probe', spec: {
      name: 'probe',
      props: { shape: { type: 'enum', values: ['text', 'wide'], default: 'text' } },
      states: ['default'],
      tokens: { base: {}, variants: { shape: { text: { root: { height: 'size-element-md' } }, wide: { root: { height: 'size-element-lg' } } } } },
      structure: { root: { kind: 'box' } },
      native: { status: { ios: 'pilot' }, deferred: { shape: ['wide'] } },
    } }],
    bindingProperties,
    tokens: manifest.tokens,
  });
  const ir = probe.resolve({ name: 'probe' });
  assert.deepEqual(ir.props.shape.values, ['text']);
  assert.deepEqual(ir.combinations.map(row => row.shape), ['text']);
});

test('tokenTypes resolves color-border and color-accent from $root and rejects legacy DEFAULT', () => {
  const rootSpec = {
    name: 'probe',
    props: {},
    states: ['default'],
    tokens: { base: { root: { color: 'color-accent', 'border-color': 'color-border' } } },
    structure: { root: { kind: 'box' } },
    native: { status: { ios: 'pilot' } },
  };
  const validAlias = {
    color: {
      border: { $root: { $type: 'color', $value: '{_derived.neutral.border}' } },
      accent: { $root: { $type: 'color', $value: '{_derived.accent.solid}' } },
    },
  };
  const ok = createNativeGenerator({
    items: [{ name: 'probe', spec: rootSpec }],
    bindingProperties,
    tokens: { ...tokens, alias: validAlias },
  });
  const bindings = ok.resolve({ name: 'probe' }).combinations[0].bindings;
  assert.equal(bindings.find(b => b.token === 'color-accent').type, 'color');
  assert.equal(bindings.find(b => b.token === 'color-border').type, 'color');

  const legacyAlias = {
    color: {
      border: { DEFAULT: { $type: 'color', $value: '{_derived.neutral.border}' } },
    },
  };
  const bad = createNativeGenerator({
    items: [{ name: 'probe', spec: rootSpec }],
    bindingProperties,
    tokens: { ...tokens, alias: legacyAlias },
  });
  assert.throws(() => bad.resolve({ name: 'probe' }), /\$root/);
});
