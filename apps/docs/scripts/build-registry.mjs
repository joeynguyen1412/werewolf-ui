#!/usr/bin/env node
// Usage: node scripts/build-registry.mjs [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRegistry as buildSourceRegistry } from '@werewolf-ui/core/registry';
import { SITE_URL } from '../lib/site-url.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** @returns {{ registry: object, items: object[] }} */
export function buildRegistry({ root = ROOT, base = SITE_URL } = {}) {
  return buildSourceRegistry({ root, base });
}

/** The Vue items, served under /r/vue/ with the same names as the React ones. */
export function buildVueRegistry({ root = ROOT, base = SITE_URL } = {}) {
  return buildSourceRegistry({ root, base, framework: 'vue' });
}

export function writeRegistry({ root = ROOT, out = path.join(root, 'apps/docs/public/r'), base } = {}) {
  const { registry, items } = buildRegistry({ root, base });
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'registry.json'), JSON.stringify(registry, null, 2) + '\n');
  for (const item of items) fs.writeFileSync(path.join(out, `${item.name}.json`), JSON.stringify(item, null, 2) + '\n');
  const vue = buildVueRegistry({ root, ...(base !== undefined && { base }) });
  fs.mkdirSync(path.join(out, 'vue'));
  fs.writeFileSync(path.join(out, 'vue', 'registry.json'), JSON.stringify(vue.registry, null, 2) + '\n');
  for (const item of vue.items) fs.writeFileSync(path.join(out, 'vue', `${item.name}.json`), JSON.stringify(item, null, 2) + '\n');
  return { out, items, names: items.map((i) => i.name), vueNames: vue.items.map((i) => i.name) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : undefined; };
  const out = arg('--out');
  // --base http://localhost:3100 points the published dependency URLs at a local server for testing.
  const { out: dir, items, names } = writeRegistry({ ...(out && { out: path.resolve(out) }), base: arg('--base') });
  console.log(`Built registry (${names.join(', ')}) to ${path.relative(process.cwd(), dir)}`);
  // The same file the `tokens` item installs, for people who set up by hand.
  // Written next to the r/ folder, so --out moves both together.
  const css = path.join(path.dirname(dir), 'tokens.css');
  fs.writeFileSync(css, items.find((i) => i.name === 'tokens').files[0].content);
  console.log(`Wrote ${path.relative(process.cwd(), css)}`);
}
