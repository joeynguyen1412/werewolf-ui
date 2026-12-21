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

const kindProbe = (kind) => ({
  name: 'probe',
  props: {},
  states: ['default'],
  a11y: { role: 'generic' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'vertical',
      children: [{ part: 'leaf', kind }],
    },
  },
  tokens: {
    base: {
      root: { color: 'color-text-primary' },
    },
  },
  native: { status: { ios: 'draft', android: 'draft' } },
});

test('the spec schema includes calendar and wheel kinds and calendar and clock glyphs', () => {
  const node = schema.$defs.structureNode;
  assert.ok(node.properties.kind.enum.includes('calendar'));
  assert.ok(node.properties.kind.enum.includes('wheel'));
  assert.ok(node.properties.glyph.enum.includes('calendar'));
  assert.ok(node.properties.glyph.enum.includes('clock'));
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
});

test('calendar and clock glyphs exist in core and consumer WerewolfIcons on both platforms', () => {
  const swiftCore = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const swiftConsumer = readFileSync(new URL('../../cli/consumers/native/ios/Sources/Generated/Runtime/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlinCore = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  const kotlinConsumer = readFileSync(new URL('../../cli/consumers/native/android/src/main/kotlin/dev/werewolfui/runtime/WerewolfIcons.kt', import.meta.url), 'utf8');

  assert.equal(swiftCore, swiftConsumer);
  assert.equal(kotlinCore, kotlinConsumer);

  assert.ok(swiftCore.includes('calendar: Image = Image(systemName: "calendar")'));
  assert.ok(swiftCore.includes('clock: Image = WerewolfTablerGlyph.image([[CGPoint(x: 12, y: 7), CGPoint(x: 12, y: 12), CGPoint(x: 15, y: 15)]], circled: true)'));
  for (const name of ['calendar', 'clock']) {
    assert.match(swiftCore, new RegExp(`public var ${name}: Image`));
    assert.match(kotlinCore, new RegExp(`val ${name}: ImageVector by lazy`));
    assert.match(kotlinCore, new RegExp(`val ${name}: ImageVector = WerewolfIconDefaults\\.${name}`));
  }
});

test('calendar and clock icon nodes emit WerewolfIcons references on SwiftUI and Compose', () => {
  for (const glyph of ['calendar', 'clock']) {
    const swiftOut = emitSwift(resolveSpec(iconProbe(glyph), options), { version: VERSION }).content;
    assert.match(swiftOut, new RegExp(`werewolfIcons\\.${glyph}`));
    const kotlinOut = emitKotlin(resolveSpec(iconProbe(glyph), options), { version: VERSION });
    assert.deepEqual(kotlinOut.warnings, []);
    assert.match(kotlinOut.content, new RegExp(`LocalWerewolfIcons\\.current\\.${glyph}`));
  }
});

test('specs with calendar or wheel leaf kinds pass native spec checks', () => {
  for (const kind of ['calendar', 'wheel']) {
    assert.doesNotThrow(() => checkNativeSpec(kindProbe(kind), options));
  }
});
