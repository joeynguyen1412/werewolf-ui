import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { behaviorKeys } from '../src/native/mapping/behaviors.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const iconProbe = (glyph) => ({
  name: 'probe',
  props: { on: { type: 'boolean', default: false, description: 'Shows the icon.' } },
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
      mark: { color: 'color-icon-secondary', width: 'size-icon-md', height: 'size-icon-md' },
    },
  },
  native: { status: { ios: 'draft', android: 'draft' } },
});

test('the spec schema includes the check-double glyph and preserves the closed behavior keys', () => {
  const node = schema.$defs.structureNode;
  assert.ok(node.properties.glyph.enum.includes('check-double'));
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
});

test('check-double glyph exists in core and consumer WerewolfIcons on both platforms', () => {
  const swiftCore = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const swiftConsumer = readFileSync(new URL('../../cli/consumers/native/ios/Sources/Generated/Runtime/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlinCore = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  const kotlinConsumer = readFileSync(new URL('../../cli/consumers/native/android/src/main/kotlin/dev/werewolfui/runtime/WerewolfIcons.kt', import.meta.url), 'utf8');

  assert.equal(swiftCore, swiftConsumer);
  assert.equal(kotlinCore, kotlinConsumer);

  assert.match(swiftCore, /public var checkDouble: Image/);
  assert.ok(swiftCore.includes('checkDouble: Image = WerewolfTablerGlyph.image([[CGPoint(x: 7, y: 12), CGPoint(x: 12, y: 17), CGPoint(x: 22, y: 7)], [CGPoint(x: 2, y: 12), CGPoint(x: 7, y: 17)], [CGPoint(x: 12, y: 12), CGPoint(x: 17, y: 7)]])'));
  assert.match(kotlinCore, /val checkDouble: ImageVector by lazy/);
  assert.match(kotlinCore, /val checkDouble: ImageVector = WerewolfIconDefaults\.checkDouble/);
});

test('check-double icon node passes native checks and emits WerewolfIcons references on SwiftUI and Compose', () => {
  const spec = iconProbe('check-double');
  assert.doesNotThrow(() => checkNativeSpec(spec, options));
  const swiftOut = emitSwift(resolveSpec(spec, options), { version: VERSION }).content;
  assert.match(swiftOut, /werewolfIcons\.checkDouble/);
  const kotlinOut = emitKotlin(resolveSpec(spec, options), { version: VERSION });
  assert.deepEqual(kotlinOut.warnings, []);
  assert.match(kotlinOut.content, /LocalWerewolfIcons\.current\.checkDouble/);
});
