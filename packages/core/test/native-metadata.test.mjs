import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/metadata.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Metadata spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.components, ['Metadata (the list)']);
  assert.deepEqual(spec.native.deferred.bindings, ['row-gap']);
});

test('swift: one pair in a row or a column by its own orientation, with the label and icon in one row', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfMetadata<ValueContent: View>: View \{/);
  assert.match(swift, /orientation: WerewolfMetadataOrientation = \.horizontal,\n\s+@ViewBuilder value: \(\) -> ValueContent/);
  assert.match(swift, /if orientation == \.horizontal \{/);
  assert.match(swift, /if orientation == \.vertical \{/);
  assert.match(swift, /if let leadingIcon \{/);
  assert.match(swift, /\.applying\(labelMinHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/);
});

test('compose: the value is the trailing content and the label is a required content parameter', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /label: @Composable \(\) -> Unit,\n\s+leadingIcon: \(@Composable \(\) -> Unit\)\? = null,\n\s+value: @Composable \(\) -> Unit,\n\) \{/);
  assert.match(code, /if \(orientation == WerewolfMetadataOrientation\.Horizontal\) \{/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
