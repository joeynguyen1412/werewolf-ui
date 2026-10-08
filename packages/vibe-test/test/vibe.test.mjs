import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreAnswer } from '../src/score.mjs';
import { VARIANTS, solidNames } from '../src/variants.mjs';
import { blindMap, aggregate, aggregatePrompts, judgePromptMessages } from '../src/judge.mjs';
import { judgeNoise } from '../src/compare.mjs';
import { baseTokens, variantTokens, agentMessages, PROMPTS } from '../src/kits.mjs';
import { scoreAnswer as score, summarize } from '../src/score.mjs';

const T = { 'color-text-primary': '#fff', 'color-blue': '#4c9fff', 'color-background-blue': '#12253c', 'color-text-blue': '#5fa1f3', 'radius-element': '8px' };

test('catches unknown names, hardcodes and text on a solid', () => {
  const answer = '```html\n<style>\n.a{color:var(--color-text-primary);background:var(--color-blue);border-radius:6px}\n.b{color:#333;background:var(--color-bg-blue)}\n@media (min-width:600px){.c{border-radius:var(--radius-element)}}\n</style>\n```';
  const s = scoreAnswer(answer, T);
  assert.deepEqual(s.unknownTokens, ['color-bg-blue']);
  assert.equal(s.hardcodedColors, 1);
  assert.equal(s.hardcodedDims, 1);
  assert.equal(s.textOnSolid.length, 1);
  assert.equal(s.tokensUsed, 3);
});

test('badge on background + text pair is not a violation', () => {
  const s = scoreAnswer('<style>.ok{background:var(--color-background-blue);color:var(--color-text-blue)}</style>', T);
  assert.equal(s.textOnSolid.length, 0);
  assert.equal(s.hardcodedColors, 0);
});

test('locally declared custom properties are not unknown tokens', () => {
  const s = scoreAnswer('<style>.b{--badge-bg:var(--color-background-blue);background:var(--badge-bg);color:var(--nope)}</style>', T);
  assert.deepEqual(s.unknownTokens, ['nope']);
});

test('text on a solid set by a modifier rule is caught through the HTML', () => {
  const html = '<style>.avatar{color:var(--color-text-primary)}.avatar--blue{background:var(--color-blue)}.dot{background:var(--color-blue)}.ok{background:var(--color-background-blue)}</style>'
    + '<div class="avatar avatar--blue">AB<span class="dot"></span></div><span class="ok avatar">CD</span>';
  const s = scoreAnswer(html, T);
  assert.deepEqual(s.textOnSolid, ['.avatar--blue on --color-blue']);
});

test('attribute and pseudo-class selectors match, pseudo-elements do not', () => {
  const html = '<style>.a[data-u="x"]{background:var(--color-blue)}.b:hover{background:var(--color-blue)}.c::before{background:var(--color-blue)}</style>'
    + '<i class="a" data-u="x">X</i><i class="a" data-u="y">Y</i><i class="b">B</i><i class="c">C</i>';
  assert.deepEqual(scoreAnswer(html, T).textOnSolid, ['.a[data-u="x"] on --color-blue', '.b:hover on --color-blue']);
});

test('p09: status solid with its own on-* token is allowed, hue solids and wrong pairs are not', () => {
  const S = { ...T, 'color-danger': '#e72c35', 'color-text-on-danger': '#0a0a0a', 'color-icon-on-danger': '#0a0a0a', 'color-success': '#2fa36b', 'color-text-on-success': '#0a0a0a' };
  const ok = '<style>.btn{border-radius:var(--radius-element)}.btn--danger{background:var(--color-danger);color:var(--color-text-on-danger)}'
    + '.split{background:var(--color-danger)}.split{color:var(--color-text-on-danger)}</style>'
    + '<div class="dialog"><button class="btn btn--danger">Delete</button><button class="split">Remove</button></div>';
  assert.deepEqual(scoreAnswer(ok, S, { promptId: 'p09-dialog' }).textOnSolid, []);
  const bad = '<style>.d1{background:var(--color-danger);color:var(--color-text-primary)}'
    + '.d2{background:var(--color-danger);color:var(--color-text-on-success)}'
    + '.h{background:var(--color-blue);color:var(--color-text-on-danger)}</style>'
    + '<button class="d1">Delete</button><button class="d2">Delete</button><span class="h">AB</span>';
  assert.deepEqual(scoreAnswer(bad, S).textOnSolid, ['.d1 on --color-danger', '.d2 on --color-danger', '.h on --color-blue']);
});

