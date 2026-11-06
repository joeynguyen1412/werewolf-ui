// Puts several run dirs side by side (e.g. r1, r2a, r2b): judge averages, linter numbers, and noise between runs.
import fs from 'node:fs';
import path from 'node:path';
import { VARIANTS } from './variants.mjs';
import { CLASS_VARIANTS } from './classes.mjs';

const readIf = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
const fmt = (x) => (x === undefined || x === null ? '-' : String(x));

export const TOKEN_METRICS = ['prompts', 'unknownTokens', 'hardcodedColors', 'textOnSolid', 'textAsBorder', 'fgAsFill', 'overlayUses',
  'dangerAnswers', 'dangerPairedOk', 'dangerTextOnSolid', 'onDangerUses', 'controlBorders'];
export const CLASS_METRICS = ['invalid', 'invalidRate', 'numericSpacing', 'arbitrary', 'arbitraryColors', 'palette', 'styleColors', 'textOnSolid',
  'dangerAnswers', 'dangerPairedOk', 'dangerTextOnSolid', 'onDangerUses', 'controlBorders', 'textAsBorder'];

/** Noise between two runs: mean and max absolute gap in judge average over the variants both judged. */
export function judgeNoise(a, b) {
  const ids = Object.keys(a).filter((id) => b[id]);
  const gaps = ids.map((id) => Math.abs(a[id].avg - b[id].avg));
  if (!gaps.length) return null;
  return { n: gaps.length, mean: +(gaps.reduce((x, y) => x + y, 0) / gaps.length).toFixed(2), max: +Math.max(...gaps).toFixed(2) };
}

function table(head, rows) {
  return `| ${head.join(' | ')} |\n|${'---|'.repeat(head.length)}\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
}

export function compareRuns(dirs) {
  const runs = dirs.map((d) => ({
    name: path.basename(d),
    judged: readIf(path.join(d, 'judged.json')), scores: readIf(path.join(d, 'scores.json')),
    cjudged: readIf(path.join(d, 'class-judged.json')), cscores: readIf(path.join(d, 'class-scores.json')),
    sjudged: readIf(path.join(d, 'skill-judged.json')), sscores: readIf(path.join(d, 'skill-scores.json')),
  }));
  const names = runs.map((r) => r.name);
  const out = [`# Vibe test runs compared: ${names.join(', ')}\n`];

  const tids = Object.keys(VARIANTS).filter((id) => runs.some((r) => r.judged[id] || r.scores[id]));
  if (tids.length) {
    out.push('## Token variants: judge average /25 (spread between judges)\n');
    out.push(table(['Variant', ...names], tids.map((id) => [id, ...runs.map((r) => (r.judged[id] ? `${r.judged[id].avg} (${r.judged[id].spread})` : '-'))])));
    out.push('\n## Token variants: linter numbers (sum over 10 prompts)\n');
    out.push(table(['Variant', 'Metric', ...names], tids.flatMap((id) => TOKEN_METRICS.map((m) => [id, m, ...runs.map((r) => fmt(r.scores[id]?.summary?.[m]))]))));
    out.push('\nTotals over all variants:\n');
    out.push(table(['Metric', ...names], TOKEN_METRICS.map((m) => [m, ...runs.map((r) => fmt(Object.values(r.scores).reduce((a, s) => a + (s.summary?.[m] ?? 0), 0)))])));
  }
  const cids = Object.keys(CLASS_VARIANTS).filter((id) => runs.some((r) => r.cjudged[id] || r.cscores[id]));
  if (cids.length) {
    out.push('\n## Class variants\n');
    out.push(table(['Variant', 'Metric', ...names], cids.flatMap((id) => [
      [id, 'judge avg (spread)', ...runs.map((r) => (r.cjudged[id] ? `${r.cjudged[id].avg} (${r.cjudged[id].spread})` : '-'))],
      [id, 'classes', ...runs.map((r) => fmt(r.cscores[id]?.summary?.classes))],
      ...CLASS_METRICS.map((m) => [id, m, ...runs.map((r) => fmt(r.cscores[id]?.summary?.[m]))]),
    ])));
  }
  const sids = [...new Set(runs.flatMap((r) => [...Object.keys(r.sjudged), ...Object.keys(r.sscores)]))];
  if (sids.length) {
    out.push('\n## Skill variants\n');
    out.push(table(['Variant', 'Metric', ...names], sids.flatMap((id) => [
      [id, 'judge yes % (spread)', ...runs.map((r) => (r.sjudged[id] ? `${r.sjudged[id].avg} (${r.sjudged[id].spread})` : '-'))],
      [id, 'invalid', ...runs.map((r) => fmt(r.sscores[id]?.summary?.invalid))],
      [id, 'numeric spacing', ...runs.map((r) => fmt(r.sscores[id]?.summary?.numericSpacing))],
      [id, 'palette', ...runs.map((r) => fmt(r.sscores[id]?.summary?.palette))],
      [id, 'lint hits', ...runs.map((r) => fmt(r.sscores[id]?.summary?.lintHits))],
    ])));
  }
  const skill = runs.some((r) => Object.keys(r.sjudged).length);
  const pairs = [];
  for (let i = 0; i < runs.length; i++) for (let k = i + 1; k < runs.length; k++) {
    const t = judgeNoise(runs[i].judged, runs[k].judged);
    const c = judgeNoise(runs[i].cjudged, runs[k].cjudged);
    const s = skill ? judgeNoise(runs[i].sjudged, runs[k].sjudged) : null;
    if (t || c || s) pairs.push([
      `${runs[i].name} vs ${runs[k].name}`,
      t ? `${t.mean} / ${t.max} (${t.n})` : '-',
      c ? `${c.mean} / ${c.max} (${c.n})` : '-',
      ...(skill ? [s ? `${s.mean} / ${s.max} (${s.n})` : '-'] : []),
    ]);
  }
  if (pairs.length) {
    out.push('\n## Noise: absolute gap in judge average between runs, mean / max (variants)\n');
    out.push(table(['Runs', 'Token variants', 'Class variants', ...(skill ? ['Skill variants'] : [])], pairs));
  }
  return out.join('\n');
}
