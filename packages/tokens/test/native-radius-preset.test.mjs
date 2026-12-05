import test from 'node:test';
import assert from 'node:assert/strict';
import { swiftTheme, kotlinTheme } from '../src/native-theme.mjs';
import { RADIUS_PRESET_NAMES, cornerSmoothing, radiusScale } from '../src/radius.mjs';

// A minimal capture: the theme emitters only need the radius tokens to place the preset overrides.
const captured = (() => {
  const tokens = ['radius-none', 'radius-inner', 'radius-item', 'radius-element', 'radius-container', 'radius-page', 'radius-shell', 'radius-full']
    .map((name) => ({ name: name.replace(/-(\w)/g, (_, c) => c.toUpperCase()), type: 'dimension', fontSize: false, value: '0px' }));
  tokens.push({ name: 'cornerSmoothing', type: 'number', fontSize: false, value: 0.6 });
  return { dark: tokens, light: tokens };
})();
const swift = swiftTheme(captured);
const kotlin = kotlinTheme(captured);
const steps = ['inner', 'item', 'element', 'container', 'page', 'shell'];
const px = (value) => Number.parseFloat(value);

test('the preset names are the web radius-base presets, in order', () => {
  assert.deepEqual(RADIUS_PRESET_NAMES, ['sharp', 'default', 'round', 'pill']);
  assert.match(swift, /public enum WerewolfRadius: CaseIterable \{\n    case sharp\n    case `default`\n    case round\n    case pill\n\}/);
  assert.match(kotlin, /enum class WerewolfRadius\(/);
  for (const name of ['Sharp', 'Default', 'Round', 'Pill']) assert.match(kotlin, new RegExp(`\\n    ${name}\\(`));
});

test('every preset carries the web radius steps and corner smoothing, item included', () => {
  for (const name of RADIUS_PRESET_NAMES) {
    const scale = radiusScale(name);
    for (const step of steps) {
      const block = swift.slice(swift.indexOf(`    var ${step}: CGFloat {`));
      assert.match(block.slice(0, block.indexOf('\n    }')), new RegExp(`case \\.${name}: return ${px(scale[step])}\\n`), `swift ${name}.${step}`);
    }
    const smoothing = swift.slice(swift.indexOf('    var cornerSmoothing: Double {'));
    assert.match(smoothing, new RegExp(`case \\.${name}: return ${cornerSmoothing(name)}\\n`), `swift ${name} smoothing`);
    const pascal = name[0].toUpperCase() + name.slice(1);
    const args = [...steps.map((step) => `${px(scale[step])}.dp`), `${cornerSmoothing(name)}f`].join(', ');
    assert.ok(kotlin.includes(`    ${pascal}(${args})`), `kotlin ${pascal}(${args})`);
  }
});

test('the values match v2 proportional concentric radii: sharp and pill are circular, default and round are smoothed', () => {
  assert.deepEqual(radiusScale('sharp'), { inner: '2px', item: '2px', element: '4px', container: '6px', page: '8px', shell: '12px' });
  assert.deepEqual(radiusScale('default'), { inner: '6px', item: '14px', element: '14px', container: '20px', page: '28px', shell: '36px' });
  assert.deepEqual(radiusScale('round'), { inner: '6px', item: '18px', element: '24px', container: '24px', page: '32px', shell: '44px' });
  assert.deepEqual(radiusScale('pill'), radiusScale('round'));
  assert.deepEqual(RADIUS_PRESET_NAMES.map(cornerSmoothing), [0, 0.6, 0.6, 0]);
});

test('a preset replaces only the five steps and the smoothing; none and full stay the seed values', () => {
  assert.match(swift, /\n        radiusNone = isDark \? WerewolfDark\.radiusNone : WerewolfLight\.radiusNone\n/);
  assert.match(swift, /\n        radiusFull = isDark \? WerewolfDark\.radiusFull : WerewolfLight\.radiusFull\n/);
  for (const step of steps) {
    const prop = `radius${step[0].toUpperCase()}${step.slice(1)}`;
    assert.ok(swift.includes(`        ${prop} = radius?.${step} ?? (isDark ? WerewolfDark.${prop} : WerewolfLight.${prop})`), `swift ${prop}`);
    assert.ok(kotlin.includes(`    val ${prop}: Dp = radius?.${step} ?: if (isDark) WerewolfDark.${prop} else WerewolfLight.${prop}`), `kotlin ${prop}`);
  }
  assert.ok(swift.includes('        cornerSmoothing = radius?.cornerSmoothing ?? (isDark ? WerewolfDark.cornerSmoothing : WerewolfLight.cornerSmoothing)'));
  assert.ok(kotlin.includes('    val cornerSmoothing: Float = radius?.cornerSmoothing ?: if (isDark) WerewolfDark.cornerSmoothing else WerewolfLight.cornerSmoothing'));
});

test('the tokens stay value types with no public initializer and no copy: the runtime root builds a preset theme', () => {
  assert.match(swift, /\n    init\(isDark: Bool, radius: WerewolfRadius\? = nil\) \{/);
  assert.doesNotMatch(swift, /public init\(isDark|func with\(|func copy\(/);
  assert.match(swift, /public static let dark = WerewolfTokens\(isDark: true\)\n    public static let light = WerewolfTokens\(isDark: false\)/);
  assert.match(kotlin, /class WerewolfTokens internal constructor\(val isDark: Boolean, radius: WerewolfRadius\? = null\)/);
  assert.doesNotMatch(kotlin, /data class WerewolfTokens|fun copy\(|fun with\(/);
});
