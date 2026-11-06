#!/usr/bin/env node
// node src/cli.mjs <kits|run|score|judge|report|all|compare|skill> [--out dir] [--seed path] [--mode dark|light] [--judges 3]
//   [--kind token|class|all] [--prompts p01-alerts,p03-button] [--variants baseline,class-current] [--concurrency 4]
//   compare: --runs dirA,dirB,... writes <out>/combined.md
//   skill: --cases button-loading --variants skill-none,skill-full
// Every API call appends its token usage to <out>/usage.jsonl; `report` adds an estimated cost.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { PROMPTS, baseTokens, variantTokens, writeKits, agentMessages, classAgentMessages } from './kits.mjs';
import { scoreAnswer, summarize } from './score.mjs';
import { scoreClassAnswer, summarizeClass } from './class-score.mjs';
import { blindMap, judgePromptMessages, parseVerdict, aggregatePrompts, DIMENSIONS } from './judge.mjs';
import { VARIANTS } from './variants.mjs';
import { CLASS_VARIANTS, CLASS_SKIP_PROMPTS, writeClassVariants } from './classes.mjs';
import { llmConfigured, chat } from './llm.mjs';
import { summarizeUsage, priceTable } from './pricing.mjs';
import { compareRuns } from './compare.mjs';
import { executeSkillEval, loadCases, prepareClassCurrent } from './skill-eval.mjs';

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i > -1 ? argv[i + 1] : d; };
const list = (k) => opt(k) ? opt(k).split(',').map((s) => s.trim()).filter(Boolean) : null;
const out = path.resolve(opt('out', path.join(import.meta.dirname, '../runs', new Date().toISOString().slice(0, 10))));
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const usageFile = path.join(out, 'usage.jsonl');
const write = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v, null, 2)); };
const kind = opt('kind', 'all');
const doTokens = kind === 'all' || kind === 'token';
const doClasses = kind === 'all' || kind === 'class';
const onlyPrompts = list('prompts');
const onlyVariants = list('variants');
const concurrency = Math.max(1, Number(opt('concurrency', 1)) || 1);

const pick = (ids) => ids.filter((id) => !onlyVariants || onlyVariants.includes(id));
const KINDS = {
  token: { ids: () => pick(Object.keys(VARIANTS)), prompts: () => PROMPTS.filter((p) => !onlyPrompts || onlyPrompts.includes(p.id)) },
  class: { ids: () => pick(Object.keys(CLASS_VARIANTS)), prompts: () => PROMPTS.filter((p) => !CLASS_SKIP_PROMPTS.has(p.id) && (!onlyPrompts || onlyPrompts.includes(p.id))) },
};
const kindsToRun = [...(doTokens ? ['token'] : []), ...(doClasses ? ['class'] : [])];

async function variants() {
  const f = path.join(out, 'variants.json');
  if (fs.existsSync(f)) return read(f);
  const v = variantTokens(await baseTokens({ seed: opt('seed') && path.resolve(opt('seed')), mode: opt('mode', 'dark') }));
  write(f, v);
  return v;
}

async function classVariants() {
  // Reuse the run's own theme files when every variant this call needs has one, so an older run keeps its kit
  // (a run made before a variant was added has no file for it).
  const have = (id) => fs.existsSync(path.join(out, 'classes', `${id}.json`));
  if (KINDS.class.ids().every(have)) {
    return Object.fromEntries(Object.keys(CLASS_VARIANTS).filter(have).map((id) => [id, read(path.join(out, 'classes', `${id}.json`))]));
  }
  const { tokens, tailwindCss } = await baseTokens({ seed: opt('seed') && path.resolve(opt('seed')), mode: opt('mode', 'dark'), withCss: true });
  return writeClassVariants(out, tokens, tailwindCss);
}

function answers(k) {
  const a = {};
  for (const id of k === 'class' ? Object.keys(CLASS_VARIANTS) : Object.keys(VARIANTS)) for (const p of PROMPTS) {
    const f = path.join(out, 'answers', id, `${p.id}.md`);
    if (fs.existsSync(f)) (a[id] ??= {})[p.id] = fs.readFileSync(f, 'utf8');
  }
  return a;
}

// Runs async tasks n at a time. Stops starting new ones after the first error and rethrows it.
async function pool(tasks, n) {
  let i = 0; let err = null;
  await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, async () => {
    while (i < tasks.length && !err) { const t = tasks[i++]; try { await t(); } catch (e) { err ??= e; } }
  }));
  if (err) throw err;
}

