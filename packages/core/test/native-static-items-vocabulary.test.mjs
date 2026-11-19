import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { resolveSpec } from '../src/native/resolve.mjs';
import { itemsOf, splitStaticItems } from '../src/native/mapping/select.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

const tally = () => ({
  name: 'tally',
  title: 'Tally',
  status: 'draft',
  element: 'ol',
  a11y: { role: 'list' },
  anatomy: {},
  states: ['default'],
  props: {
    size: { type: 'enum', values: ['sm', 'md'], default: 'md', description: 'Text size of every row.' },
    flag: { type: 'enum', values: ['default', 'bad'], default: 'default', description: 'On TallyItem. Marks a row.' },
    flagLabel: { type: 'string', default: '', description: 'On TallyItem. Replaces the word of the flag.' },
    note: { type: 'string', default: '', description: 'On Tally. Names the list.' },
    title: { type: 'node', description: 'On TallyItem. The row text.' },
  },
  slots: { rows: { description: 'The rows.', required: true }, title: { description: 'The row text.', required: true } },
  structure: {
    root: { part: 'root', kind: 'box', axis: 'vertical', align: 'start', children: [{ kind: 'slot', slot: 'rows' }] },
    item: { part: 'row', kind: 'box', axis: 'horizontal', align: 'start', children: [{ part: 'title', kind: 'text', slot: 'title' }] },
  },
  tokens: {
    base: {},
    variants: {
      size: { sm: { title: { 'font-size': 'font-size-sm' } }, md: { title: { 'font-size': 'font-size-md' } } },
      flag: { default: { title: { color: 'color-text-primary' } }, bad: { title: { color: 'color-text-danger' } } },
    },
  },
  native: { status: { ios: 'stable', android: 'stable' }, a11y: { value: { prop: 'flag', override: 'flagLabel', words: { bad: 'broken' } } } },
});

test('a spec with structure.item and no selectionMode is a static list', () => {
  const ir = resolveSpec(tally(), options);
  assert.deepEqual(itemsOf(ir), { item: 'row', kind: 'static' });
  assert.equal(itemsOf({ structure: { item: { kind: 'box' } }, props: { selectionMode: { type: 'boolean' } } }).kind, 'list');
});

test('the split gives the container the props that describe the list and the item the props that describe an event', () => {
  const { group, item } = splitStaticItems(resolveSpec(tally(), options));
  assert.deepEqual(Object.keys(group.props).sort(), ['note', 'size']);
  assert.deepEqual(Object.keys(item.props).sort(), ['flag', 'flagLabel', 'size']);
  assert.deepEqual(group.itemsInherited, ['size']);
  assert.deepEqual(group.itemsSkip, ['label']);
  assert.equal(group.staticRole, 'group');
  assert.equal(item.staticRole, 'item');
  assert.equal(item.slots.title.required, true);
  assert.ok(group.slots.rows);
});

test('the container passes only the inherited props down, and the item reads them from its environment', () => {
  const ir = resolveSpec(tally(), options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION });
  assert.match(swift, /public struct WerewolfTally<RowsContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfTallyItem<TitleContent: View>: View \{/);
  assert.match(swift, /flag: WerewolfTallyItemFlag = \.default,\n\s+flagLabel: String = "",\n\s+@ViewBuilder title: \(\) -> TitleContent/);
  assert.match(swift, /size: inherited\.size/);
  assert.equal(kotlin.path, 'android/WerewolfTally.kt');
  assert.deepEqual(kotlin.warnings, []);
  assert.match(kotlin.content, /val size = LocalWerewolfTallyInherited\.current\.size/);
});

test('native.a11y.value reads a word after the element, from the enum or the override', () => {
  const ir = resolveSpec(tally(), options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;
  assert.match(swift, /if !flagLabel\.isEmpty \{ return flagLabel \}/);
  assert.match(swift, /case \.bad: return "broken"/);
  assert.match(swift, /\.accessibilityValue\(statusWord\)/);
  assert.match(kotlin, /if \(flagLabel\.isNotEmpty\(\)\) flagLabel else when \(flag\)/);
  assert.match(kotlin, /WerewolfTallyItemFlag\.Bad -> "broken"/);
  assert.match(kotlin, /if \(statusWord\.isNotEmpty\(\)\) stateDescription = statusWord/);
});

test('the words follow the enum order, not the key order of the spec', () => {
  const spec = tally();
  spec.props.flag.values = ['default', 'bad', 'worse'];
  spec.tokens.variants.flag.worse = { title: { color: 'color-text-danger' } };
  spec.native.a11y.value.words = { worse: 'much worse', bad: 'broken' };
  const swift = emitSwift(resolveSpec(spec, options), { version: VERSION }).content;
  assert.ok(swift.indexOf('case .bad') < swift.indexOf('case .worse'));
});

test('the schema accepts native.a11y.value and rejects an empty words table or a stray key', () => {
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
  const base = JSON.parse(readFileSync(new URL('../../../components/badge.spec.json', import.meta.url), 'utf8'));
  const withValue = (value) => ({ ...base, native: { ...base.native, a11y: { value } } });
  assert.equal(validate(withValue({ prop: 'variant', words: { danger: 'failed' } })), true, JSON.stringify(validate.errors));
  assert.equal(validate(withValue({ prop: 'variant', override: 'label', words: { danger: 'failed' } })), true);
  assert.equal(validate(withValue({ prop: 'variant', words: {} })), false);
  assert.equal(validate(withValue({ words: { danger: 'failed' } })), false);
  assert.equal(validate(withValue({ prop: 'variant', words: { danger: 'failed' }, extra: 1 })), false);
});
