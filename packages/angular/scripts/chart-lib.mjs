#!/usr/bin/env node
// Writes registry/werewolf/angular/lib/chart from the React chart drawing code in registry/werewolf/lib/chart, so every
// framework draws from one source. The Svelte conversion already turns it into a plain tree that names no framework
// (its h.ts), so this takes those files as they are. --check fails when a written file is out of date.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildChartLib as buildSvelteChartLib } from '../../svelte/scripts/chart-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const FROM = 'registry/werewolf/svelte/lib/chart';
const TO = 'registry/werewolf/angular/lib/chart';

// A new Angular app turns on two checks the other frameworks leave off: a name read from an index signature goes in
// brackets, and every path of a function returns.
const strict = (source) =>
  source
    .replace(/\b(result|own)\.(style|key|children)\b/g, '$1["$2"]')
    .replace('props?.key', 'props?.["key"]')
    .replace(/(export function chartContext\([\s\S]*?)\n\}/, '$1\n  return undefined\n}');

export function buildChartLib(root = ROOT) {
  const tree = { [`${FROM}/h.ts`]: fs.readFileSync(path.join(root, FROM, 'h.ts'), 'utf8') };
  const files = {};
  for (const [file, svelte] of Object.entries({ ...buildSvelteChartLib(root), ...tree })) {
    const source = strict(svelte.replaceAll('packages/svelte/', 'packages/angular/').replaceAll('/svelte/lib/chart/', '/angular/lib/chart/').replaceAll('Svelte', 'Angular'));
    if (/svelte/i.test(source)) throw new Error(`${file} still mentions svelte after conversion.`);
    files[`${TO}/${path.basename(file)}`] = source;
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const files = buildChartLib();
  const stale = [];
  fs.mkdirSync(path.join(ROOT, TO), { recursive: true });
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(ROOT, file);
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (current === content) continue;
    if (check) stale.push(file);
    else fs.writeFileSync(target, content);
  }
  // nodes.ts, which draws the tree, is written by hand.
  const written = new Set([...Object.keys(files), `${TO}/nodes.ts`]);
  for (const name of fs.readdirSync(path.join(ROOT, TO))) {
    const file = `${TO}/${name}`;
    if (written.has(file)) continue;
    if (check) stale.push(file);
    else fs.rmSync(path.join(ROOT, file));
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(', ')}. Run node packages/angular/scripts/chart-lib.mjs.`);
    process.exit(1);
  }
  if (!check) console.log(`Wrote ${Object.keys(files).length} files to ${TO}`);
}
