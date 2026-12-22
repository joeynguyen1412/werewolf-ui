#!/usr/bin/env node
// Writes registry/werewolf/svelte/lib/chart from the React chart drawing code in registry/werewolf/lib/chart, so every
// framework draws from one source. It starts from the Vue conversion (JSX to createElement calls from ./h) and swaps
// the Vue types for the Svelte ones in ./h. --check fails when a written file is out of date.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildChartLib as buildVueChartLib } from '../../vue/scripts/chart-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const FROM = 'registry/werewolf/vue/lib/chart';
const TO = 'registry/werewolf/svelte/lib/chart';
const VUE_HEADER = '// Written by packages/vue/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.\n';
const HEADER = '// Written by packages/svelte/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.\n';

export function buildChartLib(root = ROOT) {
  const files = {};
  for (const [file, vue] of Object.entries(buildVueChartLib(root))) {
    if (!vue.startsWith(VUE_HEADER)) throw new Error(`${file}: the Vue conversion changed its header. Update packages/svelte/scripts/chart-lib.mjs.`);
    let source = vue.slice(VUE_HEADER.length).replaceAll('@/registry/werewolf/vue/lib/chart/', '@/registry/werewolf/svelte/lib/chart/');
    source = source.replace(/import type \{([^}]*)\} from "vue"\n/g, (_, names) => {
      const list = names.split(',').map((n) => n.trim()).filter(Boolean).map((n) => (n === 'VNodeChild' ? 'ChartNode' : n));
      return `import type { ${list.join(', ')} } from "./h"\n`;
    });
    source = source.replace(/\bVNodeChild\b/g, 'ChartNode');
    if (/\bvue\b/i.test(source.replace(/\/\/.*$/gm, ''))) throw new Error(`${file} still mentions vue after conversion.`);
    files[`${TO}/${path.basename(file)}`] = HEADER + source;
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const files = buildChartLib();
  const stale = [];
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(ROOT, file);
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (current === content) continue;
    if (check) stale.push(file);
    else fs.writeFileSync(target, content);
  }
  // h.ts and the two node renderers are written by hand.
  const written = new Set([...Object.keys(files), `${TO}/h.ts`, `${TO}/ChartNodes.svelte`, `${TO}/ChartSvgNodes.svelte`]);
  for (const name of fs.readdirSync(path.join(ROOT, TO))) {
    const file = `${TO}/${name}`;
    if (written.has(file)) continue;
    if (check) stale.push(file);
    else fs.rmSync(path.join(ROOT, file));
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(', ')}. Run node packages/svelte/scripts/chart-lib.mjs.`);
    process.exit(1);
  }
  if (!check) console.log(`Wrote ${Object.keys(files).length} files to ${TO}`);
}
