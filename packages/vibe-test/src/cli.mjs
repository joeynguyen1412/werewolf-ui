#!/usr/bin/env node
// node src/cli.mjs <kits|run|score|judge|report|all> [--out dir] [--seed path] [--mode dark|light] [--judges 3]
// Every API call appends its token usage to <out>/usage.jsonl; `report` adds an estimated cost.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { PROMPTS, baseTokens, variantTokens, writeKits, agentMessages } from './kits.mjs';
import { scoreAnswer, summarize } from './score.mjs';
import { blindMap, judgeMessages, parseVerdict, aggregate, DIMENSIONS } from './judge.mjs';
import { VARIANTS } from './variants.mjs';
import { llmConfigured, chat } from './llm.mjs';
import { summarizeUsage, priceTable } from './pricing.mjs';

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i > -1 ? argv[i + 1] : d; };
const out = path.resolve(opt('out', path.join(import.meta.dirname, '../runs', new Date().toISOString().slice(0, 10))));
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const usageFile = path.join(out, 'usage.jsonl');
const write = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v, null, 2)); };

async function variants() {
  const f = path.join(out, 'variants.json');
  if (fs.existsSync(f)) return read(f);
  const v = variantTokens(await baseTokens({ seed: opt('seed') && path.resolve(opt('seed')), mode: opt('mode', 'dark') }));
  write(f, v);
  return v;
}

function answers() {
  const a = {};
  for (const id of Object.keys(VARIANTS)) for (const p of PROMPTS) {
    const f = path.join(out, 'answers', id, `${p.id}.md`);
    if (fs.existsSync(f)) (a[id] ??= {})[p.id] = fs.readFileSync(f, 'utf8');
  }
  return a;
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
    writeKits(out, await variants());
    console.log(`Kits in ${out}/kits. Paste each into a fresh chat (one chat per variant), save replies to answers/<variant>/<prompt>.md`);
  },
  async run() {
    const v = await variants();
    if (!llmConfigured()) { await steps.kits(); console.log('No VIBE_API_* env set, wrote kits for a manual round instead.'); return; }
    for (const [id, tokens] of Object.entries(v)) for (const p of PROMPTS) {
      const f = path.join(out, 'answers', id, `${p.id}.md`);
      if (fs.existsSync(f)) continue;
      write(f, await chat(agentMessages(tokens, p), { role: 'agent', usageFile, meta: { step: 'run', variant: id, promptId: p.id } }));
      console.log(`answered ${id}/${p.id}`);
    }
  },
  async score() {
    const v = await variants(); const a = answers(); const res = {};
    for (const [id, byPrompt] of Object.entries(a)) {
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
    console.table(Object.fromEntries(Object.entries(res).map(([k, r]) => [k, r.summary])));
  },
  async judge() {
    const v = await variants(); const a = answers(); const ids = Object.keys(a);
    const n = Number(opt('judges', 3)); const verdicts = [];
    if (!Number.isInteger(n) || n < 1) throw new Error(`--judges must be a positive integer, got ${opt('judges')}`);
    for (let j = 0; j < n; j++) {
      const map = blindMap(ids, j);
      const msgs = judgeMessages(map, v, a);
      const f = path.join(out, 'judges', `judge-${j + 1}.json`);
      if (fs.existsSync(f)) { verdicts.push(read(f)); continue; }
      if (!llmConfigured()) { write(path.join(out, 'judges', `judge-${j + 1}.packet.md`), `${msgs[0].content}\n\n${msgs[1].content}`); write(path.join(out, 'judges', `judge-${j + 1}.map.json`), map); continue; }
      const verdict = parseVerdict(await chat(msgs, { role: 'judge', usageFile, meta: { step: 'judge', variant: ids.join(','), promptId: null, judge: j + 1 } }));
      verdicts.push({ map, verdict }); write(f, { map, verdict });
      // Keep judged.json in step with the verdicts on disk, so a later judge failing (rate limit,
      // quota) doesn't leave a stale aggregate from an earlier, shorter round.
      write(path.join(out, 'judged.json'), aggregate(verdicts));
    }
    if (verdicts.length) write(path.join(out, 'judged.json'), aggregate(verdicts));
    else console.log(`Judge packets in ${out}/judges. Save each reply as judge-N.json: {"map": <judge-N.map.json>, "verdict": <reply JSON>}`);
  },
  async report() {
    const q = fs.existsSync(path.join(out, 'scores.json')) ? read(path.join(out, 'scores.json')) : {};
    const j = fs.existsSync(path.join(out, 'judged.json')) ? read(path.join(out, 'judged.json')) : {};
    const ids = Object.keys(VARIANTS).filter((id) => q[id] || j[id]).sort((x, y) => (j[y]?.avg ?? 0) - (j[x]?.avg ?? 0));
    const rows = ids.map((id) => {
      const s = q[id]?.summary ?? {}; const r = j[id] ?? {};
      return `| ${id} | ${r.avg ?? '-'} | ${r.spread ?? '-'} | ${DIMENSIONS.map((d) => r.dims?.[d] ?? '-').join(' | ')} | ${s.unknownTokens ?? '-'} | ${s.hardcodedColors ?? '-'} | ${s.hardcodedDims ?? '-'} | ${s.textOnSolid ?? '-'} | ${s.themeOverrides ?? '-'} |`;
    });
    const notes = ids.map((id) => `- **${id}**: ${VARIANTS[id].question}${j[id]?.harmful?.length ? `\n  - harmful: ${j[id].harmful.join(' / ')}` : ''}`);
    const usage = usageSection();
    write(path.join(out, 'report.md'), `# Token naming vibe test, ${path.basename(out)}\n\n| Variant | Judge avg /25 | Spread | ${DIMENSIONS.join(' | ')} | Unknown names | Hardcoded colors | Hardcoded dims | Text on solid | Theme overrides |\n|${'---|'.repeat(13)}\n${rows.join('\n')}\n\n## What each variant tests\n${notes.join('\n')}\n${usage.md}`);
    if (usage.line) console.log(usage.line);
    console.log(`Report: ${path.join(out, 'report.md')}`);
  },
  async all() { for (const s of ['run', 'score', 'judge', 'report']) await steps[s](); },
};

if (!steps[cmd]) { console.error('usage: cli.mjs <kits|run|score|judge|report|all> [--out dir] [--seed path] [--mode dark|light] [--judges 3]'); process.exit(1); }
await steps[cmd]();
