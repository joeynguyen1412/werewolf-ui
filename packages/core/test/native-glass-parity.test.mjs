import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { GLASS_DROP } from '@werewolf-ui/tokens/tailwind';

const runtime = new URL('../src/native/runtime/', import.meta.url);
const golden = new URL('./golden/', import.meta.url);
const read = (base, file) => fs.readFile(new URL(file, base), 'utf8');

// The web's material-chrome drop and the native glass drop are one set of numbers. SwiftUI's shadow radius is half the
// CSS blur; Compose's Shadow radius is the blur.
test('native glass draws the web glass drop', async () => {
  const swift = await read(runtime, 'ios/WerewolfModifiers.swift');
  const kotlin = await read(runtime, 'android/WerewolfModifiers.kt');
  assert.ok(swift.includes(`color: Color.black.opacity(isDark ? (control ? ${GLASS_DROP.darkControl} : 0) : ${GLASS_DROP.light}),`), 'iOS drop alpha');
  assert.ok(swift.includes(`radius: ${GLASS_DROP.blur / 2},`), 'iOS drop blur');
  assert.match(swift, new RegExp(`radius: ${GLASS_DROP.blur / 2},\\s*x: 0,\\s*y: ${GLASS_DROP.y}\\b`), 'iOS drop offset');
  assert.ok(kotlin.includes(`val dropAlpha = if (isDark) (if (control) ${GLASS_DROP.darkControl}f else 0f) else ${GLASS_DROP.light}f`), 'Android drop alpha');
  assert.ok(kotlin.includes(`radius = ${GLASS_DROP.blur}.dp,`), 'Android drop blur');
  assert.ok(kotlin.includes(`offset = DpOffset(0.dp, ${GLASS_DROP.y}.dp),`), 'Android drop offset');
});

test('only a glass control keeps the dark drop: Button asks for it, BottomNav, Card and the Carousel pill do not', async () => {
  for (const [dir, ext, asks] of [['ios', 'swift', 'control: true'], ['android', 'kt', 'control = true']]) {
    assert.ok((await read(golden, `${dir}/WerewolfButton.${ext}`)).includes(asks), `${dir} Button`);
    for (const name of ['BottomNav', 'Card', 'Carousel']) {
      const source = await read(golden, `${dir}/Werewolf${name}.${ext}`);
      assert.ok(source.includes('werewolfGlass') && !source.includes(asks), `${dir} ${name}`);
    }
  }
});
