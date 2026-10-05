#!/usr/bin/env node
// The accent and density pickers in the docs header must show exactly what the token build would produce, so each
// variant runs the real build with one seed value changed and keeps only the custom properties that differ from the
// default build. The docs never re-implement the color math.
// Usage: node scripts/build-theme-variants.mjs [--out file]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '@werewolf-ui/tokens/build';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

export const ACCENTS = {
  mono: '#111111',
  blue: '#2563eb',
  purple: '#7c3aed',
  green: '#16a34a',
  orange: '#ea580c',
  pink: '#e652a3',
};
export const DENSITIES = ['compact', 'default', 'comfortable'];

// Blocks of tailwind.css that hold values (not the @theme mappings), and the selector each
// override is emitted under. `html` raises specificity above the base blocks. Theme overrides also match nested
// [data-theme] elements, so dark and light panels inside the page follow the picked accent too.
const BLOCKS = [
  { find: /^:root \{$/m, emit: 'html:root' },
  { find: /^:root, \[data-theme="dark"\] \{$/m, emit: 'html[data-theme="dark"],html [data-theme="dark"]' },
  { find: /^\[data-theme="light"\] \{$/m, emit: 'html[data-theme="light"],html [data-theme="light"]' },
  { find: /^ {2}:root \{$/m, emit: 'html:root', media: '(pointer: coarse)' },
];

/** @returns {Record<string, Record<string, string>>} block emit key -> custom property -> value */
export function parseBlocks(css) {
  const out = {};
  for (const b of BLOCKS) {
    const m = b.find.exec(css);
    if (!m) throw new Error(`token CSS block not found: ${b.find}`);
    const body = css.slice(m.index + m[0].length, css.indexOf('}', m.index));
    const vars = {};
    for (const [, name, value] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) vars[name] = value.trim();
    out[key(b)] = vars;
  }
  return out;
}

const key = (b) => (b.media ? `@media ${b.media} ${b.emit}` : b.emit);

async function buildCss(seedChange) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-variant-'));
  const seed = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/seed.json'), 'utf8'));
  for (const [k, v] of Object.entries(seedChange)) seed.seed[k].$value = v;
  fs.writeFileSync(path.join(dir, 'seed.json'), JSON.stringify(seed));
  await build({ seedPath: path.join(dir, 'seed.json'), out: path.join(dir, 'out') });
  const css = fs.readFileSync(path.join(dir, 'out/web/tailwind.css'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return css;
}

/** Only the declarations that differ from `base`. Touch blocks are kept whole when the root block
 * changes, because the raised-specificity root override would otherwise beat the base touch sizes. */
export function overrideCss(base, variant) {
  const rules = [];
  const rootChanged = Object.keys(variant['html:root']).some((n) => variant['html:root'][n] !== base['html:root'][n]);
  for (const b of BLOCKS) {
    const k = key(b);
    const keepAll = b.media && rootChanged;
    const decls = Object.entries(variant[k]).filter(([n, v]) => keepAll || base[k][n] !== v);
    if (!decls.length) continue;
    const rule = `${b.emit}{${decls.map(([n, v]) => `${n}:${v}`).join(';')}}`;
    rules.push(b.media ? `@media ${b.media}{${rule}}` : rule);
  }
  return rules.join('');
}

export async function buildThemeVariants() {
  const quiet = console.log;
  console.log = () => {};
  try {
    const seed = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/seed.json'), 'utf8')).seed;
    const base = parseBlocks(await buildCss({}));
    const accents = {};
    for (const [name, hex] of Object.entries(ACCENTS)) {
      accents[name] = { hex, css: hex === seed.accent.$value ? '' : overrideCss(base, parseBlocks(await buildCss({ accent: hex }))) };
    }
    const densities = {};
    for (const name of DENSITIES) {
      densities[name] = { css: name === seed.density.$value ? '' : overrideCss(base, parseBlocks(await buildCss({ density: name }))) };
    }
    return { defaults: { accent: Object.keys(ACCENTS).find((n) => ACCENTS[n] === seed.accent.$value) ?? 'mono', density: seed.density.$value }, accents, densities };
  } finally {
    console.log = quiet;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--out');
  const out = i > 0 ? process.argv[i + 1] : path.join(ROOT, 'apps/docs/public/theme-variants.json');
  const variants = await buildThemeVariants();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(variants) + '\n');
  console.log(`theme variants -> ${path.relative(ROOT, out)}`);
}
