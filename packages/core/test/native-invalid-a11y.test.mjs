import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const runtime = (path) => readFileSync(new URL(`../src/native/runtime/${path}`, import.meta.url), 'utf8');
const emitted = manifest.items
  .filter((item) => item.spec?.native)
  .map((item) => {
    const ir = resolveSpec(item.spec, options);
    return { name: item.name, kotlin: emitKotlin(ir, { version: VERSION }).content, swift: emitSwift(ir, { version: VERSION }).content };
  });

test('android: every composable that keeps `invalid` reports it to TalkBack', () => {
  const missing = [];
  for (const { name, kotlin } of emitted) {
    if (!/\binvalid: Boolean\b/.test(kotlin)) continue;
    const delegated = /\binvalid = invalid,/.test(kotlin) && !/\.werewolfInvalid\(/.test(kotlin);
    if (delegated) continue;
    if (!/\.werewolfInvalid\((?:effective)?[iI]nvalid\)/.test(kotlin)) missing.push(name);
    else assert.match(kotlin, /^import dev\.werewolfui\.runtime\.werewolfInvalid$/m, name);
  }
  assert.deepEqual(missing, []);
});

test('android: text fields carry the error on the field, other controls on their root', () => {
  const byName = new Map(emitted.map((entry) => [entry.name, entry.kotlin]));
  assert.match(byName.get('input'), /modifier = Modifier\n\s+\.werewolfInvalid\(invalid\)/);
  assert.match(byName.get('number-input'), /modifier = Modifier\n\s+\.werewolfInvalid\(effectiveInvalid\)/);
  assert.match(byName.get('checkbox'), /@Suppress\("NAME_SHADOWING"\) val modifier = modifier\.werewolfInvalid\(invalid\)/);
  assert.match(byName.get('select'), /private fun WerewolfSelectTrigger\([\s\S]*?\) \{\n {4}@Suppress\("NAME_SHADOWING"\) val modifier = modifier\.werewolfInvalid\(invalid\)/);
  assert.match(runtime('android/WerewolfTokenizerRuntime.kt'), /modifier = Modifier\n\s+\.werewolfInvalid\(invalid\)/);
  assert.match(runtime('android/WerewolfColorPickerRuntime.kt'), /modifier = modifier\n\s+\.werewolfInvalid\(invalid\)/);
  const modifiers = runtime('android/WerewolfModifiers.kt');
  assert.match(modifiers, /fun Modifier\.werewolfInvalid\(invalid: Boolean\): Modifier \{\n\s+if \(!invalid\) return this\n\s+val label = LocalWerewolfStrings\.current\.invalid\n\s+return this\.semantics \{ error\(label\) \}/);
});

test('ios: every public view that takes `invalid` ends its body with werewolfInvalid', () => {
  const missing = [];
  for (const { name, swift } of emitted) {
    for (const match of swift.matchAll(/^public struct (Werewolf\w*): View \{\n([\s\S]*?)\n\}$/gm)) {
      if (!/^ {4}(?:private )?let invalid: Bool$/m.test(match[2])) continue;
      const body = match[2].slice(match[2].search(/^ {4}public var body: some View \{$/m));
      const block = body.slice(0, body.indexOf('\n    }') );
      if (!/\n\s+\.werewolfInvalid\(invalid\)$/.test(block)) missing.push(`${name}:${match[1]}`);
    }
  }
  assert.deepEqual(missing, []);
  const modifiers = runtime('ios/WerewolfModifiers.swift');
  assert.match(modifiers, /AccessibilityCustomContentKey\(Text\(strings\.invalid\), id: "werewolf\.invalid"\),\n\s+invalid \? Text\(strings\.invalid\) : nil,\n\s+importance: \.high/);
});