function usageSection() {
  if (!fs.existsSync(usageFile)) return { md: '', line: '' };
  const lines = fs.readFileSync(usageFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const { rows, total } = summarizeUsage(lines, priceTable());
  const usd = (c, ok = true) => (ok ? `$${c.toFixed(4)}` : 'no price');
  const md = `\n## Usage and estimated cost\n\nEstimate only: logged usage x the price table in src/pricing.mjs (override with VIBE_PRICES). Cache writes are billed at 1.25x input; long-context surcharges are not modeled.\n\n| Model | Step | Calls | Input | Cached input | Output | Reasoning (in output) | Est. cost |\n|${'---|'.repeat(8)}\n${rows.map((r) => `| ${r.model} | ${r.step} | ${r.calls} | ${r.input} | ${r.cached} | ${r.output} | ${r.reasoning} | ${usd(r.cost, r.priced)} |`).join('\n')}\n| **Total** | | ${total.calls} | ${total.input} | ${total.cached} | ${total.output} | ${total.reasoning} | ${usd(total.cost)}${total.unpriced.length ? ` + unpriced (${total.unpriced.join(', ')})` : ''} |\n`;
  const line = `Usage: ${total.calls} calls, ${total.input} input + ${total.output} output tokens, est. $${total.cost.toFixed(4)}${total.unpriced.length ? ` (no price for ${total.unpriced.join(', ')})` : ''}`;
  return { md, line };
}

const steps = {
  async kits() {
    if (doTokens) writeKits(out, await variants());
    if (doClasses) {
      const cv = await classVariants();
      for (const [id, v] of Object.entries(cv)) for (const p of KINDS.class.prompts()) {
        const [sys, user] = classAgentMessages(v.list, p, CLASS_VARIANTS[id].rules);
        write(path.join(out, 'kits', id, `${p.id}.md`), `<!-- system -->\n${sys.content}\n\n<!-- user -->\n${user.content}\n`);
      }
    }
    console.log(`Kits in ${out}/kits. Paste each into a fresh chat (one chat per variant), save replies to answers/<variant>/<prompt>.md`);
  },
  async run() {
    if (!llmConfigured()) { await steps.kits(); console.log('No VIBE_API_* env set, wrote kits for a manual round instead.'); return; }
    const tasks = [];
    const add = (id, p, msgs) => {
      const f = path.join(out, 'answers', id, `${p.id}.md`);
      if (fs.existsSync(f)) return;
      tasks.push(async () => {
        write(f, await chat(msgs(), { role: 'agent', usageFile, meta: { step: 'run', variant: id, promptId: p.id } }));
        console.log(`answered ${id}/${p.id}`);
      });
    };
    if (doTokens) { const v = await variants(); for (const id of KINDS.token.ids()) for (const p of KINDS.token.prompts()) add(id, p, () => agentMessages(v[id], p, VARIANTS[id].rules)); }
    if (doClasses) { const cv = await classVariants(); for (const id of KINDS.class.ids()) for (const p of KINDS.class.prompts()) add(id, p, () => classAgentMessages(cv[id].list, p, CLASS_VARIANTS[id].rules)); }
    await pool(tasks, concurrency);
  },
  async score() {
    if (doTokens) {
      const v = await variants(); const res = {};
      for (const [id, byPrompt] of Object.entries(answers('token'))) {
        const scores = Object.entries(byPrompt).map(([pid, text]) => {
          const s = scoreAnswer(text, v[id], { promptId: pid });
          if (process.env.WOLF_LINT) {
            const f = path.join(out, 'answers', id, `${pid}.md`);
            try { s.wolfLint = JSON.parse(execSync(`${process.env.WOLF_LINT} "${f}"`, { encoding: 'utf8' })); } catch (e) { s.wolfLint = { error: String(e.message).slice(0, 200) }; }
          }
          return s;
        });
        res[id] = { summary: summarize(scores), scores };
      }
      write(path.join(out, 'scores.json'), res);
      if (Object.keys(res).length) console.table(Object.fromEntries(Object.entries(res).map(([k, r]) => [k, r.summary])));
    }
    if (doClasses) {
      const a = answers('class');
      if (!Object.keys(a).length) return;
      const { classChecker } = await import('./tailwind-check.mjs');
      const cv = await classVariants(); const res = {};
      for (const [id, byPrompt] of Object.entries(a)) {
        const variant = { ...cv[id], valid: await classChecker(cv[id].cssPath) };
        const scores = Object.entries(byPrompt).map(([pid, text]) => scoreClassAnswer(text, variant, { promptId: pid }));
        res[id] = { summary: summarizeClass(scores), scores };
      }
      write(path.join(out, 'class-scores.json'), res);
      console.table(Object.fromEntries(Object.entries(res).map(([k, r]) => [k, { ...r.summary, topInvalid: r.summary.topInvalid.slice(0, 4).join(' ') }])));
    }
  },
  async judge() {
    const n = Number(opt('judges', 3));
    if (!Number.isInteger(n) || n < 1) throw new Error(`--judges must be a positive integer, got ${opt('judges')}`);
    for (const k of kindsToRun) {
      const a = answers(k);
      const ids = KINDS[k].ids().filter((id) => a[id]);
      if (ids.length < 2) continue;
      const docs = k === 'class'
        ? Object.fromEntries(Object.entries(await classVariants()).map(([id, v]) => [id, v.list]))
        : await variants();
      const prompts = KINDS[k].prompts().filter((p) => ids.every((id) => a[id][p.id]));
      const rows = []; const tasks = [];
      for (let j = 0; j < n; j++) for (const p of prompts) {
        // Rotate by judge and prompt: per prompt the judges see different slots, and per judge no variant always comes first.
        const map = blindMap(ids, j + PROMPTS.indexOf(p));
        const f = path.join(out, 'judges', k, `judge-${j + 1}`, `${p.id}.json`);
        if (fs.existsSync(f)) { rows.push(read(f)); continue; }
        const msgs = judgePromptMessages(map, docs, a, p, k);
        if (!llmConfigured()) {
          write(f.replace(/\.json$/, '.packet.md'), `${msgs[0].content}\n\n${msgs[1].content}`);
          write(f.replace(/\.json$/, '.map.json'), map);
          continue;
        }
        tasks.push(async () => {
          // Some gateways return an empty or cut-off reply now and then; ask again before giving up.
          let verdict; let text = '';
          for (let attempt = 0; attempt < 3 && !verdict; attempt++) {
            text = await chat(msgs, { role: 'judge', usageFile, meta: { step: 'judge', kind: k, variant: ids.join(','), promptId: p.id, judge: j + 1 } });
            try { verdict = parseVerdict(text); } catch { if (attempt < 2) console.error(`judge ${j + 1} ${p.id}: reply was not JSON, asking again`); }
          }
          if (!verdict) { write(f.replace(/\.json$/, '.raw.txt'), text ?? ''); throw new Error(`judge ${j + 1} ${p.id}: reply was not JSON 3 times, saved .raw.txt`); }
          const row = { judge: j + 1, promptId: p.id, map, verdict };
          rows.push(row); write(f, row);
          console.log(`judged ${k} judge-${j + 1}/${p.id}`);
        });
      }
      try { await pool(tasks, concurrency); } finally {
        // Aggregate whatever is on disk, so a failed call doesn't leave a stale judged file.
        if (rows.length) write(path.join(out, k === 'class' ? 'class-judged.json' : 'judged.json'), aggregatePrompts(rows));
      }
      if (!llmConfigured()) console.log(`Judge packets in ${out}/judges/${k}. Save each reply as <prompt>.json: {"judge": N, "promptId": ..., "map": <.map.json>, "verdict": <reply JSON>}`);
    }
  },
  async report() {
    const get = (f) => (fs.existsSync(path.join(out, f)) ? read(path.join(out, f)) : {});
    const q = get('scores.json'); const j = get('judged.json');
    const cq = get('class-scores.json'); const cj = get('class-judged.json');
    const byAvg = (jj) => (x, y) => (jj[y]?.avg ?? 0) - (jj[x]?.avg ?? 0);
    const ids = Object.keys(VARIANTS).filter((id) => q[id] || j[id]).sort(byAvg(j));
    const rows = ids.map((id) => {
      const s = q[id]?.summary ?? {}; const r = j[id] ?? {};
      return `| ${id} | ${r.avg ?? '-'} | ${r.spread ?? '-'} | ${DIMENSIONS.map((d) => r.dims?.[d] ?? '-').join(' | ')} | ${s.unknownTokens ?? '-'} | ${s.hardcodedColors ?? '-'} | ${s.hardcodedDims ?? '-'} | ${s.textOnSolid ?? '-'} | ${s.textAsBorder ?? '-'} | ${s.fgAsFill ?? '-'} | ${s.overlayUses ?? '-'} | ${s.themeOverrides ?? '-'} |`;
    });
    const cids = Object.keys(CLASS_VARIANTS).filter((id) => cq[id] || cj[id]).sort(byAvg(cj));
    const crows = cids.map((id) => {
      const s = cq[id]?.summary ?? {}; const r = cj[id] ?? {};
      return `| ${id} | ${r.avg ?? '-'} | ${r.spread ?? '-'} | ${DIMENSIONS.map((d) => r.dims?.[d] ?? '-').join(' | ')} | ${s.classes ?? '-'} | ${s.invalid ?? '-'} | ${s.invalidRate !== undefined ? `${(s.invalidRate * 100).toFixed(1)}%` : '-'} | ${s.numericSpacing ?? '-'} | ${s.arbitrary ?? '-'} | ${s.arbitraryColors ?? '-'} | ${s.palette ?? '-'} | ${s.textOnSolid ?? '-'} |`;
    });
    const note = (jj, id, q) => `- **${id}**: ${q}${jj[id]?.harmful?.length ? `\n  - harmful (first 3 of ${jj[id].harmful.length}): ${jj[id].harmful.slice(0, 3).join(' / ')}` : ''}`;
    const tokenMd = rows.length ? `| Variant | Judge avg /25 | Spread | ${DIMENSIONS.join(' | ')} | Unknown names | Hardcoded colors | Hardcoded dims | Text on solid | Text as border | Fg as fill | Overlay uses | Theme overrides |\n|${'---|'.repeat(16)}\n${rows.join('\n')}\n\n## What each variant tests\n${ids.map((id) => note(j, id, VARIANTS[id].question)).join('\n')}\n` : '';
    const classMd = crows.length ? `\n## Class naming (Tailwind class mode)\n\nCounts are unique classes per answer, summed over prompts. Invalid = produces no CSS in that variant's theme (checked with the Tailwind compiler).\n\n| Variant | Judge avg /25 | Spread | ${DIMENSIONS.join(' | ')} | Classes | Invalid | Invalid rate | Numeric spacing | Arbitrary values | Arbitrary colors | Palette classes | Text on solid |\n|${'---|'.repeat(16)}\n${crows.join('\n')}\n\nMost frequent invalid classes:\n${cids.map((id) => `- ${id}: ${cq[id]?.summary?.topInvalid?.join(', ') || '-'}`).join('\n')}\n\n${cids.map((id) => note(cj, id, CLASS_VARIANTS[id].question)).join('\n')}\n` : '';
    const usage = usageSection();
    write(path.join(out, 'report.md'), `# Token naming vibe test, ${path.basename(out)}\n\n${tokenMd}${classMd}${usage.md}`);
    if (usage.line) console.log(usage.line);
    console.log(`Report: ${path.join(out, 'report.md')}`);
  },
  async all() { for (const s of ['run', 'score', 'judge', 'report']) await steps[s](); },
  async compare() {
    const runs = list('runs');
    if (!runs?.length) throw new Error('compare needs --runs dirA,dirB');
    write(path.join(out, 'combined.md'), compareRuns(runs.map((r) => path.resolve(r))));
    console.log(`Combined: ${path.join(out, 'combined.md')}`);
  },
  async skill() {
    const cases = loadCases();
    const wanted = list('cases');
    const selected = wanted ? cases.filter((item) => wanted.includes(item.id)) : cases;
    if (wanted && selected.length !== wanted.length) {
      const known = new Set(cases.map((item) => item.id));
      throw new Error(`Unknown case: ${wanted.filter((id) => !known.has(id)).join(', ')}`);
    }
    const variantIds = list('variants') ?? ['skill-none', 'skill-full'];
    const judges = Number(opt('judges', 3));
    const classVariant = await prepareClassCurrent(out, {
      seed: opt('seed') ? path.resolve(opt('seed')) : undefined,
      mode: opt('mode', 'dark'),
    });
    const result = await executeSkillEval({ out, cases: selected, variantIds, classVariant, judges, concurrency, usageFile });
    if (result.mode === 'kits') console.log(`No VIBE_API_* env set, wrote kits in ${out}/kits.`);
    else console.log(`Skill eval: ${path.join(out, 'report.md')}`);
  },
};

if (!steps[cmd]) { console.error('usage: cli.mjs <kits|run|score|judge|report|all|compare|skill> [--out dir] [--seed path] [--mode dark|light] [--judges 3] [--kind token|class|all] [--prompts ids] [--cases ids] [--variants ids] [--concurrency n] [--runs dirs]'); process.exit(1); }
await steps[cmd]();
