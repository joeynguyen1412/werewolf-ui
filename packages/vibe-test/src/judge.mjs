// Blind judging. Variant ids are hidden behind letters, and each judge sees a different
// letter-to-variant mapping (a rotated Latin square), so no variant sits in the same slot twice.
// Round 2: one call per judge per prompt (small packets, no 429 on tokens-per-minute), scores averaged over
// prompts per judge, then across judges.
import { PROMPTS, tokenDoc } from './kits.mjs';
import { classDoc } from './classes.mjs';

export const DIMENSIONS = ['discoverability', 'coverage', 'correctness', 'maintainability', 'consistency'];
const LETTERS = 'PQRSTUVWXYZ';

export function blindMap(variantIds, judgeIndex) {
  const n = variantIds.length;
  return Object.fromEntries(variantIds.map((_, i) => [LETTERS[i], variantIds[(i + judgeIndex) % n]]));
}

const REPLY = 'Reply with ONLY JSON: {"<letter>": {"discoverability": n, "coverage": n, "correctness": n, "maintainability": n, "consistency": n, "harmful": "names that caused misuse", "helpful": "names that worked"}, ...}';

export const JUDGE_SYSTEM = `You review design token NAMING, not visual taste.
Several anonymous token sets were each given to a developer with no design system knowledge,
who then built the same UI task. Score each set 1-5 on:
- discoverability: could the developer find the right token for the job from its name alone?
- coverage: did the names lead them to tokens for most needs, instead of raw values?
- correctness: were tokens used for their intended role (no font sizes on heights, no text on solid fills without the matching on-* token, no text tokens as borders, no hover color on resting elements)?
- maintainability: would a theme change propagate cleanly through what they wrote?
- consistency: do the names follow one pattern the developer could predict?
${REPLY}`;

export const CLASS_JUDGE_SYSTEM = `You review utility class NAMING, not visual taste.
Several anonymous sets of Tailwind theme classes (same values, different names) were each given to a developer who knows
Tailwind but not this design system, who then built the same UI task as HTML with classes. A class that is not in its
set produces no CSS. Score each set 1-5 on:
- discoverability: could the developer find the right class for the job from its name alone?
- coverage: did the names lead them to theme classes for most needs, instead of default scale or arbitrary values (p-4, w-[13px], bg-[#111])?
- correctness: were classes real (in the set) and used for their intended role (no text on solid fills without the matching on-* class, no text colors as borders)?
- maintainability: would a theme change propagate cleanly through what they wrote?
- consistency: do the names follow one pattern the developer could predict?
${REPLY}`;

// kind: 'token' (docs are token maps) or 'class' (docs are class lists). One prompt, all variants behind letters.
export function judgePromptMessages(map, docs, answers, prompt, kind = 'token') {
  const doc = kind === 'class' ? classDoc : tokenDoc;
  const label = kind === 'class' ? 'Classes' : 'Tokens';
  const parts = Object.entries(map).map(([letter, id]) =>
    `## Set ${letter}\n\n${label}:\n${doc(docs[id])}\n\n### Work\n${answers[id]?.[prompt.id] ?? '(no answer)'}`);
  return [
    { role: 'system', content: kind === 'class' ? CLASS_JUDGE_SYSTEM : JUDGE_SYSTEM },
    { role: 'user', content: `Task (${prompt.id}): ${prompt.task}\n\n${parts.join('\n\n---\n\n')}` },
  ];
}

// Whole-round packet (round 1 style), kept for manual rounds in a chat app with a large context.
export function judgeMessages(map, variants, answers) {
  const parts = Object.entries(map).map(([letter, id]) => {
    const work = PROMPTS.map((p) => `#### ${p.id}: ${p.task}\n${answers[id]?.[p.id] ?? '(no answer)'}`).join('\n\n');
    return `## Set ${letter}\n\nTokens:\n${tokenDoc(variants[id])}\n\n### Work\n${work}`;
  });
  return [{ role: 'system', content: JUDGE_SYSTEM.replace('the same UI task', 'the same 10 UI tasks') }, { role: 'user', content: parts.join('\n\n---\n\n') }];
}

export const SKILL_JUDGE_SYSTEM = `You review whether a UI answer follows named design rules.
You see several anonymous answers to the same task. You do not see who wrote them or which instructions they had.
For each answer, answer each question yes or no. Yes means the answer follows that rule.
Reply with ONLY JSON: {"<letter>": {"<rule number>": true or false}, ...}
Use true for yes and false for no. Include every rule number you were asked about.`;

