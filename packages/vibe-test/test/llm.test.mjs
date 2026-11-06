// No network: globalThis.fetch is replaced by a mock, and the API key is a dummy.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chat, READ_FILE_TOOL, roleConfig, requestBody, retryDelay, retryable, skillFolderReader } from '../src/llm.mjs';
import { priceFor, callCost, summarizeUsage, priceTable, DEFAULT_PRICES } from '../src/pricing.mjs';

const KEYS = ['VIBE_API_BASE', 'VIBE_API_KEY', 'VIBE_MODEL', 'VIBE_JUDGE_MODEL', 'VIBE_TEMPERATURE',
  'VIBE_JUDGE_TEMPERATURE', 'VIBE_REASONING_EFFORT', 'VIBE_JUDGE_REASONING_EFFORT', 'VIBE_PRICES'];
let saved, realFetch, calls;

const reply = (content, usage = { prompt_tokens: 100, completion_tokens: 50 }) =>
  new Response(JSON.stringify({ model: 'resp-model', choices: [{ message: { content } }], usage }), { status: 200 });

function mockFetch(...responses) {
  calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    const r = responses.shift();
    if (!r) throw new Error('unexpected extra fetch');
    return typeof r === 'function' ? r() : r;
  };
}

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  for (const k of KEYS) delete process.env[k];
  Object.assign(process.env, { VIBE_API_BASE: 'http://mock.invalid/v1/', VIBE_API_KEY: 'dummy', VIBE_MODEL: 'agent-m' });
  realFetch = globalThis.fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
});

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ww-llm-'));
const msgs = [{ role: 'user', content: 'hi' }];

const toolReply = (id, args) => new Response(JSON.stringify({
  model: 'resp-model',
  choices: [{ message: { content: null, tool_calls: [{ id, type: 'function', function: { name: 'read_file', arguments: JSON.stringify(args) } }] } }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
}), { status: 200 });

test('tool calls go out only when a tool is passed, then the tool result returns', async () => {
  const root = tmp();
  fs.writeFileSync(path.join(root, 'SKILL.md'), 'router text');
  const opened = [];
  mockFetch(toolReply('call_1', { path: 'SKILL.md' }), reply('done'));
  const text = await chat(msgs, { tools: [READ_FILE_TOOL], callTool: skillFolderReader(root, opened) });
  assert.equal(text, 'done');
  assert.deepEqual(opened, ['SKILL.md']);
  assert.equal(calls[0].body.tools[0].function.name, 'read_file');
  assert.equal(calls[1].body.messages.at(-1).role, 'tool');
  assert.equal(calls[1].body.messages.at(-1).content, 'router text');
  assert.equal(calls[1].body.messages.at(-2).tool_calls[0].id, 'call_1');
});

test('a tool loop that never finishes throws', async () => {
  mockFetch(toolReply('call_1', { path: 'SKILL.md' }));
  await assert.rejects(
    () => chat(msgs, { tools: [READ_FILE_TOOL], callTool: async () => 'x', maxTurns: 1 }),
    /Tool loop ended before a final reply/,
  );
});

test('no temperature or reasoning_effort unless configured', async () => {
  mockFetch(reply('ok'));
  assert.equal(await chat(msgs), 'ok');
  assert.equal(calls[0].url, 'http://mock.invalid/v1/chat/completions');
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['messages', 'model']);
  assert.equal(calls[0].body.model, 'agent-m');
});

test('agent and judge settings come from their own env vars', async () => {
  Object.assign(process.env, { VIBE_JUDGE_MODEL: 'judge-m', VIBE_TEMPERATURE: '0.2', VIBE_REASONING_EFFORT: 'low',
    VIBE_JUDGE_TEMPERATURE: '0', VIBE_JUDGE_REASONING_EFFORT: 'high' });
  mockFetch(reply('a'), reply('j'));
  await chat(msgs, { role: 'agent' });
  await chat(msgs, { role: 'judge' });
  assert.deepEqual([calls[0].body.model, calls[0].body.temperature, calls[0].body.reasoning_effort], ['agent-m', 0.2, 'low']);
  assert.deepEqual([calls[1].body.model, calls[1].body.temperature, calls[1].body.reasoning_effort], ['judge-m', 0, 'high']);
});

