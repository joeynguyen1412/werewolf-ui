// Design-skill eval. Cases live in skills/werewolf-design/evals/cases.json.
// Machine counts come from class-score.mjs and, when WOLF_LINT is set, from that command.
// Judges and run-to-run noise come from judge.mjs and compare.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { classDoc, classList, solidPairs, textColorClasses, themeCss } from './classes.mjs';
import { scoreClassAnswer, summarizeClass } from './class-score.mjs';
import { blindMap, parseVerdict, skillJudgeMessages, aggregateSkill } from './judge.mjs';
import { llmConfigured, chat as llmChat, READ_FILE_TOOL, skillFolderReader } from './llm.mjs';
import { SKILL_VARIANTS, SKILL_DIR, CASES_FILE, REFERENCE_FILES } from './skill-variants.mjs';

export const RULES = Array.from({ length: 31 }, (_, i) => i + 1);
export const FAILURES = ['Crowded', 'Boxed', 'Flat', 'Invented', 'Frozen', 'Generic'];
export const LINT_CODES = ['WW_COLOR_LITERAL', 'WW_TOKEN_UNKNOWN', 'WW_TOKEN_PROPERTY', 'WW_CLASS_REMOVED', 'WW_SPACING', 'WW_OPACITY', 'WW_DARK_VARIANT', 'WW_SIZE', 'WW_SOLID_PAIR', 'WW_VIEWPORT_HEIGHT', 'WW_PLACEHOLDER', 'WW_TRANSITION', 'WW_Z_INDEX', 'WW_SURFACE', 'WW_SHADOW_BORDER', 'WW_GLASS'];
export const RENDER_FINDINGS = ['overflow', 'small-target', 'heading-in-picture', 'hidden-text', 'near-tangent', 'reduced-motion', 'page-error'];

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateCases(doc) {
  const errors = [];
  const cases = doc?.cases;
  if (!Array.isArray(cases) || cases.length < 10 || cases.length > 30) errors.push('cases must be an array of 10 to 30 cases');
  if (!Array.isArray(cases)) return errors;
  const ids = new Set();
  const rules = new Set();
  const failures = new Set();
  const narrow = new Set();
  for (const item of cases) {
    const id = item?.id ?? '(missing id)';
    if (typeof item?.id !== 'string' || !KEBAB.test(item.id)) errors.push(`${id}: id must be kebab-case`);
    else if (ids.has(item.id)) errors.push(`${id}: duplicate id`);
    else ids.add(item.id);
    if (typeof item.prompt !== 'string' || item.prompt.trim().length < 40) errors.push(`${id}: prompt is missing`);
    if (!Array.isArray(item.rules) || item.rules.length < 1 || item.rules.some((n) => !RULES.includes(n))) errors.push(`${id}: rules must be numbers from 1 to 31`);
    else item.rules.forEach((n) => rules.add(n));
    if (item.failure !== undefined && !FAILURES.includes(item.failure)) errors.push(`${id}: failure must be one of ${FAILURES.join(', ')}`);
    if (item.failure) failures.add(item.failure);
    if (item.narrow !== undefined && !['component', 'review'].includes(item.narrow)) errors.push(`${id}: narrow must be component or review`);
    if (item.narrow) narrow.add(item.narrow);
    if (!Array.isArray(item.references) || item.references.some((file) => !REFERENCE_FILES.includes(file))) errors.push(`${id}: references must be skill reference paths`);
    const lint = item.machine?.lint;
    const render = item.machine?.render;
    if (!Array.isArray(lint) || !Array.isArray(render)) errors.push(`${id}: machine needs lint and render arrays`);
    else {
      if (lint.some((code) => !LINT_CODES.includes(code))) errors.push(`${id}: unknown lint code`);
      if (render.some((name) => !RENDER_FINDINGS.includes(name))) errors.push(`${id}: unknown render finding`);
    }
    if (!Array.isArray(item.judge) || item.judge.length < 1) errors.push(`${id}: judge needs one question per judged rule`);
    else for (const question of item.judge) {
      if (!item.rules?.includes(question?.rule) || typeof question.question !== 'string' || !question.question.trim()) errors.push(`${id}: each judge line needs a rule from this case and a question`);
    }
  }
  for (const n of RULES) if (!rules.has(n)) errors.push(`rule ${n} is in no case`);
  for (const name of FAILURES) if (!failures.has(name)) errors.push(`${name} is the trap of no case`);
  if (!narrow.has('component')) errors.push('no narrow component case');
  if (!narrow.has('review')) errors.push('no narrow review case');
  return errors;
}

