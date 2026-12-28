import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { behaviorKeys } from '../src/native/mapping/behaviors.mjs';
import { evaluate, propertyBlocks } from './helpers/native-source.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const spec = manifest.items.find((item) => item.name === 'switch').spec;
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const SIZES = ['md', 'lg', 'xl'];
const STATES = ['default', 'checked', 'disabled', 'focus-visible'];

function irFor() {
  return resolveSpec(spec, options);
}

function binding(ir, size, state, part, property) {
  const found = ir.combinations.find((row) => row.size === size && row.state === state).bindings
    .filter((item) => item.part === part && item.property === property);
  return found.at(-1);
}

test('behavior keys are the closed vocabulary in the spec schema', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
});

test('switch geometry numbers are on the IR and the offset role is offset', () => {
  const ir = irFor();
  assert.deepEqual(ir.behavior, spec.behavior);
  assert.deepEqual(SIZES.map((size) => binding(ir, size, 'default', 'root', 'height').value), [20, 24, 26]);
  assert.deepEqual(SIZES.map((size) => binding(ir, size, 'checked', 'root', 'height').value), [20, 24, 26]);
  for (const size of SIZES) {
    const thumb = binding(ir, size, 'default', 'thumb', 'height');
    const width = binding(ir, size, 'default', 'thumb', 'width');
    const rest = binding(ir, size, 'default', 'thumb', 'offset-inline-start');
    const checked = binding(ir, size, 'checked', 'thumb', 'offset-inline-start');
    assert.equal(thumb.expr, spec.tokens.base.thumb.height.expr);
    assert.equal(width.value, thumb.value);
    assert.equal(rest.value + checked.value + width.value, binding(ir, size, 'default', 'root', 'width').value);
    assert.equal(rest.role, 'offset');
    assert.equal(checked.role, 'offset');
    assert.equal(typeof rest.value, 'number');
    assert.equal(typeof checked.value, 'number');
    assert.ok(checked.value > rest.value, `${size} moves toward the end`);
    assert.equal(rest.expr, 'border-width + spacing-xs / 2');
  }
  assert.deepEqual(SIZES.map((size) => binding(ir, size, 'default', 'thumb', 'height').value), [14, 18, 20]);
  assert.deepEqual(SIZES.map((size) => binding(ir, size, 'default', 'thumb', 'offset-inline-start').value), [3, 3, 3]);
  assert.deepEqual(SIZES.map((size) => binding(ir, size, 'checked', 'thumb', 'offset-inline-start').value), [19, 23, 25]);
});

