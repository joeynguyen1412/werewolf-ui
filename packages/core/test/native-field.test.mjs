import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/field.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Field spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['disabled', 'id', 'invalid', 'name', 'orientation', 'required']);
  assert.deepEqual(spec.native.deferred.orientation, ['horizontal']);
});

test('swift: label and control are closures, description and error are optional and styled', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfField<LabelContent: View, ControlContent: View>: View \{/);
  assert.match(swift, /description: AnyView\? = nil,\n\s+error: AnyView\? = nil,/);
  assert.match(swift, /@ViewBuilder label: \(\) -> LabelContent,\n\s+@ViewBuilder control: \(\) -> ControlContent/);
  assert.match(swift, /VStack\(alignment: \.leading, spacing: rootGap \?\? 0\)/);
  assert.match(swift, /t\.colorTextDanger/);
  assert.doesNotMatch(swift, /WerewolfFieldOrientation|werewolfHitArea/);
});

test('compose: the control is the trailing content and the label comes before it', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /label: @Composable \(\) -> Unit,\n\s+control: @Composable \(\) -> Unit,\n\) \{/);
  assert.match(code, /t\.colorTextDanger/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