test('judge does not inherit agent temperature or effort; model falls back to VIBE_MODEL', () => {
  Object.assign(process.env, { VIBE_TEMPERATURE: '0.7', VIBE_REASONING_EFFORT: 'low' });
  assert.deepEqual(roleConfig('judge'), { model: 'agent-m', temperature: undefined, reasoningEffort: undefined });
  assert.deepEqual(requestBody(msgs, roleConfig('judge')), { model: 'agent-m', messages: msgs });
  process.env.VIBE_TEMPERATURE = '  ';
  assert.equal(roleConfig('agent').temperature, undefined, 'blank env counts as unset');
});

test('400 mentioning temperature retries once without it', async () => {
  process.env.VIBE_TEMPERATURE = '0.2';
  mockFetch(new Response('{"error":{"message":"Unsupported value: \'temperature\' does not support 0.2"}}', { status: 400 }), reply('second'));
  assert.equal(await chat(msgs), 'second');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.temperature, 0.2);
  assert.ok(!('temperature' in calls[1].body));
});

test('400 about temperature when none was sent, or other errors, do not retry', async () => {
  mockFetch(new Response('temperature is weird', { status: 400 }));
  await assert.rejects(chat(msgs), /LLM 400/);
  assert.equal(calls.length, 1);
  process.env.VIBE_TEMPERATURE = '0.2';
  mockFetch(new Response('{"error":{"type":"insufficient_quota"}}', { status: 429 }));
  await assert.rejects(chat(msgs), /LLM 429: .*insufficient_quota/);
  assert.equal(calls.length, 1);
});

test('retry gives up after one second failure', async () => {
  process.env.VIBE_TEMPERATURE = '1';
  mockFetch(new Response('bad temperature', { status: 400 }), new Response('bad temperature again', { status: 400 }));
  await assert.rejects(chat(msgs), /LLM 400: bad temperature again/);
  assert.equal(calls.length, 2);
});

test('429 rate limit waits as asked and retries; quota 429 and 4xx do not', async () => {
  const waits = [];
  const sleep = async (s) => { waits.push(s); };
  const limited = () => new Response('{"error":{"message":"Request too large for gpt-x on tokens per min (TPM): Limit 10000, Requested 12000. Please try again in 1.5s."}}',
    { status: 429, headers: { 'x-ratelimit-reset-tokens': '6s' } });
  mockFetch(limited, () => new Response('upstream', { status: 503 }), reply('done'));
  assert.equal(await chat(msgs, { sleep }), 'done');
  assert.equal(calls.length, 3);
  assert.ok(waits[0] >= 1.5 && waits[0] < 2.5, `honors "try again in 1.5s", got ${waits[0]}`);
  assert.ok(waits[1] >= 4 && waits[1] < 5, 'no hint: exponential backoff 4 s on the second retry');
  process.env.VIBE_MAX_RETRIES = '1';
  mockFetch(limited, limited);
  await assert.rejects(chat(msgs, { sleep }), /LLM 429: .*Limit 10000/);
  assert.equal(calls.length, 2, 'gives up after VIBE_MAX_RETRIES');
  delete process.env.VIBE_MAX_RETRIES;
  assert.equal(retryable(429, '{"error":{"type":"insufficient_quota"}}'), false);
  assert.equal(retryable(401, 'bad key'), false);
  assert.equal(retryable(500, ''), true);
});

test('retryDelay reads retry-after-ms, retry-after and reset headers', () => {
  const h = (o) => new Headers(o);
  assert.ok(Math.abs(retryDelay(h({ 'retry-after-ms': '250' }), '', 0) - 0.25) <= 0.75);
  assert.ok(retryDelay(h({ 'retry-after': '7' }), '', 0) >= 7);
  assert.ok(retryDelay(h({ 'x-ratelimit-reset-tokens': '1m30s' }), '', 0) >= 90);
  assert.ok(retryDelay(h({ 'x-ratelimit-reset-tokens': '20ms' }), '', 0) < 1);
  assert.ok(retryDelay(h({}), '', 9) <= 60.75, 'backoff capped at 60 s');
});

