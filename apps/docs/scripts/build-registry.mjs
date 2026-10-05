#!/usr/bin/env node
// Writes one JSON per registry item with each file's `content` inlined. No CLI dependency.
// Usage: node scripts/build-registry.mjs [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** @returns {{ registry: object, items: object[] }} */
export function buildRegistry({ root = ROOT } = {}) {
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  // Item schema sits next to the registry schema declared in registry.json.
  const itemSchema = registry.$schema.replace(/registry\.json$/, 'registry-item.json');
  const items = registry.items.map((item) => ({
    $schema: itemSchema,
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
