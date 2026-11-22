import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys } from '../src/native/mapping/behaviors.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function makeTipSpec(change = (spec) => spec) {
  return change({
    $schema: './spec.schema.json',
    name: 'tooltip',
    title: 'Tooltip',
    description: 'Hint',
    status: 'draft',
    element: 'div',
    a11y: { role: 'tooltip', keyboard: [] },
    anatomy: { root: 'Root' },
    props: {
      content: { type: 'string', description: 'Hint text', required: true },
      side: { type: 'enum', values: ['top', 'bottom'], default: 'top', description: 'Side' },
      align: { type: 'enum', values: ['start', 'center', 'end'], default: 'center', description: 'Align' },
      disabled: { type: 'boolean', default: false, description: 'Disabled' },
      open: { type: 'boolean', description: 'Open' },
      onOpenChange: { type: 'function', params: [{ name: 'open', type: 'boolean' }], description: 'Open change' },
    },
    slots: { trigger: { description: 'Trigger', required: true } },
    states: ['default'],
    tokens: { base: { root: { 'background-color': 'color-background-inverse' } } },
    structure: { root: { kind: 'box', children: [{ kind: 'slot', slot: 'trigger' }] } },
    behavior: {
      tip: {
        content: 'content',
        side: 'side',
        align: 'align',
        disabled: 'disabled',
        open: 'open',
        onOpenChange: 'onOpenChange',
      },
    },
    native: { status: { ios: 'pilot', android: 'pilot' } },
    examples: [{ title: 'Default', code: '<Tooltip />' }],
  });
}

function rule(spec) {
  try {
    checkNativeSpec(spec, options);
  } catch (error) {
    assert.equal(error.code, 'WW_NATIVE_SPEC');
    return error.details?.rule;
  }
  return null;
}

test('the spec schema defines behavior.tip for Tooltip', () => {
  const tip = schema.properties.behavior.properties.tip;
  assert.deepEqual(tip.required, ['content', 'side', 'align', 'disabled']);
  assert.deepEqual(Object.keys(tip.properties).sort(), ['align', 'content', 'disabled', 'onOpenChange', 'open', 'side']);
  assert.equal(tip.additionalProperties, false);
  assert.ok(behaviorKeys.includes('tip'));
});

test('checkTip accepts valid tip specs with or without optional open/onOpenChange', () => {
  assert.equal(rule(makeTipSpec()), null);
  assert.equal(rule(makeTipSpec((spec) => {
    delete spec.behavior.tip.open;
    delete spec.behavior.tip.onOpenChange;
    return spec;
  })), null);
  assert.equal(rule(makeTipSpec((spec) => {
    spec.props.content.type = 'node';
    return spec;
  })), null);
});

test('checkTip rejects invalid prop types in behavior.tip', () => {
  assert.equal(rule(makeTipSpec((spec) => { spec.props.content.type = 'boolean'; return spec; })), 'tip');
  assert.equal(rule(makeTipSpec((spec) => { spec.props.side.type = 'string'; return spec; })), 'tip');
  assert.equal(rule(makeTipSpec((spec) => { spec.props.align.type = 'string'; return spec; })), 'tip');
  assert.equal(rule(makeTipSpec((spec) => { spec.props.disabled.type = 'string'; return spec; })), 'tip');
  assert.equal(rule(makeTipSpec((spec) => { spec.props.open.type = 'string'; return spec; })), 'tip');
  assert.equal(rule(makeTipSpec((spec) => { spec.props.onOpenChange.type = 'boolean'; return spec; })), 'tip');
});
