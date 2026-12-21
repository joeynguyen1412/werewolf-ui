import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { boundReferences, checkOutputRules, tokenReferences } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/group-avatar.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the GroupAvatar spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['members']);
  assert.deepEqual(spec.props.count.platforms, ['ios', 'android']);
});

test('the square root size matches Avatar sm, md and lg, and uses cluster layout with tokens', () => {
  const avatar = JSON.parse(readFileSync(new URL('../../../components/avatar.spec.json', import.meta.url), 'utf8'));
  for (const size of ['sm', 'md', 'lg']) {
    assert.deepEqual(spec.tokens.variants.size[size].root.width, avatar.tokens.variants.size[size].root.width, size);
    assert.deepEqual(spec.tokens.variants.size[size].root.height, avatar.tokens.variants.size[size].root.height, size);
  }
  const { ir, swift, kotlin } = emitted();
  assert.match(swift, /WerewolfCluster\(count: count, rootSize: rootWidth \?\? t\.spacing2xl, ringWidth: t\.spacing2xs, ringColor: t\.colorBackgroundPage, showText: size != \.sm\)/);
  assert.match(kotlin.content, /WerewolfCluster\(/);
  assert.match(kotlin.content, /ringWidth = t\.spacing2xs,/);
  assert.match(kotlin.content, /ringColor = t\.colorBackgroundPage,/);
  for (const [source, platform] of [[swift, 'swift'], [kotlin.content, 'kotlin']]) {
    const used = tokenReferences(source, platform);
    for (const reference of boundReferences(ir, platform)) assert.ok(used.has(reference), `${platform} uses ${reference}`);
  }
});

test('swift: one image accessibility element named by alt, and size controls +N text', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfGroupAvatar<TileContent: View>: View \{/);
  assert.match(swift, /count: Int,\n\s+alt: String,\n\s+size: WerewolfGroupAvatarSize = \.md,\n\s+@ViewBuilder tile: @escaping \(Int\) -> TileContent/);
  assert.match(swift, /werewolfClusterMoreText\(rest, showText: size != \.sm, showPlus: size == \.lg\)/);
  assert.match(swift, /\.accessibilityElement\(children: \.ignore\)\n\s+\.accessibilityLabel\(alt\)\n\s+\.accessibilityHidden\(alt\.isEmpty\)\n\s+\.accessibilityAddTraits\(\.isImage\)/);
});

test('compose: one image semantics node named by alt, and size controls +N text', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /count: Int,\n\s+alt: String,\n\s+modifier: Modifier = Modifier,\n\s+size: WerewolfGroupAvatarSize = WerewolfGroupAvatarSize\.Md,\n\s+tile: @Composable \(Int\) -> Unit,/);
  assert.match(code, /werewolfClusterMoreText\(rest, showText = size != WerewolfGroupAvatarSize\.Sm, showPlus = size == WerewolfGroupAvatarSize\.Lg\)/);
  assert.match(code, /modifier\.clearAndSetSemantics \{\n\s+if \(alt\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+contentDescription = alt\n\s+role = Role\.Image/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules and have no hit area', () => {
  const { ir, swift, kotlin } = emitted();
  for (const source of [swift, kotlin.content]) {
    assert.doesNotMatch(source, /werewolfHitArea|isButton|Role\.Button|clickable|Button\(/);
  }
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
