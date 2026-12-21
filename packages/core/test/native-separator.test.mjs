import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/separator.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted(source = spec) {
  const ir = resolveSpec(source, options);
  return {
    ir,
    swift: emitSwift(ir, { version: VERSION }).content,
    kotlin: emitKotlin(ir, { version: VERSION }),
  };
}

test('native Separator draws divider parts as filled rectangles and boxes, not as shapes', () => {
  const { ir, swift, kotlin } = emitted();
  assert.equal(kotlin.warnings.length, 0, kotlin.warnings.join('\n'));
  assert.equal(ir.props.decorative, undefined);
  assert.match(swift, /Rectangle\(\)\n\s+\.fill\(rootBorderColor \?\? \.clear\)\n\s+\.frame\(width: rootBorderInlineStartWidth, height: rootBorderTopWidth\)/);
  assert.match(swift, /\.frame\(height: lineBorderTopWidth\)/);
  assert.match(swift, /if label != nil && orientation == \.horizontal \{\n\s+Rectangle\(\)/);
  assert.doesNotMatch(swift, /rootShape|lineShape/);
  assert.doesNotMatch(swift, /strokeBorder/);

  const source = kotlin.content;
  assert.match(source, /\.then\(if \(rootBorderTopWidth != null\) Modifier\.weight\(1f\)\.height\(rootBorderTopWidth\) else Modifier\)/);
  assert.match(source, /\.then\(if \(rootBorderInlineStartWidth != null\) Modifier\.fillMaxHeight\(\)\.width\(rootBorderInlineStartWidth\) else Modifier\)/);
  assert.match(source, /\.weight\(1f\)\.height\(lineBorderTopWidth\)/);
  assert.doesNotMatch(source, /rootShape|lineShape/);

  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(source, ir, 'kotlin'), []);
});

test('a divider without a line width binding is refused by Swift and warned by Kotlin', () => {
  const broken = structuredClone(spec);
  delete broken.tokens.variants;
  delete broken.tokens.base.line;
  const ir = resolveSpec(broken, options);
  assert.throws(() => emitSwift(ir, { version: VERSION }), (error) => error.unsupported === true && /divider needs/.test(error.message));
  assert.ok(emitKotlin(ir, { version: VERSION }).warnings.some((warning) => warning.includes('kind divider needs')));
});
