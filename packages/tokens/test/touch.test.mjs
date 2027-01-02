import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../src/build.mjs';
import { formatSeedDocument } from '../src/seed.mjs';

// One size set for every screen; touch (pointer: coarse) moves md, lg and xl up the ladder. See DESIGN.md 9.
const MOUSE = { '--size-element-sm': '28px', '--size-element-md': '32px', '--size-element-lg': '36px', '--size-element-xl': '44px', '--size-target-min': '24px', '--font-size-input': '14px' };
const TOUCH = { '--size-element-md': '36px', '--size-element-lg': '44px', '--size-element-xl': '48px', '--size-target-min': '44px', '--font-size-input': '16px' };
const COARSE = '@media (pointer: coarse)';

async function buildWith(extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-touch-'));
  const seedPath = path.join(dir, 'seed.json');
  const doc = formatSeedDocument({ accent: '#111111', 'gray-tint': 0, 'radius-base': '8px' });
  doc.seed = { ...doc.seed, ...extra };
  fs.writeFileSync(seedPath, JSON.stringify(doc));
  await build({ seedPath, out: path.join(dir, 'out') });
  return (f) => fs.readFileSync(path.join(dir, 'out/web', f), 'utf8');
}

// Split a stylesheet into top-level blocks: [{ media, selector, decls: Map }].
function blocks(css) {
  const out = [];
  const re = /(@media[^{]+)\{\s*([^{]+)\{([^}]*)\}\s*\}|([^{}@/\s][^{}]*)\{([^}]*)\}/g;
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(re)) {
    const [media, selector, body] = m[1] ? [m[1].trim(), m[2].trim(), m[3]] : [null, m[4].trim(), m[5]];
    out.push({ media, selector, decls: new Map([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, n, v]) => [n, v.trim()])) });
  }
  return out;
}

// Value an element gets for `name`, given the selectors that match it, with or without touch.
// Custom properties inherit, so a theme element that does not declare the token gets :root's value.
function resolve(css, name, { theme, coarse }) {
  const own = theme === 'light' ? ['[data-theme="light"]'] : [':root, [data-theme="dark"]'];
  const rootSel = [':root', ':root, [data-theme="dark"]'];
  let rootVal, ownVal;
  for (const b of blocks(css)) {
    if (b.media && !(coarse && b.media === COARSE)) continue;
    if (!b.decls.has(name)) continue;
    if (rootSel.includes(b.selector)) rootVal = b.decls.get(name);
    if (own.includes(b.selector) || (theme === 'dark' && rootSel.includes(b.selector))) ownVal = b.decls.get(name);
  }
  return ownVal ?? rootVal;
}

test('touch sizes in werewolf.css, both themes', async () => {
  const read = await buildWith();
  const css = read('werewolf.css');
  for (const theme of ['dark', 'light']) {
    for (const [n, v] of Object.entries(MOUSE)) {
      assert.equal(resolve(css, n, { theme, coarse: false }), v, `${theme} mouse: ${n}`);
    }
    for (const [n, v] of Object.entries(TOUCH)) {
      assert.equal(resolve(css, n, { theme, coarse: true }), v, `${theme} touch: ${n}`);
    }
    // sm keeps its look on touch; its hit area grows through size-target-min.
    assert.equal(resolve(css, '--size-element-sm', { theme, coarse: true }), '28px', `${theme} touch: sm`);
    // md, lg and xl stay three distinct heights on touch, in ladder order.
    const steps = ['md', 'lg', 'xl'].map((s) => parseFloat(resolve(css, `--size-element-${s}`, { theme, coarse: true })));
    assert.ok(steps[0] < steps[1] && steps[1] < steps[2], `${theme}: touch steps collapse ${steps}`);
    assert.ok(parseFloat(resolve(css, '--font-size-input', { theme, coarse: true })) >= 16, `${theme}: input text below 16px on touch`);
  }
  // Theme blocks must not declare any size or font token, or they would undo the touch block. Only colors and
  // shadows (which differ per mode) live there.
  for (const b of blocks(css).filter((x) => !x.media && x.selector !== ':root')) {
    for (const n of b.decls.keys()) assert.ok(/^--(color|shadow)-/.test(n), `${b.selector} declares ${n}`);
  }
  // The touch block is the last block in the file.
  assert.equal(blocks(css).at(-1).media, COARSE);
});

