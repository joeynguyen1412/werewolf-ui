import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

function emitted(name) {
  const spec = JSON.parse(readFileSync(new URL(`../../../components/${name}.spec.json`, import.meta.url), 'utf8'));
  const ir = resolveSpec(spec, options);
  return { spec, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }).content };
}

for (const name of ['switch', 'checkbox']) {
  test(`${name}: the label and description sit at the start of their column`, () => {
    const { swift, kotlin } = emitted(name);
    assert.match(swift, /VStack\(alignment: \.leading, spacing: textGap \?\? 0\) \{\n\s+label/);
    assert.doesNotMatch(swift, /VStack\(alignment: \.center\)/);
    assert.match(kotlin, /Column\(\n\s+verticalArrangement = Arrangement\.spacedBy\(textGap, Alignment\.Top\),\n\s+horizontalAlignment = Alignment\.Start,/);
    assert.doesNotMatch(kotlin, /horizontalAlignment = Alignment\.CenterHorizontally/);
  });
}

test('progress: a ring is centered under its label, and the label row spans the width on Compose', () => {
  const { swift, kotlin } = emitted('progress');
  assert.match(swift, /VStack\(alignment: \.center, spacing: wrapperGap \?\? 0\)/);
  assert.match(kotlin, /horizontalAlignment = Alignment\.CenterHorizontally,\n\s+\) \{\n\s+if \(label != null \|\| \(variant == WerewolfProgressVariant\.Bar && showValue && progressFraction != null\)\) \{\n\s+Row\(\n\s+modifier = Modifier\n\s+\.fillMaxWidth\(\),/);
});
