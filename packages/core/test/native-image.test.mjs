import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/image.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Image spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['placeholderSrc', 'src']);
  assert.equal(spec.native.deferred.bindings, undefined);
  assert.deepEqual(spec.props.placeholder.platforms, ['ios', 'android']);
});

test('swift: alt is required, ratio and radius enums are emitted, and aspectRatio + clipShape frame the image', () => {
  const { swift } = emitted();
  assert.match(swift, /public enum WerewolfImageRadius \{\n\s+case auto\n\s+case full\n\}/);
  assert.match(swift, /public enum WerewolfImageRatio \{/);
  for (const c of ['ratio1x1', 'ratio4x3', 'ratio3x2', 'ratio16x9', 'ratio21x9']) {
    assert.match(swift, new RegExp(`case ${c}\\b`));
  }
  assert.match(swift, /public struct WerewolfImage<ImageContent: View>: View \{/);
  assert.match(swift, /alt: String,/);
  assert.match(swift, /placeholder: AnyView\? = nil,/);
  assert.match(swift, /radius: WerewolfImageRadius = \.auto,/);
  assert.match(swift, /ratio: WerewolfImageRatio = \.ratio16x9,/);
  assert.match(swift, /@ViewBuilder image: \(\) -> ImageContent/);
  assert.match(swift, /\.aspectRatio\(rootAspectRatio, contentMode: \.fit\)/);
  assert.match(swift, /t\.radiusContainer/);
  assert.match(swift, /t\.radiusFull/);
  assert.match(swift, /\.clipShape\(rootShape\)/);
  assert.match(swift, /\.accessibilityElement\(children: \.ignore\)/);
  assert.match(swift, /\.accessibilityLabel\(alt\)/);
  assert.match(swift, /\.accessibilityHidden\(alt\.isEmpty\)/);
  assert.match(swift, /\.accessibilityAddTraits\(\.isImage\)/);
});

test('compose: alt is required, ratio and radius enums are emitted, and aspectRatio + clip frame the image', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /enum class WerewolfImageRadius \{\n\s+Auto,\n\s+Full,\n\}/);
  assert.match(code, /enum class WerewolfImageRatio \{/);
  for (const c of ['Ratio1x1', 'Ratio4x3', 'Ratio3x2', 'Ratio16x9', 'Ratio21x9']) {
    assert.match(code, new RegExp(`\\b${c},`));
  }
  assert.match(code, /fun WerewolfImage\(\n\s+alt: String,/);
  assert.match(code, /radius: WerewolfImageRadius = WerewolfImageRadius\.Auto,/);
  assert.match(code, /ratio: WerewolfImageRatio = WerewolfImageRatio\.Ratio16x9,/);
  assert.match(code, /placeholder: \(@Composable \(\) -> Unit\)\? = null,/);
  assert.match(code, /image: @Composable \(\) -> Unit,/);
  assert.match(code, /import androidx\.compose\.foundation\.layout\.aspectRatio/);
  assert.match(code, /\.aspectRatio\(rootAspectRatio\)/);
  assert.match(code, /\.clip\(rootShape\)/);
  assert.match(code, /\.clearAndSetSemantics \{\n\s+if \(alt\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+role = Role\.Image\n\s+contentDescription = alt\n\s+\}\n\s+\}/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