test('usage is appended to usage.jsonl with model, step, variant and prompt id', async () => {
  const file = path.join(tmp(), 'nested', 'usage.jsonl');
  const usage = { prompt_tokens: 1000, completion_tokens: 300, prompt_tokens_details: { cached_tokens: 200 } };
  mockFetch(reply('x', usage), reply('y'));
  await chat(msgs, { usageFile: file, meta: { step: 'run', variant: 'baseline', promptId: 'p01-alerts' } });
  await chat(msgs, { role: 'judge', usageFile: file, meta: { step: 'judge', judge: 1 } });
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.deepEqual({ ...lines[0], ts: undefined },
    { ts: undefined, step: 'run', variant: 'baseline', promptId: 'p01-alerts', model: 'agent-m', responseModel: 'resp-model', usage });
  assert.equal(lines[1].step, 'judge');
  assert.equal(lines[1].judge, 1);
  assert.ok(!fs.readFileSync(file, 'utf8').includes('dummy'), 'never logs the key');
});

test('pricing: exact and snapshot-prefix lookup, cached input discount, env override', () => {
  const t = priceTable();
  assert.equal(priceFor('gpt-5.6-terra', t), DEFAULT_PRICES['gpt-5.6-terra']);
  assert.equal(priceFor('gpt-6-sol-2026-04-20', t), DEFAULT_PRICES['gpt-6-sol']);
  assert.equal(priceFor('gpt-6.1-sol', t), DEFAULT_PRICES['gpt-6.1-sol'], 'does not fall to a shorter key');
  assert.equal(priceFor('mystery', t), null);
  const cost = callCost({ prompt_tokens: 1_000_000, completion_tokens: 1_000_000, prompt_tokens_details: { cached_tokens: 500_000 } },
    { input: 2, cachedInput: 0.2, output: 12 });
  assert.equal(+cost.toFixed(6), 1 + 0.1 + 12);
  const withWrites = callCost({ prompt_tokens: 1_000_000, completion_tokens: 0, prompt_tokens_details: { cached_tokens: 0, cache_write_tokens: 1_000_000 } },
    { input: 2, output: 12 });
  assert.equal(+withWrites.toFixed(6), 2.5, 'cache writes at 1.25x input');
  process.env.VIBE_PRICES = '{"mystery":{"input":1,"output":2}}';
  assert.deepEqual(priceFor('mystery', priceTable()), { input: 1, output: 2 });
});

test('summarizeUsage groups by model and step and flags unpriced models', () => {
  const { rows, total } = summarizeUsage([
    { model: 'gpt-5.6-terra', step: 'run', usage: { prompt_tokens: 1000, completion_tokens: 2000, completion_tokens_details: { reasoning_tokens: 1500 } } },
    { model: 'gpt-5.6-terra', step: 'run', usage: { prompt_tokens: 1000, completion_tokens: 0 } },
    { model: 'mystery', step: 'judge', usage: { prompt_tokens: 10, completion_tokens: 10 } },
  ], priceTable());
  assert.equal(rows.length, 2);
  assert.deepEqual([total.calls, total.input, total.output, total.reasoning], [3, 2010, 2010, 1500]);
  assert.equal(+total.cost.toFixed(6), +((2000 * 2 + 2000 * 12) / 1e6).toFixed(6));
  assert.deepEqual(total.unpriced, ['mystery']);
});

