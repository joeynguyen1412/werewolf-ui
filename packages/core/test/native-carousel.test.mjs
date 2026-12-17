import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { boundReferences, checkOutputRules, tokenReferences } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/carousel.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }), kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Carousel spec passes native completeness checks and documents deferred items', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['labels', 'showStepButtons']);
  assert.deepEqual(spec.native.deferred.parts, ['track', 'item', 'step', 'hitArea']);
  assert.deepEqual(spec.native.deferred.states, ['hover', 'pressed', 'focus-visible', 'disabled']);
  assert.deepEqual(spec.native.deferred.effects, ['android:glass']);
  assert.deepEqual(spec.props.count.platforms, ['ios', 'android']);
});

test('swift: WerewolfCarousel supports count, label, index, defaultIndex, onIndexChange, loop, and slide', () => {
  const { ir, swift } = emitted();
  assert.equal(swift.path, 'WerewolfCarousel.swift');
  assert.match(swift.content, /public struct WerewolfCarousel<SlideContent: View>: View \{/);
  assert.match(swift.content, /count: Int,\n\s+label: String,\n\s+index: Int\? = nil,\n\s+defaultIndex: Int = 0,\n\s+onIndexChange: \(\(Int\) -> Void\)\? = nil,\n\s+loop: Bool = true,\n\s+@ViewBuilder slide: @escaping \(Int\) -> SlideContent/);
  assert.match(swift.content, /WerewolfCarouselPager\(/);
  assert.match(swift.content, /\.werewolfGlass\(/);
  assert.match(swift.content, /\.compositingGroup\(\)/);
  assert.match(swift.content, /\.applyingShadows\(/);
  assert.match(swift.content, /\.accessibilityLabel\(label\)/);
  assert.doesNotMatch(swift.content, /scaleEffect/);
  const used = tokenReferences(swift.content, 'swift');
  for (const reference of boundReferences(ir, 'swift')) {
    assert.ok(used.has(reference), `swift uses ${reference}`);
  }
  assert.deepEqual(checkOutputRules(swift.content, ir, 'swift'), []);
});

test('compose: WerewolfCarousel provides controlled and uncontrolled overloads with HorizontalPager and glass pill', () => {
  const { ir, kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  assert.equal(kotlin.path, 'android/WerewolfCarousel.kt');
  assert.match(kotlin.content, /fun WerewolfCarousel\(\n\s+count: Int,\n\s+label: String,\n\s+index: Int,\n\s+onIndexChange: \(Int\) -> Unit,\n\s+modifier: Modifier = Modifier,\n\s+loop: Boolean = true,\n\s+slide: @Composable \(Int\) -> Unit,/);
  assert.match(kotlin.content, /fun WerewolfCarousel\(\n\s+count: Int,\n\s+label: String,\n\s+modifier: Modifier = Modifier,\n\s+defaultIndex: Int = 0,\n\s+onIndexChange: \(Int\) -> Unit = \{\},\n\s+loop: Boolean = true,\n\s+slide: @Composable \(Int\) -> Unit,/);
  assert.match(kotlin.content, /WerewolfCarouselPager\(/);
  assert.match(kotlin.content, /\.werewolfGlass\(/);
  assert.match(kotlin.content, /\.werewolfShadow\(/);
  assert.match(kotlin.content, /contentDescription = label/);
  assert.doesNotMatch(kotlin.content, /androidx\.compose\.material/);
  const used = tokenReferences(kotlin.content, 'kotlin');
  for (const reference of boundReferences(ir, 'kotlin')) {
    assert.ok(used.has(reference), `kotlin uses ${reference}`);
  }
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('gallery fixtures include carousel sections on both platforms', () => {
  const swiftGallery = readFileSync(new URL('../../cli/consumers/native/ios/Sources/Gallery.swift', import.meta.url), 'utf8');
  const kotlinGallery = readFileSync(new URL('../../cli/consumers/native/android/src/main/kotlin/dev/werewolfui/gallery/Gallery.kt', import.meta.url), 'utf8');
  assert.match(swiftGallery, /\/\/ werewolf:gallery=carousel\b/);
  assert.match(kotlinGallery, /\/\/ werewolf:gallery=carousel\b/);
});

test('native Carousel loop default follows the spec default', async () => {
  const { readFileSync } = await import('node:fs');
  const spec = JSON.parse(readFileSync(new URL('../../../components/carousel.spec.json', import.meta.url), 'utf8'));
  assert.equal(spec.props.loop.default, true);
});
