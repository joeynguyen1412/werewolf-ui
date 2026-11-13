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
const input = manifest.items.find((item) => item.name === 'input').spec;

function multilineProbe() {
  const spec = structuredClone(input);
  spec.name = 'probe';
  spec.props.rows = { type: 'number', default: 3, description: 'Visible lines.' };
  const field = (node) => (node.kind === 'field' ? node : (node.children ?? []).map(field).find(Boolean));
  field(spec.structure.root).multiline = true;
  return spec;
}

test('the spec schema accepts multiline on a structure node', () => {
  assert.deepEqual(schema.$defs.structureNode.properties.multiline, { type: 'boolean' });
});

test('a multiline field wraps its text over rows lines on both platforms', () => {
  const ir = resolveSpec(multilineProbe(), options);
  const swift = emitSwift(ir, { version: VERSION });
  assert.match(swift.content, /TextField\("", text: fieldText, axis: \.vertical\)/);
  assert.match(swift.content, /\.lineLimit\(Int\(rows\), reservesSpace: true\)/);
  const kotlin = emitKotlin(ir, { version: VERSION });
  assert.match(kotlin.content, /singleLine = false/);
  assert.match(kotlin.content, /minLines = rows\.toInt\(\)/);
  assert.match(kotlin.content, /maxLines = rows\.toInt\(\)/);
});

test('a field without multiline stays on one line', () => {
  const ir = resolveSpec(input, options);
  assert.doesNotMatch(emitSwift(ir, { version: VERSION }).content, /axis: \.vertical/);
  assert.match(emitKotlin(ir, { version: VERSION }).content, /singleLine = true/);
});
