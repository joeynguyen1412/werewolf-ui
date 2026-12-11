import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { skillText } from '../src/classes.mjs';
import { aggregateSkill, skillJudgeMessages } from '../src/judge.mjs';
import { compareRuns, judgeNoise } from '../src/compare.mjs';
import { chat as llmChat, skillFolderReader } from '../src/llm.mjs';
import { SKILL_VARIANTS } from '../src/skill-variants.mjs';
import {
  FAILURES, RULES, executeSkillEval, extractTsxCode, judgeQuestions, lintAbsence, lintCodeList, loadCases, loadCheckedBy, runWolfLint, skillAgentMessages, validateCases,
} from '../src/skill-eval.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ww-skill-'));

const classVariant = {
  list: [{ cls: 'bg-accent', value: 'accent' }, { cls: 'h-element-md', value: '32px' }, { cls: 'text-text-on-accent', value: 'on accent' }],
  valid: () => true,
  solids: { 'bg-accent': ['text-text-on-accent'] },
  textColors: ['text-text-on-accent'],
};

const answer = '```tsx\nexport function Save(){return <button className="h-element-md bg-accent text-text-on-accent">Save</button>}\n```';

test('cases.json covers rules 1 to 31, the six failures, and both narrow cases', () => {
  const cases = loadCases();
  assert.equal(validateCases({ cases }).length, 0);
  assert.ok(cases.length >= 10 && cases.length <= 30);
  const ids = new Set(cases.map((item) => item.id));
  for (const id of ['refine-bolder', 'refine-quieter', 'refine-polish', 'native-ios-settings']) assert.ok(ids.has(id), id);
  const rules = new Set(cases.flatMap((item) => item.rules));
  assert.deepEqual([...rules].sort((a, b) => a - b), RULES);
  assert.deepEqual([...new Set(cases.map((item) => item.failure).filter(Boolean))].sort(), [...FAILURES].sort());
  assert.ok(cases.some((item) => item.narrow === 'component'));
  assert.ok(cases.some((item) => item.narrow === 'review'));
});

test('validateCases rejects a broken case', () => {
  const doc = { cases: loadCases() };
  const broken = structuredClone(doc);
  broken.cases[0].rules = [99];
  broken.cases[0].failure = 'Loud';
  broken.cases[0].references = ['nope.md'];
  broken.cases[0].machine = { lint: ['WW_NOPE'], render: ['nope'] };
  const errors = validateCases(broken);
  assert.ok(errors.some((line) => line.includes('rules')));
  assert.ok(errors.some((line) => line.includes('failure')));
  assert.ok(errors.some((line) => line.includes('references')));
  assert.ok(errors.some((line) => line.includes('lint')));
  assert.ok(errors.some((line) => line.includes('render')));
  for (const item of broken.cases) {
    delete item.failure;
    delete item.narrow;
  }
  const missing = validateCases(broken);
  assert.ok(missing.some((line) => line.includes('Crowded')));
  assert.ok(missing.some((line) => line.includes('narrow component')));
  assert.ok(missing.some((line) => line.includes('narrow review')));
});

