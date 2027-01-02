#!/usr/bin/env node
// Usage: node packages/tokens/src/build.mjs [--seed path] [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'culori';
import { dtcgChartPalette, dtcgTokensToCss, resolveDtcgExport } from './resolve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

export function readSeed(seedPath) {
  const raw = read(seedPath).seed;
  const seed = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.$value]));
  if (!parse(String(seed.accent))) {
    throw new Error(`seed.accent is "${seed.accent}". Set it first, e.g. \`npx werewolf-ui theme --accent "#7c5cff"\`.`);
  }
  if ('density' in seed) {
    throw new Error('seed.density was removed: control height comes from the size prop (sm, md, lg, xl). Delete density from the seed file.');
  }
  return seed;
}

export function readBuiltTokens(jsonDir, input = {}) {
  const resolver = read(path.join(jsonDir, 'werewolf.resolver.json'));
  const refs = new Set([
    ...Object.values(resolver.sets ?? {}).flatMap((s) => (s.sources ?? []).map((r) => r.$ref)),
    ...Object.values(resolver.modifiers ?? {}).flatMap((m) =>
      Object.values(m.contexts ?? {}).flat().map((r) => r.$ref)),
  ]);
  const files = Object.fromEntries(
    [...refs].map((ref) => {
      const rel = ref.replace(/^\.\//, '');
      return [rel, read(path.join(jsonDir, rel))];
    }),
  );
  const tree = resolveDtcgExport(resolver, files, input);
  return {
    tokens: dtcgTokensToCss(tree),
    chartPalette: dtcgChartPalette(tree),
    tree,
  };
}

export async function build({ seedPath = path.join(ROOT, 'tokens/seed.json'), out = path.join(ROOT, 'dist/tokens'), colorMode = 'dark' } = {}) {
  const { writeTokens } = await import('./write.mjs');
  await writeTokens({
    seed: readSeed(seedPath),
    alias: read(path.join(ROOT, 'tokens/alias.json')),
    out,
    platforms: ['web', 'ios', 'android'],
    colorMode,
  });
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > -1 ? path.resolve(process.argv[i + 1]) : undefined; };
  build({ seedPath: arg('--seed'), out: arg('--out') })
    .then((o) => console.log(`Built tokens to ${path.relative(process.cwd(), o)}`))
    .catch((e) => { console.error(e.message); process.exit(1); });
}