test('accent is a solid: text-primary on a primary button is caught, on-accent is allowed', () => {
  const A = { ...T, 'color-accent': '#f5f5f5', 'color-accent-muted': '#2a2a2a', 'color-text-on-accent': '#0a0a0a', 'color-icon-on-accent': '#0a0a0a', 'color-text-accent': '#f5f5f5' };
  assert.ok(solidNames(A).includes('color-accent'));
  assert.ok(!solidNames(A).includes('color-accent-muted'));
  const bad = '<style>.btn--primary{background:var(--color-accent);color:var(--color-text-primary)}'
    + '.ghost{background:var(--color-accent);color:var(--color-text-accent)}</style>'
    + '<button class="btn--primary">Save</button><button class="ghost">Go</button>';
  assert.deepEqual(scoreAnswer(bad, A).textOnSolid, ['.btn--primary on --color-accent', '.ghost on --color-accent']);
  const ok = '<style>.btn{color:var(--color-text-on-accent)}.btn--primary{background:var(--color-accent)}</style>'
    + '<button class="btn btn--primary">Save</button>';
  assert.deepEqual(scoreAnswer(ok, A).textOnSolid, []);
});

test('theme prompt counts declared overrides of real tokens only', () => {
  const s = scoreAnswer('<style>[data-theme=light]{--color-blue:#0a7;--color-made-up:#000}</style>', T, { promptId: 'p10-theme' });
  assert.equal(s.themeOverrides, 1);
});

test('Latin square: every variant lands in a different slot for each judge', () => {
  const ids = Object.keys(VARIANTS);
  const maps = [0, 1, 2].map((j) => blindMap(ids, j));
  for (const id of ids) {
    const slots = maps.map((m) => Object.keys(m).find((k) => m[k] === id));
    assert.equal(new Set(slots).size, 3, id);
  }
});

test('aggregate unblinds and averages totals', () => {
  const v = { discoverability: 4, coverage: 4, correctness: 5, maintainability: 4, consistency: 5 };
  const r = aggregate([{ map: { P: 'a' }, verdict: { P: v } }, { map: { Q: 'a' }, verdict: { Q: { ...v, coverage: 2 } } }]);
  assert.equal(r.a.avg, 21);
  assert.equal(r.a.spread, 2);
});

test('variants build from the real token set and change one decision each', async () => {
  const base = await baseTokens();
  const v = variantTokens(base);
  assert.ok(base['color-background-page'] && base['color-blue'], 'baseline has current names');
  assert.ok(v['bg-ordinal']['color-background'] && !v['bg-ordinal']['color-background-page']);
  assert.ok(v['hue-fill-prefix']['color-fill-blue'] && !v['hue-fill-prefix']['color-blue']);
  assert.equal(v['icon-split']['color-icon-blue'], base['color-text-blue']);
  assert.ok(v['status-error']['color-text-error'] && !v['status-error']['color-text-danger']);
  assert.ok(solidNames(v['hue-fill-prefix']).includes('color-fill-red'));
  assert.equal(PROMPTS.length, 10);
});

test('hue solid with its own text-on-<hue> token is allowed only when the token exists', () => {
  const H = { ...T, 'color-text-on-blue': '#0a0a0a' };
  const css = '<style>.av{background:var(--color-blue);color:var(--color-text-on-blue)}</style><span class="av">AB</span>';
  assert.deepEqual(scoreAnswer(css, H).textOnSolid, []);
  assert.equal(scoreAnswer(css, T).textOnSolid.length, 1, 'r1 token set had no text-on-<hue>');
});

test('text tokens as borders and foreground tokens as fills are counted', () => {
  const s = scoreAnswer('<style>.a{border:1px solid var(--color-text-tertiary);outline-color:var(--color-icon-accent)}'
    + '.b:hover{background:var(--color-text-accent)}.c{background:var(--color-border)}.d{background:var(--color-overlay-hover)}</style>', T);
  assert.equal(s.textAsBorder, 2);
  assert.equal(s.fgAsFill, 1, 'a border token as a divider fill is fine');
  assert.equal(s.overlayUses, 1);
});