const CHECKED_BY = /^Checked by:\s*(.+)$/m;

/** Rule number to the Checked by line in the reference files. Missing lines are not recorded. */
export function loadCheckedBy(root = SKILL_DIR) {
  const checks = new Map();
  for (const file of REFERENCE_FILES) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    for (const part of text.split(/^### /m).slice(1)) {
      const number = /^(\d+)\./.exec(part);
      const line = CHECKED_BY.exec(part);
      if (number && line) checks.set(Number(number[1]), line[1].trim());
    }
  }
  return checks;
}

/** A judge question is asked when the rule's line includes judgment, or when the line is missing. */
export function judgeQuestions(evalCase, checks) {
  return evalCase.judge.filter((item) => {
    const line = checks.get(item.rule);
    return !line || line.includes('judgment');
  });
}

export function loadCases(file = CASES_FILE) {
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const errors = validateCases(doc);
  if (errors.length) throw new Error(`Invalid skill eval cases:\n${errors.join('\n')}`);
  return doc.cases;
}

export const SKILL_AGENT_SYSTEM = `You are a front-end developer who knows Tailwind CSS v4 and React.
This project's Tailwind theme removes the default color palette, border radius, shadow, font weight and font size scales. Those classes produce no CSS.
You are given the theme's utility classes. Reply with ONE fenced tsx block: one React component, styled with className.
No style attributes, no hex colors, no style tag.
When design rules are included, follow them.
When a read_file tool is available, open the reference files the rules name before you write the component. Paths are relative to the skill folder, such as references/type.md.
A task that says to review is the exception: reply in markdown, name the failure and the rule numbers, and do not rewrite the component.`;

export function skillAgentMessages(list, evalCase, rules) {
  const rulesBlock = rules ? `\n\nRules:\n\n${rules}` : '';
  return [
    { role: 'system', content: SKILL_AGENT_SYSTEM },
    { role: 'user', content: `Classes:\n\n${classDoc(list)}${rulesBlock}\n\nTask (${evalCase.id}): ${evalCase.prompt}` },
  ];
}

export function extractTsxCode(markdown) {
  const blocks = [...String(markdown).matchAll(/```(?:tsx|jsx|ts|js)\s*\n([\s\S]*?)```/gi)].map((m) => m[1]);
  return blocks.length ? `${blocks.join('\n\n')}\n` : null;
}

export function runWolfLint(file, env = process.env) {
  if (!env.WOLF_LINT) return null;
  let target = file;
  let cwd;
  let tmpDir;
  if (/\.md$/i.test(file) && fs.existsSync(file)) {
    const code = extractTsxCode(fs.readFileSync(file, 'utf8'));
    if (!code) return { diagnostics: [] };
    tmpDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ww-vibe-lint-')));
    target = 'answer.tsx';
    cwd = tmpDir;
    fs.writeFileSync(path.join(tmpDir, target), code);
  }
  const cmd = cwd ? `${env.WOLF_LINT} ${JSON.stringify(target)} --cwd ${JSON.stringify(cwd)}` : `${env.WOLF_LINT} ${JSON.stringify(target)}`;
  try {
    return JSON.parse(execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  } catch (error) {
    const stdout = error.stdout?.toString?.() ?? '';
    try { return JSON.parse(stdout); } catch { return { error: String(error.message).slice(0, 200) }; }
  } finally {
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function lintCodeList(report) {
  if (!report || report.error) return [];
  const diagnostics = report.diagnostics ?? report.data?.diagnostics ?? [];
  return diagnostics.map((item) => item.code).filter(Boolean);
}

/** Codes in `expected` that the lint report contains, and the ones it does not. */
export function lintAbsence(present, expected) {
  return {
    hit: expected.filter((code) => present.includes(code)),
    clear: expected.filter((code) => !present.includes(code)),
  };
}

function writeFile(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2));
}

async function pool(tasks, n) {
  let i = 0;
  let err = null;
  await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, async () => {
    while (i < tasks.length && !err) {
      const task = tasks[i++];
      try { await task(); } catch (error) { err ??= error; }
    }
  }));
  if (err) throw err;
}

