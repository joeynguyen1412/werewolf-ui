import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/button-group.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the ButtonGroup spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['attached', 'size', 'variant']);
  assert.deepEqual(spec.native.deferred.components, ['ButtonGroupSeparator']);
});

test('the group draws no shadow of its own, because the spaced Buttons keep theirs', () => {
  const ir = resolveSpec(spec, options);
  const bound = new Set(ir.combinations.flatMap(row => row.bindings.map(binding => `${binding.part}.${binding.property}`)));
  assert.deepEqual([...bound].sort(), ['column.gap', 'row.gap']);
});

test('swift: a row or a column of the app Buttons, spaced with the token gap', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfButtonGroup<ChildrenContent: View>: View \{/);
  assert.match(swift, /HStack\(alignment: \.center, spacing: rowGap \?\? 0\)/);
  assert.match(swift, /VStack\(alignment: \.center, spacing: columnGap \?\? 0\)/);
  assert.match(swift, /\.frame\(maxWidth: fullWidth \? \.infinity : nil\)/);
  assert.doesNotMatch(swift, /shadow/);
});

test('compose: a Row or a Column spaced with the token gap, and fullWidth fills the width', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /Arrangement\.spacedBy\(rowGap, Alignment\.CenterHorizontally\)/);
  assert.match(code, /Arrangement\.spacedBy\(columnGap, Alignment\.CenterVertically\)/);
  assert.match(code, /if \(fullWidth\) Modifier\.fillMaxWidth\(\)/);
  assert.doesNotMatch(code, /werewolfShadow|androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