test('inline sizes are 16, 20 and 24px in both themes, shared and unchanged on touch', async () => {
  const read = await buildWith();
  const inline = { '--size-inline-xs': '16px', '--size-inline-sm': '20px', '--size-inline-md': '24px' };
  const css = read('werewolf.css');
  for (const theme of ['dark', 'light']) {
    for (const [n, v] of Object.entries(inline)) {
      assert.equal(resolve(css, n, { theme, coarse: false }), v, `${theme} mouse: ${n}`);
      assert.equal(resolve(css, n, { theme, coarse: true }), v, `${theme} touch: ${n}`);
    }
  }
  const coarse = blocks(css).filter((b) => b.media === COARSE);
  for (const b of coarse) for (const n of Object.keys(inline)) assert.ok(!b.decls.has(n), `touch block re-declares ${n}`);
  const shared = blocks(css).find((b) => b.selector === ':root');
  for (const n of Object.keys(inline)) assert.ok(shared.decls.has(n), `:root misses ${n}`);
  for (const [mode, Mode] of [['dark', 'Dark'], ['light', 'Light']]) {
    for (const [name, px] of [['sizeInlineXs', 16], ['sizeInlineSm', 20], ['sizeInlineMd', 24]]) {
      assert.ok(read(`../ios/Werewolf${Mode}.swift`).includes(`    public static let ${name}: CGFloat = ${px}\n`), `${mode} swift ${name}`);
      assert.ok(read(`../android/Werewolf${Mode}.kt`).includes(`    val ${name} = ${px}.dp\n`), `${mode} kotlin ${name}`);
    }
  }
});

test('icon sizes are 12, 16 and 20px in both themes, shared and unchanged on touch', async () => {
  const read = await buildWith();
  const icon = { '--size-icon-sm': '12px', '--size-icon-md': '16px', '--size-icon-lg': '20px' };
  const css = read('werewolf.css');
  for (const theme of ['dark', 'light']) {
    for (const [n, v] of Object.entries(icon)) {
      assert.equal(resolve(css, n, { theme, coarse: false }), v, `${theme} mouse: ${n}`);
      assert.equal(resolve(css, n, { theme, coarse: true }), v, `${theme} touch: ${n}`);
    }
  }
  for (const b of blocks(css).filter((x) => x.media === COARSE)) for (const n of Object.keys(icon)) assert.ok(!b.decls.has(n), `touch block re-declares ${n}`);
  const shared = blocks(css).find((b) => b.selector === ':root');
  for (const n of Object.keys(icon)) assert.ok(shared.decls.has(n), `:root misses ${n}`);
  for (const [mode, Mode] of [['dark', 'Dark'], ['light', 'Light']]) {
    for (const [name, px] of [['sizeIconSm', 12], ['sizeIconMd', 16], ['sizeIconLg', 20]]) {
      assert.ok(read(`../ios/Werewolf${Mode}.swift`).includes(`    public static let ${name}: CGFloat = ${px}\n`), `${mode} swift ${name}`);
      assert.ok(read(`../android/Werewolf${Mode}.kt`).includes(`    val ${name} = ${px}.dp\n`), `${mode} kotlin ${name}`);
    }
  }
});

test('a seed with density fails the build with a pointer to the size prop', async () => {
  await assert.rejects(buildWith({ density: { $value: 'compact' } }), /seed\.density was removed/);
});

test('standalone dark.css and light.css carry the touch block with their own selector', async () => {
  const read = await buildWith();
  for (const theme of ['dark', 'light']) {
    const css = read(`${theme}.css`);
    for (const [n, v] of Object.entries(TOUCH)) assert.equal(resolve(css, n, { theme, coarse: true }), v, `${theme}.css: ${n}`);
    assert.equal(blocks(css).at(-1).media, COARSE);
  }
});

test('werewolf.css declares every token from dark.css and light.css with the same value', async () => {
  const read = await buildWith();
  const css = read('werewolf.css');
  for (const theme of ['dark', 'light']) {
    const own = blocks(read(`${theme}.css`)).find((b) => !b.media).decls;
    assert.ok(own.size > 100, `${theme}.css parsed too few tokens (${own.size})`);
    for (const [n, v] of own) {
      assert.equal(resolve(css, n, { theme, coarse: false }), v, `werewolf.css ${theme}: ${n}`);
    }
  }
});