function kitMarkdown(messages) {
  return messages.map((message) => `<!-- ${message.role} -->\n${message.content}\n`).join('\n');
}

export async function prepareClassCurrent(out, { seed, mode = 'dark' } = {}) {
  const { baseTokens } = await import('./kits.mjs');
  const { classChecker } = await import('./tailwind-check.mjs');
  const { tokens, tailwindCss } = await baseTokens({ seed, mode, withCss: true });
  const names = Object.keys(tokens);
  const cssPath = path.join(out, 'classes', 'class-current.css');
  writeFile(cssPath, themeCss(tailwindCss, names, { short: false }));
  return {
    list: classList(tokens),
    solids: solidPairs(names),
    textColors: textColorClasses(names),
    cssPath,
    valid: await classChecker(cssPath),
  };
}

/**
 * One skill-eval round. `classVariant` is the class-current theme: { list, valid, solids, textColors }.
 * `chat` defaults to the OpenAI-compatible client. Returns { mode: 'kits' } when no API is configured.
 */
export async function executeSkillEval({
  out,
  cases,
  variantIds,
  classVariant,
  chat = llmChat,
  judges = 1,
  concurrency = 1,
  usageFile = path.join(out, 'usage.jsonl'),
  wolfLint = runWolfLint,
  skillRoot = SKILL_DIR,
  checks = loadCheckedBy(),
  env = process.env,
} = {}) {
  const ids = variantIds.filter((id) => SKILL_VARIANTS[id]);
  const unknown = variantIds.filter((id) => !SKILL_VARIANTS[id]);
  if (unknown.length) throw new Error(`Unknown skill variant: ${unknown.join(', ')}`);
  if (!ids.length) throw new Error('Choose at least one skill variant');
  if (!Number.isInteger(judges) || judges < 1) throw new Error(`--judges must be a positive integer, got ${judges}`);

  const live = chat === llmChat ? llmConfigured(env) : true;
  if (!live) {
    for (const id of ids) for (const evalCase of cases) {
      const messages = skillAgentMessages(classVariant.list, evalCase, SKILL_VARIANTS[id].skill());
      writeFile(path.join(out, 'kits', id, `${evalCase.id}.md`), kitMarkdown(messages));
    }
    return { mode: 'kits' };
  }

  const tasks = [];
  const reads = {};
  for (const id of ids) for (const evalCase of cases) {
    const answerFile = path.join(out, 'answers', id, `${evalCase.id}.md`);
    if (fs.existsSync(answerFile)) continue;
    tasks.push(async () => {
      const opened = [];
      const variant = SKILL_VARIANTS[id];
      const messages = skillAgentMessages(classVariant.list, evalCase, variant.skill());
      const tool = variant.readFiles ? {
        tools: [READ_FILE_TOOL],
        callTool: skillFolderReader(skillRoot, opened),
      } : {};
      const text = await chat(messages, { role: 'agent', usageFile, meta: { step: 'skill', variant: id, promptId: evalCase.id }, ...tool });
      writeFile(answerFile, text);
      if (variant.readFiles) {
        reads[id] ??= {};
        reads[id][evalCase.id] = opened;
        writeFile(path.join(out, 'reads', id, `${evalCase.id}.json`), { opened });
      }
      console.log(`answered ${id}/${evalCase.id}${opened.length ? ` opened ${opened.join(', ')}` : ''}`);
    });
  }
  await pool(tasks, concurrency);

  const answers = {};
  for (const id of ids) for (const evalCase of cases) {
    const file = path.join(out, 'answers', id, `${evalCase.id}.md`);
    if (fs.existsSync(file)) (answers[id] ??= {})[evalCase.id] = fs.readFileSync(file, 'utf8');
  }

  const scored = {};
  for (const id of ids) {
    const scores = cases.filter((evalCase) => answers[id]?.[evalCase.id]).map((evalCase) => {
      const file = path.join(out, 'answers', id, `${evalCase.id}.md`);
      const classScore = scoreClassAnswer(answers[id][evalCase.id], classVariant, { promptId: evalCase.id });
      const lintReport = wolfLint(file, env);
      const present = lintCodeList(lintReport);
      return {
        ...classScore,
        caseId: evalCase.id,
        lint: lintAbsence(present, evalCase.machine.lint),
        lintRan: Boolean(env.WOLF_LINT) || lintReport !== null,
        render: { status: 'not-run', expected: evalCase.machine.render },
      };
    });
    const summary = summarizeClass(scores);
    summary.lintHits = scores.reduce((sum, score) => sum + score.lint.hit.length, 0);
    summary.renderChecked = false;
    scored[id] = { summary, scores };
  }
  writeFile(path.join(out, 'skill-scores.json'), scored);

  const judgeRows = [];
  const judgeTasks = [];
  const presentIds = ids.filter((id) => answers[id] && cases.every((evalCase) => answers[id][evalCase.id]));
  if (presentIds.length >= 2) {
    for (let j = 0; j < judges; j++) for (const evalCase of cases) {
      const asked = { ...evalCase, judge: judgeQuestions(evalCase, checks) };
      if (!asked.judge.length) continue;
      const map = blindMap(presentIds, j + cases.indexOf(evalCase));
      const file = path.join(out, 'judges', 'skill', `judge-${j + 1}`, `${evalCase.id}.json`);
      if (fs.existsSync(file)) { judgeRows.push(JSON.parse(fs.readFileSync(file, 'utf8'))); continue; }
      const messages = skillJudgeMessages(map, Object.fromEntries(presentIds.map((id) => [id, answers[id][evalCase.id]])), asked);
      judgeTasks.push(async () => {
        let verdict;
        let text = '';
        for (let attempt = 0; attempt < 3 && !verdict; attempt++) {
          text = await chat(messages, { role: 'judge', usageFile, meta: { step: 'skill-judge', variant: presentIds.join(','), promptId: evalCase.id, judge: j + 1 } });
          try { verdict = parseVerdict(text); } catch { if (attempt < 2) console.error(`judge ${j + 1} ${evalCase.id}: reply was not JSON, asking again`); }
        }
        if (!verdict) {
          writeFile(file.replace(/\.json$/, '.raw.txt'), text ?? '');
          throw new Error(`judge ${j + 1} ${evalCase.id}: reply was not JSON 3 times`);
        }
        const row = { judge: j + 1, caseId: evalCase.id, map, verdict };
        judgeRows.push(row);
        writeFile(file, row);
        console.log(`judged skill judge-${j + 1}/${evalCase.id}`);
      });
    }
  }
  await pool(judgeTasks, concurrency);
  const judged = judgeRows.length ? aggregateSkill(judgeRows) : {};
  if (judgeRows.length) writeFile(path.join(out, 'skill-judged.json'), judged);

  const lines = ['# Design skill eval', '', `| Variant | Judge yes % | Spread | Invalid classes | Numeric spacing | Palette | Lint hits | Render |`, `| --- | --- | --- | --- | --- | --- | --- | --- |`];
  for (const id of ids) {
    const summary = scored[id]?.summary ?? {};
    const judge = judged[id] ?? {};
    lines.push(`| ${id} | ${judge.avg ?? '-'} | ${judge.spread ?? '-'} | ${summary.invalid ?? '-'} | ${summary.numericSpacing ?? '-'} | ${summary.palette ?? '-'} | ${summary.lintHits ?? '-'} | ${summary.renderChecked ? 'ran' : 'not run'} |`);
  }
  lines.push('', 'Render findings in a case are not checked here. `npx werewolf-ui check` needs a running page.', '');
  writeFile(path.join(out, 'report.md'), lines.join('\n'));
  return { mode: 'run', scored, judged, reads };
}
