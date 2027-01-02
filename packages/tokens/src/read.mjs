import fs from 'node:fs';
import path from 'node:path';
import { dtcgChartPalette, dtcgTokensToCss, resolveDtcgExport } from './resolve.mjs';

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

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