test('per-prompt judging: one prompt per packet, judges count once per variant', () => {
  const m = judgePromptMessages({ P: 'a', Q: 'b' }, { a: { 'color-x': '#000' }, b: { 'color-y': '#000' } },
    { a: { 'p01-alerts': 'A1', 'p02-chart': 'A2' }, b: { 'p01-alerts': 'B1' } }, PROMPTS[0]);
  assert.match(m[1].content, /## Set P[\s\S]*--color-x[\s\S]*A1[\s\S]*## Set Q[\s\S]*B1/);
  assert.ok(!m[1].content.includes('A2'));
  const v = (n) => ({ discoverability: n, coverage: n, correctness: n, maintainability: n, consistency: n });
  const r = aggregatePrompts([
    { judge: 1, promptId: 'p1', map: { P: 'a', Q: 'b' }, verdict: { P: v(4), Q: v(3) } },
    { judge: 1, promptId: 'p2', map: { P: 'b', Q: 'a' }, verdict: { P: v(5), Q: v(2) } },
    { judge: 2, promptId: 'p1', map: { P: 'a', Q: 'b' }, verdict: { P: v(5), Q: v(5) } },
  ]);
  assert.equal(r.a.judges.join(), '15,25'); // judge 1: mean of 4 and 2 per dimension
  assert.equal(r.a.avg, 20);
  assert.equal(r.a.spread, 10);
  assert.deepEqual(r.b.byPrompt, { p1: 20, p2: 25 });
  assert.deepEqual(judgeNoise(r, { a: { avg: 19 }, b: { avg: 23 } }), { n: 2, mean: 0.75, max: 1 });
});

test('pairing-rules: same tokens as baseline, kit differs only by the rules text, every rule name is a real token', async () => {
  const base = await baseTokens();
  const v = variantTokens(base);
  assert.deepEqual(v['pairing-rules'], v.baseline);
  const rules = VARIANTS['pairing-rules'].rules;
  assert.match(rules, /^### Pairing rule 1: danger fill[\s\S]*### Pairing rule 2: control borders/);
  const [sysB, userB] = agentMessages(v.baseline, PROMPTS[8], VARIANTS.baseline.rules);
  const [sysR, userR] = agentMessages(v['pairing-rules'], PROMPTS[8], rules);
  assert.equal(VARIANTS.baseline.rules, undefined);
  assert.ok(!userB.content.includes('Rules:'), 'baseline kit unchanged');
  assert.equal(sysR.content, sysB.content);
  const [list, task] = userB.content.split('\n\nTask (');
  assert.equal(userR.content, `${list}\n\nRules:\n\n${rules}\n\nTask (${task}`);
  const names = [...rules.matchAll(/--([a-z0-9-]+)/g)].map((m) => m[1]).filter((n) => !n.endsWith('-'));
  assert.ok(names.length >= 8);
  assert.deepEqual(names.filter((n) => !(n in base)), [], 'rules name only tokens the kit has');
});

test('danger pairing and control border counts', () => {
  const S = { ...T, 'color-danger': '#e72c35', 'color-text-on-danger': '#0a0a0a', 'color-icon-on-danger': '#0a0a0a',
    'color-overlay-hover-on-danger': '#fff3', 'color-border-control': '#646468', 'color-text-tertiary': '#888' };
  const ok = score('<style>.del{background:var(--color-danger);color:var(--color-text-on-danger)}.del svg{color:var(--color-icon-on-danger)}'
    + '.del:hover{background-image:linear-gradient(var(--color-overlay-hover-on-danger),var(--color-overlay-hover-on-danger))}'
    + '.f{border:1px solid var(--color-border-control)}</style><button class="del">Delete</button>', S, { promptId: 'p09-dialog' });
  assert.equal(ok.dangerPaired, 1, 'the hover rule carries no text');
  assert.equal(ok.onDangerUses, 4);
  assert.equal(ok.dangerTextOnSolid, 0);
  assert.equal(ok.controlBorders, 1);
  const bad = score('<style>.del{background:var(--color-danger);color:var(--color-text-primary)}.b{background:var(--color-blue);color:var(--color-text-primary)}'
    + '.f{border:1px solid var(--color-text-tertiary)}</style><button class="del">Delete</button>', S);
  assert.equal(bad.dangerTextOnSolid, 1, 'only the danger hit, not the blue one');
  assert.equal(bad.controlBorders, 0);
  assert.equal(bad.textAsBorder, 1);
  const none = score('<style>.x{color:var(--color-text-primary)}.dot{background:var(--color-danger)}</style><span class="dot"></span>', S);
  assert.equal(none.dangerPaired + none.dangerTextOnSolid, 0, 'a status dot without text is not a danger button');
  const sum = summarize([ok, bad, none]);
  assert.deepEqual([sum.dangerAnswers, sum.dangerPairedOk, sum.dangerTextOnSolid, sum.controlBorders], [2, 1, 1, 1]);
});

test('the last background in a rule wins: a fill overridden in the same rule is not counted', () => {
  const S = { ...T, 'color-danger': '#e72c35', 'color-accent': '#f5f5f5', 'color-text-on-accent': '#0a0a0a' };
  const s = score('<style>.btn{background:var(--color-danger);background:var(--color-accent);color:var(--color-text-on-accent)}</style><button class="btn">Sign up</button>', S);
  assert.deepEqual(s.textOnSolid, []);
  assert.equal(score('<style>.b{background:var(--color-accent);background:var(--color-danger);color:var(--color-text-on-accent)}</style>', S).dangerTextOnSolid, 1);
});
