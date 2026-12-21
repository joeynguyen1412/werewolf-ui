import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { nativeObjectType, nativeObjectTypes } from '../src/native/mapping/naming.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/list.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const read = (path) => readFileSync(new URL(`../src/native/runtime/${path}`, import.meta.url), 'utf8');

const parts = (node, found = []) => {
  if (!node) return found;
  if (node.part) found.push(node.part);
  for (const child of node.children ?? []) parts(child, found);
  return found;
};
const nodes = (node, found = []) => {
  if (!node) return found;
  found.push(node);
  for (const child of node.children ?? []) nodes(child, found);
  return found;
};

test('structure is split into root with a content slot and item for one row', () => {
  assert.deepEqual(Object.keys(spec.structure).sort(), ['item', 'root']);
  assert.equal(spec.structure.root.part, 'root');
  assert.equal(spec.structure.root.kind, 'box');
  assert.equal(spec.structure.root.axis, 'vertical');
  const slots = nodes(spec.structure.root).filter((node) => node.kind === 'slot');
  assert.deepEqual(slots.map((node) => node.slot), ['content']);
  assert.ok(spec.slots.content, 'the items slot is declared');
  assert.equal(spec.props.content, undefined);
  assert.equal(spec.structure.item.part, 'listRow');
  assert.equal(spec.structure.item.children[0].part, 'separator');
  assert.equal(spec.structure.item.children[0].kind, 'divider');
  assert.equal(spec.structure.item.children[0].when, 'variant=grouped');
});

test('the row tree is a divider, then leading, a title box, a spacer, trailing and the chevron, each shown by its own prop', () => {
  const row = nodes(spec.structure.item).filter((node) => node.part || node.kind === 'spacer');
  assert.deepEqual(row.map((node) => node.part ?? node.kind), ['listRow', 'separator', 'listItem', 'leading', 'title', 'supporting', 'spacer', 'trailing', 'chevron']);
  const when = Object.fromEntries(nodes(spec.structure.item).filter((node) => node.when).map((node) => [node.part, node.when]));
  assert.deepEqual(when, { separator: 'variant=grouped', leading: 'leading', supporting: 'supporting', trailing: 'trailing', chevron: 'chevron' });
  const chevron = nodes(spec.structure.item).find((node) => node.part === 'chevron');
  assert.equal(chevron.kind, 'icon');
  assert.equal(chevron.glyph, 'chevron-end');
});

test('every part the spec binds appears in one of the two trees, and the web anatomy keys are unchanged', () => {
  const shown = new Set([...parts(spec.structure.root), ...parts(spec.structure.item)]);
  const bound = new Set();
  const collect = (group) => { for (const part of Object.keys(group ?? {})) bound.add(part); };
  collect(spec.tokens.base);
  for (const variant of Object.values(spec.tokens.variants?.variant ?? {})) collect(variant);
  for (const state of Object.values(spec.tokens.states ?? {})) collect(state);
  for (const part of bound) assert.ok(shown.has(part), `${part} is bound but not drawn`);
  assert.deepEqual(Object.keys(spec.anatomy), ['root', 'listItem', 'separator', 'leading', 'title', 'supporting', 'trailing', 'chevron']);
});

test('chevron-end is in the glyph enum and the resolved spec keeps the split trees', () => {
  assert.deepEqual(schema.$defs.structureNode.properties.glyph, { enum: ['check', 'check-double', 'minus', 'plus', 'x', 'chevron-end', 'chevron-down', 'chevron-up', 'arrow-up', 'arrow-down', 'alert-triangle', 'alert-circle', 'info-circle', 'circle-check', 'circle-check-filled', 'circle-dashed', 'copy', 'calendar', 'clock'] });
  const ir = resolveSpec(spec, options);
  assert.ok(ir.structure.item);
  assert.equal(ir.combinations.length, 12);
});

test('every native icon set has chevronEnd, drawn toward the end of the reading direction', () => {
  const swift = read('ios/WerewolfIcons.swift');
  assert.match(swift, /public var chevronEnd: Image/);
  assert.ok(swift.includes('Image(systemName: "chevron.forward")'), 'chevron.forward mirrors itself in right to left');
  const kotlin = read('android/WerewolfIcons.kt');
  assert.match(kotlin, /val chevronEnd: ImageVector/);
  assert.match(kotlin, /autoMirror = true/, 'the drawn path flips with the layout direction');
});

test('the type table maps the swipe action and menu section props, and only them', () => {
  assert.deepEqual(Object.keys(nativeObjectTypes).sort(), ['leadingActions', 'sections', 'trailingActions']);
  for (const name of ['leadingActions', 'trailingActions']) {
    assert.equal(nativeObjectType(name, 'swift'), '[WerewolfListAction]');
    assert.equal(nativeObjectType(name, 'kotlin'), 'List<WerewolfListAction>');
  }
  assert.equal(nativeObjectType('other', 'swift'), undefined);
  for (const name of ['leadingActions', 'trailingActions']) {
    assert.equal(spec.props[name].type, 'object', 'the spec type stays as it is');
    assert.ok(spec.props[name].tsType);
  }
});

const rule = (change) => {
  const probe = structuredClone(spec);
  probe.native = { status: { ios: 'draft', android: 'draft' } };
  change(probe);
  try {
    checkNativeSpec(probe, options);
  } catch (error) {
    assert.equal(error.code, 'WW_NATIVE_SPEC');
    return error.details?.rule;
  }
  return null;
};

test('a list spec needs its structure, and a select behavior is refused because List has no value', () => {
  assert.equal(rule((probe) => { delete probe.structure; }), 'structure');
  assert.equal(rule((probe) => { probe.behavior = { select: { prop: 'value', event: 'onValueChange', item: 'listItem' } }; }), 'select');
});
