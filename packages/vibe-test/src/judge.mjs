// Blind judging. Variant ids are hidden behind letters, and each judge sees a different
// letter-to-variant mapping (a rotated Latin square), so no variant sits in the same slot twice.
import { PROMPTS, tokenDoc } from './kits.mjs';

export const DIMENSIONS = ['discoverability', 'coverage', 'correctness', 'maintainability', 'consistency'];
const LETTERS = 'PQRSTUVWXYZ';

export function blindMap(variantIds, judgeIndex) {
  const n = variantIds.length;
  return Object.fromEntries(variantIds.map((_, i) => [LETTERS[i], variantIds[(i + judgeIndex) % n]]));
}

export const JUDGE_SYSTEM = `You review design token NAMING, not visual taste.
Several anonymous token sets were each given to a developer with no design system knowledge,
who then built the same 10 UI tasks. Score each set 1-5 on:
- discoverability: could the developer find the right token for the job from its name alone?
- coverage: did the names lead them to tokens for most needs, instead of raw values?
- correctness: were tokens used for their intended role (no font sizes on heights, no text on solid fills, no hover color on resting elements)?
- maintainability: would a theme change propagate cleanly through what they wrote?
- consistency: do the names follow one pattern the developer could predict?
Reply with ONLY JSON: {"<letter>": {"discoverability": n, "coverage": n, "correctness": n, "maintainability": n, "consistency": n, "harmful": "names that caused misuse", "helpful": "names that worked"}, ...}`;

export function judgeMessages(map, variants, answers) {
  const parts = Object.entries(map).map(([letter, id]) => {
    const work = PROMPTS.map((p) => `#### ${p.id}: ${p.task}\n${answers[id]?.[p.id] ?? '(no answer)'}`).join('\n\n');
    return `## Set ${letter}\n\nTokens:\n${tokenDoc(variants[id])}\n\n### Work\n${work}`;
  });
  return [{ role: 'system', content: JUDGE_SYSTEM }, { role: 'user', content: parts.join('\n\n---\n\n') }];
}

export function parseVerdict(text) {
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  return JSON.parse(json);
}

// verdicts: [{ map, verdict }] -> per-variant totals across judges
export function aggregate(verdicts) {
  const by = {};
  for (const { map, verdict } of verdicts) {
    for (const [letter, id] of Object.entries(map)) {
      const v = verdict[letter]; if (!v) continue;
      (by[id] ??= { totals: [], dims: Object.fromEntries(DIMENSIONS.map((d) => [d, []])), harmful: [], helpful: [] });
      by[id].totals.push(DIMENSIONS.reduce((a, d) => a + Number(v[d] ?? 0), 0));
      for (const d of DIMENSIONS) by[id].dims[d].push(Number(v[d] ?? 0));
      if (v.harmful) by[id].harmful.push(v.harmful);
      if (v.helpful) by[id].helpful.push(v.helpful);
    }
  }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  return Object.fromEntries(Object.entries(by).map(([id, b]) => [id, {
    avg: +avg(b.totals).toFixed(2),
    spread: +(Math.max(...b.totals) - Math.min(...b.totals)).toFixed(2),
    dims: Object.fromEntries(DIMENSIONS.map((d) => [d, +avg(b.dims[d]).toFixed(2)])),
    harmful: b.harmful, helpful: b.helpful,
  }]));
}