test('report adds usage totals and estimated cost from usage.jsonl', () => {
  const out = tmp();
  fs.writeFileSync(path.join(out, 'usage.jsonl'), [
    { step: 'run', variant: 'baseline', promptId: 'p01-alerts', model: 'gpt-5.6-terra', usage: { prompt_tokens: 1000, completion_tokens: 1000 } },
    { step: 'judge', judge: 1, model: 'gpt-6.1-sol', usage: { prompt_tokens: 80000, completion_tokens: 5000 } },
  ].map((l) => JSON.stringify(l)).join('\n') + '\n');
  const env = { ...process.env }; delete env.VIBE_API_KEY;
  const log = execFileSync(process.execPath, [path.join(import.meta.dirname, '../src/cli.mjs'), 'report', '--out', out], { encoding: 'utf8', env });
  // 1000*2 + 1000*12 + 80000*2 + 5000*10 = 224000 / 1e6
  assert.match(log, /Usage: 2 calls, 81000 input \+ 6000 output tokens, est\. \$0\.2240/);
  const md = fs.readFileSync(path.join(out, 'report.md'), 'utf8');
  assert.match(md, /## Usage and estimated cost/);
  assert.match(md, /\| gpt-6\.1-sol \| judge \| 1 \| 80000 \| 0 \| 5000 \| 0 \| \$0\.2100 \|/);
  assert.match(md, /\| \*\*Total\*\* \| \| 2 \| 81000 \| 0 \| 6000 \| 0 \| \$0\.2240 \|/);
});

test('judge rejects a bad --judges value', () => {
  const env = { ...process.env }; delete env.VIBE_API_KEY;
  assert.throws(() => execFileSync(process.execPath, [path.join(import.meta.dirname, '../src/cli.mjs'), 'judge', '--out', tmp(), '--judges', '0'],
    { encoding: 'utf8', env, stdio: 'pipe' }), /--judges must be a positive integer/);
});

test('foldStream joins streamed tool call deltas by index', async () => {
  const { foldStream } = await import('../src/llm.mjs');
  const sse = [
    'data: {"model":"m1","choices":[{"delta":{"role":"assistant","tool_calls":[{"index":0,"id":"call_a","type":"function","function":{"name":"read_file","arguments":""}}]}}]}',
    'data: {"model":"m1","choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"{\\"path\\":"}}]}}]}',
    'data: {"model":"m1","choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"\\"SKILL.md\\"}"}}]}}]}',
    'data: {"model":"m1","choices":[{"delta":{"tool_calls":[{"index":1,"id":"call_b","type":"function","function":{"name":"read_file","arguments":"{\\"path\\":\\"references/type.md\\"}"}}]}}]}',
    'data: [DONE]',
  ].join('\n');
  const message = foldStream(sse).choices[0].message;
  assert.equal(message.content, '');
  assert.deepEqual(message.tool_calls, [
    { id: 'call_a', type: 'function', function: { name: 'read_file', arguments: '{"path":"SKILL.md"}' } },
    { id: 'call_b', type: 'function', function: { name: 'read_file', arguments: '{"path":"references/type.md"}' } },
  ]);
  assert.equal('tool_calls' in foldStream('data: {"choices":[{"delta":{"content":"hi"}}]}').choices[0].message, false);
});

test('foldStream joins SSE deltas and keeps model and usage', async () => {
  const { foldStream, requestBody } = await import('../src/llm.mjs');
  const sse = [
    'data: {"model":"m1","choices":[{"delta":{"role":"assistant","content":"Hel"}}]}',
    '',
    'data: {"model":"m1","choices":[{"delta":{"content":"lo"}}]}',
    'data: {"model":"m1","choices":[],"usage":{"prompt_tokens":3,"completion_tokens":2}}',
    'data: [DONE]',
  ].join('\n');
  const j = foldStream(sse);
  assert.equal(j.choices[0].message.content, 'Hello');
  assert.equal(j.model, 'm1');
  assert.deepEqual(j.usage, { prompt_tokens: 3, completion_tokens: 2 });
  assert.throws(() => foldStream('data: {"error":{"message":"boom"}}'), /boom/);
  assert.deepEqual(requestBody([], { model: 'x', stream: true }).stream_options, { include_usage: true });
  assert.equal('stream' in requestBody([], { model: 'x' }), false);
});
