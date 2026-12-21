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
  assert.equal(spec.native.deferred.props, undefined);
  assert.equal(spec.native.deferred.components, undefined);
  assert.deepEqual(spec.native.deferred.variant, ['glossy', 'destructive-glossy']);
});

test('the group binds corner radius, shadow-low/med, separator border and gaps', () => {
  const ir = resolveSpec(spec, options);
  const bound = new Set(ir.combinations.flatMap(row => row.bindings.map(binding => `${binding.part}.${binding.property}`)));
  assert.deepEqual([...bound].sort(), ['column.gap', 'root.border-radius', 'root.box-shadow', 'row.gap', 'separator.border-color', 'separator.border-inline-start-width']);
});

test('swift: emits WerewolfButtonGroup with seams, clip, shadow, context and WerewolfButtonGroupSeparator', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfButtonGroup<ChildrenContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfButtonGroupSeparator: View \{/);
  assert.match(swift, /HStack\(alignment: \.center, spacing: attached \? 0 : \(rowGap \?\? 0\)\)/);
  assert.match(swift, /VStack\(alignment: \.center, spacing: attached \? 0 : \(columnGap \?\? 0\)\)/);
  assert.match(swift, /\.werewolfButtonGroupSeams\(attached && variant == \.secondary, isVertical: isVertical\)/);
  assert.match(swift, /\.environment\(\\\.werewolfButtonGroup, WerewolfButtonGroupContext\(/);
  assert.match(swift, /\.frame\(maxWidth: fullWidth \? \.infinity : nil\)/);
  // Only an attached group clips, and it draws the focused button's ring above that clip.
  assert.match(swift, /\.applying\(attached \? rootShape : nil\) \{ \$0\.clipShape\(\$1\) \}/);
  assert.doesNotMatch(swift, /^\s*\.clipShape\(rootShape\)/m);
  assert.match(swift, /\.werewolfButtonGroupFocusRing\(attached, cornerRadius: rootBorderRadius \?\? t\.radiusElement\)/);
});

test('compose: emits WerewolfButtonGroup with WerewolfButtonGroupContainer, seams, shadow and WerewolfButtonGroupSeparator', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfButtonGroup\(/);
  assert.match(code, /fun WerewolfButtonGroupSeparator\(/);
  assert.match(code, /WerewolfButtonGroupContainer\(/);
  assert.match(code, /showSeam = attached && \(variant == WerewolfButtonGroupVariant\.Secondary \|\| variant == WerewolfButtonGroupVariant\.DestructiveSoft\)/);
  assert.match(code, /LocalWerewolfButtonGroup provides context/);
  assert.match(code, /modifier\.werewolfShadow\(rootBoxShadow, rootShape\)\.werewolfButtonGroupFocusRing\(focus, rootBorderRadius\)\.clip\(rootShape\)\.werewolfButtonGroupFinish\(rootBoxShadow, rootShape, context\.variant\)/);
  assert.match(code, /focus = focus,/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('a Button in an attached group hands its focus ring to the group', () => {
  const button = JSON.parse(readFileSync(new URL('../../../components/button.spec.json', import.meta.url), 'utf8'));
  const ir = resolveSpec(button, options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;
  assert.match(swift, /\.werewolfFocusRing\(rootOutlineColor != nil && buttonGroup\?\.attached != true, in: rootShape\)/);
  assert.match(swift, /\.werewolfButtonGroupFocusBounds\(buttonGroup\?\.attached == true && rootOutlineColor != nil\)/);
  assert.match(kotlin, /rootOutlineColor != null && buttonGroup\?\.attached != true,/);
  assert.match(kotlin, /\.werewolfButtonGroupFocusBounds\(buttonGroup\?\.attached == true && rootOutlineColor != null\)/);
});
