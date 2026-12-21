import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { boundReferences, checkOutputRules, tokenReferences } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/avatar-stack.spec.json', import.meta.url), 'utf8'));
const web = readFileSync(new URL('../../../registry/werewolf/ui/avatar-stack.tsx', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the AvatarStack spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['children']);
  assert.deepEqual(spec.native.deferred.parts, ['item']);
  assert.deepEqual(spec.props.count.platforms, ['ios', 'android']);
  assert.deepEqual(spec.props.onPress.platforms, ['ios', 'android']);
});

test('max counts the avatars drawn and not the +N circle, as on the web', () => {
  assert.match(web, /const shown = items\.slice\(0, Math\.max\(1, max\)\)/);
  assert.match(web, /const rest = items\.length - shown\.length/);
  assert.match(web, /\{rest > 0 && \(/);
  const { swift, kotlin } = emitted();
  assert.match(swift, /Swift\.min\(Swift\.max\(1, max\), count\)/);
  assert.match(swift, /Swift\.max\(0, count - shownCount\)/);
  assert.match(swift, /if overflow > 0 \{\n\s+Text\("\+\\\(overflow\)"\)/);
  assert.match(swift, /ForEach\(0\.\.<shownCount, id: \\\.self\)/);
  assert.match(kotlin.content, /val shownCount = maxOf\(0, minOf\(maxOf\(1, max\), count\)\)/);
  assert.match(kotlin.content, /val overflow = maxOf\(0, count - shownCount\)/);
  assert.match(kotlin.content, /if \(overflow > 0\) \{/);
  assert.match(kotlin.content, /text = "\+\$overflow"/);
  assert.match(kotlin.content, /repeat\(shownCount\) \{ index ->/);
});

test('the first avatar is on top and the +N circle is under all of them', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.zIndex\(Double\(shownCount - index\)\)/);
  assert.match(kotlin.content, /\.zIndex\(\(shownCount - index\)\.toFloat\(\)\)/);
});

test('the overlap and the ring come from tokens and mirror in right to left', () => {
  const { ir, swift, kotlin } = emitted();
  assert.match(swift, /return \(-t\.spacingXs\) - 2 \* t\.spacing2xs/);
  assert.match(swift, /return \(-t\.spacingSm\) - 2 \* t\.spacing2xs/);
  assert.match(swift, /return t\.colorBackgroundPage/);
  assert.match(swift, /return t\.spacing2xs/);
  assert.match(kotlin.content, /\(-t\.spacingXs\) - 2 \* t\.spacing2xs/);
  assert.match(kotlin.content, /val ringBackgroundColor = t\.colorBackgroundPage/);
  assert.match(kotlin.content, /Arrangement\.spacedBy\(rootGap\)/);
  for (const [source, platform] of [[swift, 'swift'], [kotlin.content, 'kotlin']]) {
    const used = tokenReferences(source, platform);
    for (const reference of boundReferences(ir, platform)) assert.ok(used.has(reference), `${platform} uses ${reference}`);
  }
  assert.doesNotMatch(swift, /\.offset\(|\.position\(|\.left|\.right/);
  assert.doesNotMatch(kotlin.content, /\.offset\(|Alignment\.(Top|Bottom)?(Start|End)|absoluteOffset|Arrangement\.(Left|Right)/);
  assert.doesNotMatch(swift, /layoutDirection/);
});

test('the avatars share the +N circle size scale of the Avatar sm, md and lg', () => {
  const avatar = JSON.parse(readFileSync(new URL('../../../components/avatar.spec.json', import.meta.url), 'utf8'));
  for (const size of ['sm', 'md', 'lg']) {
    const sized = avatar.tokens.variants.size[size].root;
    const more = spec.tokens.variants.size[size].more;
    assert.deepEqual(more.width, sized.width, size);
    assert.deepEqual(more.height, sized.height, size);
    assert.equal(more['font-size'], sized['font-size'], size);
  }
});

test('swift: one accessibility element named by the label, a button with a hit area when it has an action', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfAvatarStack<AvatarContent: View>: View \{/);
  assert.match(swift, /count: Int,\n\s+label: String = "",\n\s+max: Int = 3,\n\s+size: WerewolfAvatarStackSize = \.md,\n\s+action: \(\(\) -> Void\)\? = nil,\n\s+@ViewBuilder avatar: @escaping \(Int\) -> AvatarContent/);
  assert.match(swift, /if let action \{\n\s+Button\(action: action\) \{/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.accessibilityLabel\(\$1\)/);
  assert.match(swift, /\} else \{\n\s+WerewolfAvatarStackRendering\([^\n]*\)\n\s+\.accessibilityElement\(children: \.ignore\)\n\s+\.accessibilityLabel\(label\)\n\s+\.accessibilityHidden\(label\.isEmpty\)\n\s+\.accessibilityAddTraits\(\.isImage\)/);
  assert.match(swift, /configuration\.label[\s\S]*?\.werewolfHitArea\(\)[\s\S]*?\.werewolfPressScale\(configuration\.isPressed\)/);
  assert.doesNotMatch(swift, /scaleEffect/);
});

test('compose: one semantics node named by the label, clickable with the hit area only when it has an action', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /onClick: \(\(\) -> Unit\)\? = null,/);
  assert.match(code, /avatar: @Composable \(Int\) -> Unit,\n\) \{/);
  assert.match(code, /val stackModifier = if \(onClick != null\) \{\n\s+modifier[\s\S]*?\.clickable\([^\n]*role = Role\.Button, onClick = onClick\)\n\s+\.werewolfHitArea\(\)\n\s+\.werewolfFocusRing\(focusVisible, CircleShape\)\n\s+\.werewolfPressScale\(pressed\)/);
  assert.match(code, /\} else \{\n\s+modifier\.clearAndSetSemantics \{\n\s+if \(label\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+contentDescription = label\n\s+role = Role\.Image/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('without an action there is no hit area, no click and no button trait in either output', () => {
  const ir = resolveSpec({ ...spec, props: Object.fromEntries(Object.entries(spec.props).filter(([name]) => name !== 'onPress')), behavior: { stack: { ...spec.behavior.stack, press: undefined } } }, options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;
  for (const source of [swift, kotlin]) {
    assert.doesNotMatch(source, /werewolfHitArea|isButton|Role\.Button|clickable|Button\(/);
  }
  assert.match(swift, /\.accessibilityAddTraits\(\.isImage\)/);
  assert.match(kotlin, /role = Role\.Image/);
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin, ir, 'kotlin'), []);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
