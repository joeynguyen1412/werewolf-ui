import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../src/build.mjs';

// One size set for every screen; touch (pointer: coarse) bumps it. See DESIGN.md 9.
const TOUCH = { '--size-element-md': '44px', '--size-element-lg': '48px', '--size-target-min': '44px', '--font-size-input': '16px' };
const COARSE = '@media (pointer: coarse)';

async function buildWith(density) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-touch-'));
  const seedPath = path.join(dir, 'seed.json');
  fs.writeFileSync(seedPath, JSON.stringify({ seed: {
    accent: { $value: '#111111' }, 'gray-tint': { $value: 0 },
    'radius-base': { $value: '8px' }, density: { $value: density } } }));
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

for (const density of ['compact', 'default', 'comfortable']) {
  test(`touch sizes in werewolf.css, both themes, density ${density}`, async () => {
    const read = await buildWith(density);
    const css = read('werewolf.css');
    for (const theme of ['dark', 'light']) {
      for (const [n, v] of Object.entries(TOUCH)) {
        assert.equal(resolve(css, n, { theme, coarse: true }), v, `${theme} touch: ${n}`);
      }
      assert.ok(parseFloat(resolve(css, '--font-size-input', { theme, coarse: true })) >= 16, `${theme}: input text below 16px on touch`);
    }
    // Fine pointer keeps the density scale.
    const md = { compact: '32px', default: '36px', comfortable: '40px' }[density];
    assert.equal(resolve(css, '--size-element-md', { theme: 'light', coarse: false }), md);
    // Theme blocks must not declare any size or font token, or they would undo the touch block. Only colors and
    // shadows (which differ per mode) live there.
    for (const b of blocks(css).filter((x) => !x.media && x.selector !== ':root')) {
      for (const n of b.decls.keys()) assert.ok(/^--(color|shadow)-/.test(n), `${b.selector} declares ${n}`);
    }
    // The touch block is the last block in the file.
    assert.equal(blocks(css).at(-1).media, COARSE);
  });
}

test('standalone dark.css and light.css carry the touch block with their own selector', async () => {
  const read = await buildWith('compact');
  for (const theme of ['dark', 'light']) {
    const css = read(`${theme}.css`);
    for (const [n, v] of Object.entries(TOUCH)) assert.equal(resolve(css, n, { theme, coarse: true }), v, `${theme}.css: ${n}`);
    assert.equal(blocks(css).at(-1).media, COARSE);
  }
});

test('werewolf.css declares every token from dark.css and light.css with the same value', async () => {
  const read = await buildWith('default');
  const css = read('werewolf.css');
  for (const theme of ['dark', 'light']) {
    const own = blocks(read(`${theme}.css`)).find((b) => !b.media).decls;
    assert.ok(own.size > 100, `${theme}.css parsed too few tokens (${own.size})`);
    for (const [n, v] of own) {
      assert.equal(resolve(css, n, { theme, coarse: false }), v, `werewolf.css ${theme}: ${n}`);
    }
  }
});
