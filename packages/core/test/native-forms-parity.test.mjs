import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const golden = new URL('./golden/', import.meta.url);
const read = file => fs.readFile(new URL(file, golden), 'utf8');

// The web draws a field's focus halo and glow as box-shadow, which overflow-hidden never clips. Natively the clip that
// keeps step buttons and addons inside the corners must come before the halo: SwiftUI clips what it wraps, and Compose
// draws every modifier after `clip` inside the clip.
test('a clipping field keeps its focus halo outside the clip on iOS and Android', async () => {
  for (const [name, part] of [['Input', 'group'], ['NumberInput', 'root'], ['Counter', 'root']]) {
    const swift = await read(`ios/Werewolf${name}.swift`);
    const ring = swift.indexOf(`.werewolfFocusRing(${part}RingColor, in: ${part}Shape)`);
    const clip = swift.indexOf(`.clipShape(${part}Shape)`);
    assert.ok(ring > 0 && clip > 0 && clip < ring, `iOS ${name}: clip before the halo`);
    const kotlin = await read(`android/Werewolf${name}.kt`);
    const kRing = kotlin.indexOf(`${part}RingColor,\n`);
    const kClip = kotlin.indexOf(`.clip(${part}Shape)`);
    assert.ok(kRing > 0 && kClip > 0 && kRing < kClip, `Android ${name}: halo before the clip`);
  }
});