export function skillJudgeMessages(map, answersById, evalCase) {
  const questions = evalCase.judge.map((item) => `${item.rule}. ${item.question}`).join('\n');
  const parts = Object.entries(map).map(([letter, id]) => `## Set ${letter}\n\n${answersById[id] ?? '(no answer)'}`);
  return [
    { role: 'system', content: SKILL_JUDGE_SYSTEM },
    { role: 'user', content: `Task (${evalCase.id}): ${evalCase.prompt}\n\nQuestions:\n${questions}\n\n${parts.join('\n\n---\n\n')}` },
  ];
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
      if (v.harmful) by[id].harmful.push(...[v.harmful].flat());
      if (v.helpful) by[id].helpful.push(...[v.helpful].flat());
    }
  }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  return Object.fromEntries(Object.entries(by).map(([id, b]) => [id, {
    avg: +avg(b.totals).toFixed(2),
    spread: +(Math.max(...b.totals) - Math.min(...b.totals)).toFixed(2),
    judges: b.totals.map((t) => +t.toFixed(2)),
    dims: Object.fromEntries(DIMENSIONS.map((d) => [d, +avg(b.dims[d]).toFixed(2)])),
    harmful: b.harmful, helpful: b.helpful,
  }]));
}

// rows: [{ judge, promptId, map, verdict }], one per judge x prompt. Each judge's dimension scores are averaged over
// the prompts it scored, so a judge counts once per variant (total out of 25, as in round 1); then judges are
// averaged and spread is max - min of the judge totals. byPrompt: per variant, the mean total per prompt.
export function aggregatePrompts(rows) {
  const perJudge = {};
  const byPrompt = {};
  for (const { judge, promptId, map, verdict } of rows) {
    for (const [letter, id] of Object.entries(map)) {
      const v = verdict[letter]; if (!v) continue;
      const pj = ((perJudge[judge] ??= {})[id] ??= { n: 0, dims: Object.fromEntries(DIMENSIONS.map((d) => [d, 0])), harmful: [], helpful: [] });
      pj.n += 1;
      for (const d of DIMENSIONS) pj.dims[d] += Number(v[d] ?? 0);
      if (v.harmful) pj.harmful.push(`${promptId}: ${v.harmful}`);
      if (v.helpful) pj.helpful.push(`${promptId}: ${v.helpful}`);
      ((byPrompt[id] ??= {})[promptId] ??= []).push(DIMENSIONS.reduce((a, d) => a + Number(v[d] ?? 0), 0));
    }
  }
  const verdicts = Object.values(perJudge).map((ids) => ({
    map: Object.fromEntries(Object.keys(ids).map((id) => [id, id])),
    verdict: Object.fromEntries(Object.entries(ids).map(([id, b]) => [id, {
      ...Object.fromEntries(DIMENSIONS.map((d) => [d, b.dims[d] / b.n])), harmful: b.harmful, helpful: b.helpful,
    }])),
  }));
  const res = aggregate(verdicts);
  for (const [id, r] of Object.entries(res)) {
    r.byPrompt = Object.fromEntries(Object.entries(byPrompt[id] ?? {}).map(([p, t]) => [p, +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(2)]));
  }
  return res;
}

const yesValue = (value) => value === true || value === 'yes' || value === 'Yes';

/** rows: [{ judge, caseId, map, verdict }]. avg is the yes rate in percent, so judgeNoise can compare runs. */
export function aggregateSkill(rows) {
  const perJudge = {};
  const byCase = {};
  for (const { judge, caseId, map, verdict } of rows) {
    for (const [letter, id] of Object.entries(map)) {
      const answers = verdict?.[letter];
      if (!answers || typeof answers !== 'object') continue;
      const vals = Object.entries(answers).filter(([key]) => /^\d+$/.test(key)).map(([, value]) => yesValue(value));
      if (!vals.length) continue;
      const yes = vals.filter(Boolean).length;
      const slot = ((perJudge[judge] ??= {})[id] ??= { yes: 0, n: 0 });
      slot.yes += yes;
      slot.n += vals.length;
      ((byCase[id] ??= {})[caseId] ??= []).push(yes / vals.length);
    }
  }
  const res = {};
  const judges = Object.entries(perJudge);
  for (const id of new Set(judges.flatMap(([, map]) => Object.keys(map)))) {
    const totals = judges.map(([, map]) => map[id]).filter((slot) => slot?.n).map((slot) => (slot.yes / slot.n) * 100);
    if (!totals.length) continue;
    res[id] = {
      avg: +(totals.reduce((a, b) => a + b, 0) / totals.length).toFixed(2),
      spread: +(Math.max(...totals) - Math.min(...totals)).toFixed(2),
      judges: totals.map((total) => +total.toFixed(2)),
      byCase: Object.fromEntries(Object.entries(byCase[id] ?? {}).map(([caseId, rates]) => [caseId, +(rates.reduce((a, b) => a + b, 0) / rates.length * 100).toFixed(2)])),
    };
  }
  return res;
}
