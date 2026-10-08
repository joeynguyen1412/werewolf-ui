#!/usr/bin/env node
// Usage: node scripts/build-registry.mjs [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSeed } from '@werewolf-ui/tokens/build';
import { tokensCss } from '@werewolf-ui/tokens/resolve';
import { SITE_URL, registryItemUrl } from '../lib/site-url.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// Files built from the token source instead of read from disk, so tests and CI don't need `dist/` first.
// `tokensCss` is the same function the token build and the browser call, so the bytes are the same.
const GENERATED = {
  'dist/tokens/web/tailwind.css': (root) =>
    tokensCss(readSeed(path.join(root, 'tokens/seed.json')), JSON.parse(fs.readFileSync(path.join(root, 'tokens/alias.json'), 'utf8'))),
};

// `@werewolf/<name>` only resolves after the user adds the registry to their components.json. The published files
// use the full URL instead, so one `npx shadcn add <url>` installs everything.
const publish = (dep, base) => dep.replace(/^@werewolf\/(.+)$/, (_, name) => registryItemUrl(name, base));

/** @returns {{ registry: object, items: object[] }} */
export function buildRegistry({ root = ROOT, base = SITE_URL } = {}) {
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  // Item schema sits next to the registry schema declared in registry.json.
  const itemSchema = registry.$schema.replace(/registry\.json$/, 'registry-item.json');
  const items = registry.items.map((item) => ({
    $schema: itemSchema,
    ...item,
    ...(item.registryDependencies && { registryDependencies: item.registryDependencies.map((d) => publish(d, base)) }),
    files: item.files.map((file) => ({ ...file, content: GENERATED[file.path]?.(root) ?? fs.readFileSync(path.join(root, file.path), 'utf8') })),
  }));
  return { registry, items };
}

export function writeRegistry({ root = ROOT, out = path.join(root, 'apps/docs/public/r'), base } = {}) {
  const { registry, items } = buildRegistry({ root, base });
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'registry.json'), JSON.stringify(registry, null, 2) + '\n');
  for (const item of items) fs.writeFileSync(path.join(out, `${item.name}.json`), JSON.stringify(item, null, 2) + '\n');
  return { out, items, names: items.map((i) => i.name) };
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