test('swift: toggle has a binding form, a checked form and an uncontrolled form', () => {
  const content = emitSwift(irFor(), { version: VERSION }).content;
  assert.match(content, /isOn: Binding<Bool>/);
  assert.match(content, /checked: Bool,\n\s+onCheckedChange: @escaping \(Bool\) -> Void/);
  assert.match(content, /defaultChecked: Bool = false/);
  assert.match(content, /@State private var storedChecked: Bool/);
  assert.match(content, /Toggle\(isOn: toggleBinding\)/);
  assert.match(content, /\.accessibilityAddTraits\(\.isToggle\)/);
  assert.match(content, /if #available\(iOS 17\.0, \*\)/);
  assert.match(content, /\.accessibilityValue\(Text\(resolvedChecked \? strings\.on : strings\.off\)\)/);
  assert.match(content, /\.werewolfHitArea\(\)/);
  assert.match(content, /frame\(width: \$1, alignment: \.leading\)/);
  assert.match(content, /heat: checked && isEnabled/);
  assert.match(content, /\$0\.offset\(x: \$1\)/);
  assert.doesNotMatch(content, /layoutDirection/);
  assert.match(content, /motion\.animation\(easing, duration: \$0\)/);
  assert.deepEqual(content.match(/^import .+$/gm), ['import SwiftUI']);
});

test('kotlin: toggle is controlled or remembered, and the thumb slides with reduce motion', () => {
  const file = emitKotlin(irFor(), { version: VERSION });
  assert.deepEqual(file.warnings, []);
  const content = file.content;
  assert.match(content, /fun WerewolfSwitch\(\n\s+checked: Boolean,\n\s+onCheckedChange: \(Boolean\) -> Unit,/);
  assert.match(content, /defaultChecked: Boolean = false/);
  assert.match(content, /remember \{ mutableStateOf\(defaultChecked\) \}/);
  assert.match(content, /\.toggleable\(/);
  assert.match(content, /role = Role\.Switch/);
  assert.match(content, /\.werewolfHitArea\(\)/);
  // Modifier.offset mirrors in RTL by itself, and it moves only the paint that comes after it.
  assert.doesNotMatch(content, /LayoutDirection\.Rtl/);
  assert.match(content, /\.offset\(x = animatedThumbOffsetInlineStart\)\n\s+\.werewolfShadow\(thumbBoxShadow, thumbShape\)\n\s+\.background\(animatedThumbColor, thumbShape\)/);
  assert.match(content, /animateDpAsState\(/);
  assert.match(content, /if \(reduced\) snap\(\) else tween\(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction\.toCubicBezierEasing\(\)\)/);
  assert.doesNotMatch(content, /androidx\.compose\.material/);
  for (const size of SIZES) {
    const blocks = propertyBlocks(content, 'kotlin');
    const height = evaluate(blocks.get('root.height'), { size }, 'default');
    assert.equal(height, `t.sizeElement${size[0].toUpperCase()}${size.slice(1)} / 2 + 2 * t.borderWidth`);
    assert.equal(evaluate(blocks.get('thumb.offset-inline-start'), { size }, 'default'), 't.borderWidth + t.spacingXs / 2');
    assert.equal(
      evaluate(blocks.get('thumb.offset-inline-start'), { size }, 'checked'),
      `t.sizeElement${size[0].toUpperCase()}${size.slice(1)} / 2 - t.borderWidth + t.spacingXs / 2`,
    );
    assert.equal(evaluate(blocks.get('root.background-color'), { size }, 'checked'), 't.colorAccentDeep');
    // A compound state keeps both of its parts: pressing or disabling an on switch keeps it on.
    assert.equal(evaluate(blocks.get('root.background-color'), { size }, 'checked+pressed'), 't.colorAccentDeep');
    assert.equal(
      evaluate(blocks.get('thumb.offset-inline-start'), { size }, 'checked+disabled'),
      `t.sizeElement${size[0].toUpperCase()}${size.slice(1)} / 2 - t.borderWidth + t.spacingXs / 2`,
    );
    assert.equal(evaluate(blocks.get('root.background-color'), { size }, 'disabled'), 't.colorBackgroundDisabled');
    assert.equal(evaluate(blocks.get('root.outline-color'), { size }, 'focus-visible'), 't.colorFocusRing');
    assert.equal(evaluate(blocks.get('root.background-color'), { size }, 'default'), 't.colorBackgroundTrack');
  }
});

test('an unknown behavior key is outside the closed vocabulary', () => {
  const broken = structuredClone(spec);
  broken.behavior = { spin: { prop: 'checked' } };
  const ir = resolveSpec(broken, options);
  const kotlin = emitKotlin(ir, { version: VERSION });
  assert.ok(kotlin.warnings.some((warning) => warning.includes('spin behavior is outside the closed vocabulary and is not emitted yet')));
  assert.throws(() => emitSwift(ir, { version: VERSION }), (error) => error.unsupported === true && /closed vocabulary/.test(error.message));
});

test('tip is in the closed vocabulary and has no unemitted-behavior warning', async () => {
  const { behaviorWarnings } = await import('../src/native/mapping/behaviors.mjs');
  assert.deepEqual(behaviorWarnings({ tip: { content: 'content', side: 'side', align: 'align', disabled: 'disabled' } }), []);
});

test('pulse loops the opacity of its part, timed by its duration token', () => {
  const pulsed = structuredClone(spec);
  pulsed.behavior = { ...pulsed.behavior, pulse: { part: 'root', duration: 'duration-loop' } };
  assert.ok(behaviorKeys.includes('pulse'));
  const ir = resolveSpec(pulsed, options);
  assert.deepEqual(ir.behavior.pulse, { part: 'root', duration: 'duration-loop' });
  const kotlin = emitKotlin(ir, { version: VERSION });
  assert.deepEqual(kotlin.warnings, []);
  assert.match(kotlin.content, /\.werewolfPulse\(t\.durationLoopMs\)/);
  const swift = emitSwift(ir, { version: VERSION });
  assert.match(swift.content, /\.werewolfPulse\(duration: t\.durationLoop\)/);
});
