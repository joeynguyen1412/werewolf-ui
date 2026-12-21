import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = ({ glyph = 'check', bindings } = {}) => ({
  name: 'probe',
  props: { on: { type: 'boolean', default: false, description: 'Shows the mark.' } },
  states: ['default'],
  a11y: { role: 'generic' },
  structure: {
    root: {
      kind: 'box',
      axis: 'overlay',
      children: [{ part: 'mark', kind: 'icon', glyph, when: 'on' }],
    },
  },
  tokens: {
    base: {
      mark: bindings ?? { color: 'color-icon-on-accent', width: 'spacing-lg', height: 'spacing-lg' },
    },
  },
  native: { status: { ios: 'draft', android: 'draft' } },
});

test('the spec schema accepts an icon node with a closed glyph and requires the glyph', () => {
  const node = schema.$defs.structureNode;
  assert.ok(node.properties.kind.enum.includes('icon'));
  assert.deepEqual(node.properties.glyph, { enum: ['check', 'check-double', 'minus', 'plus', 'x', 'chevron-end', 'chevron-down', 'chevron-up', 'arrow-up', 'arrow-down', 'alert-triangle', 'alert-circle', 'info-circle', 'circle-check', 'circle-check-filled', 'circle-dashed', 'copy', 'calendar', 'clock'] });
  const rule = node.allOf.find((entry) => entry.if?.properties?.kind?.const === 'icon');
  assert.deepEqual(rule?.then?.required, ['glyph']);
});

test('an icon node draws the replaceable WerewolfIcons glyph on SwiftUI', () => {
  const swift = emitSwift(resolveSpec(probe(), options), { version: VERSION }).content;
  assert.match(swift, /@Environment\(\\\.werewolfIcons\) private var werewolfIcons/);
  assert.match(swift, /if on \{\n\s+werewolfIcons\.check\n\s+\.resizable\(\)\n\s+\.scaledToFit\(\)\n\s+\.frame\(width: [^\n]+, height: [^\n]+\)\n\s+\.foregroundStyle\([^\n]+\)\n\s+\.accessibilityHidden\(true\)/);
});

test('an icon node draws the replaceable WerewolfIcons glyph on Compose', () => {
  const kotlin = emitKotlin(resolveSpec(probe({ glyph: 'minus' }), options), { version: VERSION });
  assert.deepEqual(kotlin.warnings, []);
  assert.match(kotlin.content, /imageVector = LocalWerewolfIcons\.current\.minus/);
  assert.match(kotlin.content, /contentDescription = null/);
  assert.match(kotlin.content, /colorFilter = ColorFilter\.tint\(/);
  assert.match(kotlin.content, /import androidx\.compose\.foundation\.Image/);
  assert.match(kotlin.content, /import dev\.werewolfui\.runtime\.LocalWerewolfIcons/);
});

test('an icon node without width, height or color bindings is unsupported on both platforms', () => {
  const ir = resolveSpec(probe({ bindings: { color: 'color-icon-on-accent' } }), options);
  assert.throws(() => emitSwift(ir, { version: VERSION }), /an icon needs width, height and color bindings/);
  const kotlin = emitKotlin(ir, { version: VERSION });
  assert.deepEqual(kotlin.warnings, ['mark kind icon needs width, height and color bindings']);
  assert.doesNotMatch(kotlin.content, /LocalWerewolfIcons\.current/);
});

test('the icon runtime has a minus glyph on both platforms', () => {
  const swift = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlin = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  assert.match(swift, /public var minus: Image/);
  assert.ok(swift.includes('minus: Image = WerewolfTablerGlyph.image('));
  assert.match(kotlin, /val minus: ImageVector/);
  assert.match(kotlin, /val LocalWerewolfIcons/);
});

test('the arrow glyphs draw as SwiftUI symbols and as stroked vectors on Compose', () => {
  const swift = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlin = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  for (const [name, symbol] of [['arrowUp', 'arrow.up'], ['arrowDown', 'arrow.down']]) {
    assert.match(swift, new RegExp(`public var ${name}: Image`));
    assert.ok(swift.includes(`Image(systemName: "${symbol}")`), symbol);
    assert.match(kotlin, new RegExp(`val ${name}: ImageVector by lazy`));
    assert.match(kotlin, new RegExp(`val ${name}: ImageVector = WerewolfIconDefaults\\.${name}`));
  }
  const swiftOut = emitSwift(resolveSpec(probe({ glyph: 'arrow-up' }), options), { version: VERSION }).content;
  assert.match(swiftOut, /werewolfIcons\.arrowUp/);
  const kotlinOut = emitKotlin(resolveSpec(probe({ glyph: 'arrow-down' }), options), { version: VERSION });
  assert.match(kotlinOut.content, /imageVector = LocalWerewolfIcons\.current\.arrowDown/);
});

test('the alert-triangle glyph draws as a stroked outline glyph on SwiftUI and Compose', () => {
  const swift = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlin = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  assert.match(swift, /public var alertTriangle: Image/);
  assert.ok(swift.includes('alertTriangle: Image = WerewolfTablerGlyph.alertTriangle'));
  assert.match(kotlin, /val alertTriangle: ImageVector by lazy/);
  assert.match(kotlin, /val alertTriangle: ImageVector = WerewolfIconDefaults\.alertTriangle/);
  const swiftOut = emitSwift(resolveSpec(probe({ glyph: 'alert-triangle' }), options), { version: VERSION }).content;
  assert.match(swiftOut, /werewolfIcons\.alertTriangle/);
  const kotlinOut = emitKotlin(resolveSpec(probe({ glyph: 'alert-triangle' }), options), { version: VERSION });
  assert.match(kotlinOut.content, /imageVector = LocalWerewolfIcons\.current\.alertTriangle/);
});

test('the circle-dashed glyph draws as a SwiftUI symbol and as a stroked vector on Compose', () => {
  const swift = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlin = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  assert.match(swift, /public var circleDashed: Image/);
  assert.ok(swift.includes('Image(systemName: "circle.dashed")'));
  assert.match(kotlin, /val circleDashed: ImageVector by lazy/);
  assert.match(kotlin, /val circleDashed: ImageVector = WerewolfIconDefaults\.circleDashed/);
  const swiftOut = emitSwift(resolveSpec(probe({ glyph: 'circle-dashed' }), options), { version: VERSION }).content;
  assert.match(swiftOut, /werewolfIcons\.circleDashed/);
  const kotlinOut = emitKotlin(resolveSpec(probe({ glyph: 'circle-dashed' }), options), { version: VERSION });
  assert.match(kotlinOut.content, /imageVector = LocalWerewolfIcons\.current\.circleDashed/);
});