test('skill-none is empty and skill-full is the shipped skill', () => {
  assert.equal(SKILL_VARIANTS['skill-none'].skill(), '');
  assert.equal(SKILL_VARIANTS['skill-none'].readFiles, false);
  assert.equal(SKILL_VARIANTS['skill-full'].skill(), skillText());
  assert.equal(SKILL_VARIANTS['skill-full'].readFiles, false);
  assert.equal(SKILL_VARIANTS['skill-router'].readFiles, false);
  assert.equal(SKILL_VARIANTS['skill-routed'].readFiles, true);
  assert.doesNotMatch(SKILL_VARIANTS['skill-router'].skill(), /### 17\. Element sizes/);
  assert.match(SKILL_VARIANTS['skill-routed'].skill(), /## Which file to read/);
  const evalCase = loadCases().find((item) => item.id === 'button-loading');
  const full = skillAgentMessages(classVariant.list, evalCase, SKILL_VARIANTS['skill-full'].skill()).map((message) => message.content).join('\n');
  const none = skillAgentMessages(classVariant.list, evalCase, SKILL_VARIANTS['skill-none'].skill()).map((message) => message.content).join('\n');
  assert.match(full, /### 17\. Element sizes/);
  assert.doesNotMatch(none, /### 17\. Element sizes/);
  assert.match(none, /Task \(button-loading\)/);
});

test('the skill judge packet hides variant names', () => {
  const evalCase = loadCases().find((item) => item.id === 'button-loading');
  const messages = skillJudgeMessages(
    { P: 'skill-none', Q: 'skill-full' },
    { 'skill-none': 'answer none', 'skill-full': 'answer full' },
    evalCase,
  );
  const text = messages.map((message) => message.content).join('\n');
  assert.match(text, /## Set P/);
  assert.match(text, /answer none/);
  assert.match(text, /13\. /);
  assert.doesNotMatch(text, /skill-none|skill-full/);
});

test('aggregateSkill reports a yes rate in percent', () => {
  const rows = [
    { judge: 1, caseId: 'button-loading', map: { P: 'skill-none', Q: 'skill-full' }, verdict: { P: { 13: true, 14: true }, Q: { 13: false, 14: 'yes' } } },
    { judge: 2, caseId: 'button-loading', map: { P: 'skill-full', Q: 'skill-none' }, verdict: { P: { 13: false, 14: false }, Q: { 13: true, 14: true } } },
  ];
  const scored = aggregateSkill(rows);
  assert.equal(scored['skill-none'].avg, 100);
  assert.equal(scored['skill-none'].spread, 0);
  assert.equal(scored['skill-full'].avg, 25);
  assert.equal(scored['skill-full'].spread, 50);
  assert.equal(judgeNoise(scored, { 'skill-none': { avg: 90 }, 'skill-full': { avg: 25 } }).mean, 5);
});

test('Checked by lines keep a judge question only when the line includes judgment', () => {
  const checks = loadCheckedBy();
  assert.equal(checks.size, 31);
  assert.equal(checks.get(3), 'judgment');
  assert.equal(checks.get(4), 'lint WW_CLASS_REMOVED, judgment');
  assert.equal(checks.get(17), 'lint WW_SIZE, judgment');
  assert.equal(checks.get(20), 'lint WW_OPACITY, judgment');
  for (const line of checks.values()) assert.equal(line.includes('render check'), false);
  const evalCase = { judge: [{ rule: 17, question: 'size' }, { rule: 3, question: 'tracking' }] };
  assert.deepEqual(judgeQuestions(evalCase, new Map([[17, 'lint WW_SIZE'], [3, 'judgment']])).map((item) => item.rule), [3]);
  assert.deepEqual(judgeQuestions(evalCase, checks).map((item) => item.rule), [17, 3]);
});

test('lint codes come from either envelope, and expected codes that appear are hits', () => {
  assert.deepEqual(lintCodeList({ diagnostics: [{ code: 'WW_OPACITY' }] }), ['WW_OPACITY']);
  assert.deepEqual(lintCodeList({ data: { diagnostics: [{ code: 'WW_SIZE' }] } }), ['WW_SIZE']);
  assert.deepEqual(lintCodeList({ error: 'no' }), []);
  assert.deepEqual(lintAbsence(['WW_OPACITY'], ['WW_SIZE', 'WW_OPACITY']), { hit: ['WW_OPACITY'], clear: ['WW_SIZE'] });
  assert.equal(extractTsxCode('```tsx\nconst A = () => <div />;\n```'), 'const A = () => <div />;\n\n');
  const dir = tmp();
  const md = path.join(dir, 'v1.md');
  fs.writeFileSync(md, '```tsx\nexport const A = () => <div className="rounded-container border border-border bg-background-surface"><div className="border border-border bg-background-raised shadow-high" /><div className="backdrop-blur-lg" /></div>;\n```\n');
  const cli = path.resolve(import.meta.dirname, '../../cli/dist/cli.mjs');
  if (fs.existsSync(cli)) {
    const report = runWolfLint(md, { WOLF_LINT: `node ${JSON.stringify(cli)} lint --json` });
    const codes = lintCodeList(report);
    assert.ok(codes.includes('WW_SURFACE'), JSON.stringify(report));
    assert.ok(codes.includes('WW_SHADOW_BORDER'), JSON.stringify(report));
    assert.ok(codes.includes('WW_GLASS'), JSON.stringify(report));
  }
});

test('read_file stays inside the skill folder and does not log a refusal', () => {
  const root = tmp();
  fs.writeFileSync(path.join(root, 'SKILL.md'), 'router');
  fs.mkdirSync(path.join(root, 'references'));
  fs.writeFileSync(path.join(root, 'references/type.md'), 'type');
  fs.mkdirSync(path.join(root, 'evals'));
  fs.writeFileSync(path.join(root, 'evals/cases.json'), '{}');
  const opened = [];
  const read = skillFolderReader(root, opened);
  assert.equal(read('read_file', { path: 'references/type.md' }), 'type');
  assert.deepEqual(opened, ['references/type.md']);
  assert.throws(() => read('read_file', { path: '../SKILL.md' }), /skill folder/);
  assert.throws(() => read('read_file', { path: '/etc/passwd' }), /skill folder/);
  assert.throws(() => read('read_file', { path: 'evals/cases.json' }), /evals is not part of the installed skill/);
  assert.throws(() => read('read_file', { path: 'missing.md' }), /No such file: missing.md/);
  assert.deepEqual(opened, ['references/type.md']);
});

test('executeSkillEval writes answers, scores, a blind judge, and opened files', async () => {
  const id = 'skill-read-test';
  SKILL_VARIANTS[id] = { question: 'test', skill: () => 'router only', readFiles: true };
  const root = tmp();
  fs.writeFileSync(path.join(root, 'SKILL.md'), 'router');
  const out = tmp();
  const evalCase = loadCases().find((item) => item.id === 'button-loading');
  try {
    const result = await executeSkillEval({
      out,
      cases: [evalCase],
      variantIds: ['skill-none', id],
      classVariant,
      judges: 1,
      skillRoot: root,
      wolfLint: () => ({ diagnostics: [{ code: 'WW_OPACITY' }] }),
      chat: async (messages, opts) => {
        if (opts.role === 'judge') return '{"P":{"13":true,"14":true,"17":true},"Q":{"13":false,"14":false,"17":true}}';
        if (opts.tools) await opts.callTool('read_file', { path: 'SKILL.md' });
        return answer;
      },
    });
    assert.equal(result.mode, 'run');
    assert.match(fs.readFileSync(path.join(out, 'answers/skill-none/button-loading.md'), 'utf8'), /Save/);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'reads', id, 'button-loading.json'), 'utf8')).opened, ['SKILL.md']);
    assert.equal(fs.existsSync(path.join(out, 'reads/skill-none/button-loading.json')), false);
    const scores = JSON.parse(fs.readFileSync(path.join(out, 'skill-scores.json'), 'utf8'));
    assert.equal(scores['skill-none'].summary.lintHits, 1);
    assert.equal(scores['skill-none'].summary.invalid, 0);
    assert.equal(scores['skill-none'].summary.renderChecked, false);
    assert.deepEqual(scores['skill-none'].scores[0].lint, { hit: ['WW_OPACITY'], clear: ['WW_SIZE'] });
    const judged = JSON.parse(fs.readFileSync(path.join(out, 'skill-judged.json'), 'utf8'));
    assert.equal(judged['skill-none'].avg, 100);
    assert.equal(judged[id].avg, 33.33);
    assert.match(fs.readFileSync(path.join(out, 'report.md'), 'utf8'), /not run/);
    const judgePacket = JSON.parse(fs.readFileSync(path.join(out, 'judges/skill/judge-1/button-loading.json'), 'utf8'));
    assert.equal(judgePacket.map.P, 'skill-none');
    assert.doesNotMatch(JSON.stringify(judgePacket.verdict), /skill-none/);
  } finally {
    delete SKILL_VARIANTS[id];
  }
});

test('without an API the skill command path writes kits and does not score', async () => {
  const out = tmp();
  const evalCase = loadCases().find((item) => item.id === 'button-loading');
  const result = await executeSkillEval({
    out,
    cases: [evalCase],
    variantIds: ['skill-none', 'skill-full'],
    classVariant,
    chat: llmChat,
    env: {},
  });
  assert.equal(result.mode, 'kits');
  const kit = fs.readFileSync(path.join(out, 'kits/skill-none/button-loading.md'), 'utf8');
  assert.match(kit, /<!-- system -->/);
  assert.doesNotMatch(kit, /### 17\. Element sizes/);
  const full = fs.readFileSync(path.join(out, 'kits/skill-full/button-loading.md'), 'utf8');
  assert.match(full, /### 17\. Element sizes/);
  assert.equal(fs.existsSync(path.join(out, 'skill-scores.json')), false);
});

test('compareRuns reads skill judged averages and lint hits', () => {
  const a = tmp();
  const b = tmp();
  fs.writeFileSync(path.join(a, 'skill-judged.json'), JSON.stringify({ 'skill-none': { avg: 40, spread: 2 }, 'skill-full': { avg: 80, spread: 1 } }));
  fs.writeFileSync(path.join(b, 'skill-judged.json'), JSON.stringify({ 'skill-none': { avg: 50, spread: 3 }, 'skill-full': { avg: 80, spread: 0 } }));
  fs.writeFileSync(path.join(a, 'skill-scores.json'), JSON.stringify({ 'skill-none': { summary: { invalid: 4, numericSpacing: 1, palette: 2, lintHits: 3 } } }));
  fs.writeFileSync(path.join(b, 'skill-scores.json'), JSON.stringify({ 'skill-none': { summary: { invalid: 5, numericSpacing: 0, palette: 2, lintHits: 1 } } }));
  const md = compareRuns([a, b]);
  assert.match(md, /## Skill variants/);
  assert.match(md, /skill-full \| judge yes % \(spread\) \| 80 \(1\) \| 80 \(0\)/);
  assert.match(md, /skill-none \| lint hits \| 3 \| 1/);
  assert.match(md, /Skill variants/);
  assert.match(md, /5 \/ 10 \(2\)/);
});
