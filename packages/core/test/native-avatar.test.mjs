import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/avatar.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Avatar spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['delayMs', 'name', 'src', 'status', 'statusLabel']);
  assert.deepEqual(spec.props.image.platforms, ['ios', 'android']);
  assert.deepEqual(spec.props.icon.platforms, ['ios', 'android']);
});

test('swift: alt is required, the fallback is the trailing content and the hue pair follows variant and color', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfAvatar<FallbackContent: View>: View \{/);
  assert.match(swift, /public init\(\n\s+alt: String,/);
  assert.match(swift, /color: WerewolfAvatarColor = \.gray,/);
  assert.match(swift, /shape: WerewolfAvatarShape = \.circle,/);
  assert.match(swift, /size: WerewolfAvatarSize = \.md,/);
  assert.match(swift, /variant: WerewolfAvatarVariant = \.soft/);
  assert.match(swift, /@ViewBuilder fallback: \(\) -> FallbackContent/);
  assert.match(swift, /t\.colorTextOnBlue/);
  assert.match(swift, /t\.colorBackgroundBlue/);
});

test('swift: the photo is clipped to the shape, and alt names the image or hides it when empty', () => {
  const { swift } = emitted();
  assert.match(swift, /\.clipShape\(rootShape\)/);
  assert.match(swift, /\.accessibilityElement\(children: \.ignore\)/);
  assert.match(swift, /\.accessibilityLabel\(alt\)/);
  assert.match(swift, /\.accessibilityHidden\(alt\.isEmpty\)/);
  assert.match(swift, /\.accessibilityAddTraits\(\.isImage\)/);
  assert.doesNotMatch(swift, /werewolfHitArea|onTapGesture/);
});

test('compose: alt is required, the shape clips the content and the image role carries the name', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfAvatar\(\n\s+alt: String,/);
  assert.match(code, /fallback: @Composable \(\) -> Unit,/);
  assert.match(code, /image: \(@Composable \(\) -> Unit\)\? = null,/);
  assert.match(code, /import androidx\.compose\.ui\.draw\.clip/);
  assert.match(code, /\.clip\(rootShape\)/);
  assert.match(code, /\.clearAndSetSemantics \{\n\s+if \(alt\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+role = Role\.Image\n\s+contentDescription = alt\n\s+\}\n\s+\}/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
