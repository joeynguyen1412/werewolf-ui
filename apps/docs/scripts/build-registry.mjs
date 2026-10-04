#!/usr/bin/env node
// Builds the @werewolf shadcn registry: registry.json + source files -> public/r/<name>.json.
// Same output shape as `shadcn build` (each file gets its `content` inlined), without the CLI dependency.
// Usage: node scripts/build-registry.mjs [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json';

/** @returns {{ registry: object, items: object[] }} */
export function buildRegistry({ root = ROOT } = {}) {
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  const items = registry.items.map((item) => ({
    $schema: ITEM_SCHEMA,
    ...item,
    files: item.files.map((file) => ({ ...file, content: fs.readFileSync(path.join(root, file.path), 'utf8') })),
  }));
  return { registry, items };
}

export function writeRegistry({ root = ROOT, out = path.join(root, 'apps/docs/public/r') } = {}) {
  const { registry, items } = buildRegistry({ root });
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'registry.json'), JSON.stringify(registry, null, 2) + '\n');
  for (const item of items) fs.writeFileSync(path.join(out, `${item.name}.json`), JSON.stringify(item, null, 2) + '\n');
  return { out, names: items.map((i) => i.name) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--out');
  const { out, names } = writeRegistry(i > -1 ? { out: path.resolve(process.argv[i + 1]) } : {});
  console.log(`Built registry (${names.join(', ')}) to ${path.relative(process.cwd(), out)}`);
}
