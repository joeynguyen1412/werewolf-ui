// Minimal OpenAI-compatible chat client. Configure with env:
//   VIBE_API_BASE  e.g. https://ai-gateway.vercel.sh/v1 or https://api.openai.com/v1
//   VIBE_API_KEY
//   VIBE_MODEL         model for the blank-slate agents
//   VIBE_JUDGE_MODEL   model for judges (defaults to VIBE_MODEL; ideally a different vendor)
// Optional, sent only when set (many reasoning models reject a non-default temperature):
//   VIBE_TEMPERATURE / VIBE_JUDGE_TEMPERATURE
//   VIBE_REASONING_EFFORT / VIBE_JUDGE_REASONING_EFFORT   e.g. none|low|medium|high
//   VIBE_MAX_RETRIES   retries on a rate limit (429, not quota) or 5xx, default 6
//   VIBE_STREAM=1      stream replies (SSE). Use behind proxies that cut idle requests, e.g. a 524 after 100 s.
import fs from 'node:fs';
import path from 'node:path';

export function llmConfigured(env = process.env) {
  return Boolean(env.VIBE_API_BASE && env.VIBE_API_KEY && env.VIBE_MODEL);
}

const set = (v) => v !== undefined && v !== null && String(v).trim() !== '';

// Per-role settings from env. role: 'agent' | 'judge'. Judges fall back to the agent model only.
export function roleConfig(role = 'agent', env = process.env) {
  const judge = role === 'judge';
  const t = judge ? env.VIBE_JUDGE_TEMPERATURE : env.VIBE_TEMPERATURE;
  const r = judge ? env.VIBE_JUDGE_REASONING_EFFORT : env.VIBE_REASONING_EFFORT;
  return {
    model: (judge ? env.VIBE_JUDGE_MODEL || env.VIBE_MODEL : env.VIBE_MODEL) || undefined,
    temperature: set(t) ? Number(t) : undefined,
    reasoningEffort: set(r) ? String(r).trim() : undefined,
  };
}

export function requestBody(messages, { model, temperature, reasoningEffort, stream = false } = {}) {
  const body = { model, messages };
  if (temperature !== undefined && !Number.isNaN(temperature)) body.temperature = temperature;
  if (reasoningEffort) body.reasoning_effort = reasoningEffort;
  if (stream) { body.stream = true; body.stream_options = { include_usage: true }; }
  return body;
}

// Folds an OpenAI-style SSE stream into the shape of a non-streamed reply: { model, usage, choices: [{ message: { content } }] }.
export function foldStream(text) {
  let content = ''; let model = null; let usage = null;
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^data:\s*(.*)$/.exec(line);
    if (!m || m[1] === '[DONE]' || !m[1].trim()) continue;
    let chunk;
    try { chunk = JSON.parse(m[1]); } catch { continue; }
    if (chunk.error) throw new Error(`LLM stream error: ${JSON.stringify(chunk.error).slice(0, 300)}`);
    model ??= chunk.model ?? null;
    if (chunk.usage) usage = chunk.usage;
    content += chunk.choices?.[0]?.delta?.content ?? '';
  }
  return { model, usage, choices: [{ message: { content } }] };
}

// Appends one JSON line per call: { ts, step, variant, promptId, judge, model, responseModel, usage }.
export function logUsage(file, meta, model, json) {
  if (!file) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify({
    ts: new Date().toISOString(), ...meta, model, responseModel: json?.model ?? null, usage: json?.usage ?? null,
  })}\n`);
}

// Seconds to wait before retrying a rate-limited call. Honors, in order: retry-after-ms, retry-after,
// the "Please try again in 1.234s / 20ms" hint in the error body, x-ratelimit-reset-tokens / -requests
// ("6m0s", "1.5s", "20ms"). Falls back to exponential backoff (2, 4, 8 ... s, capped at 60 s).
export function retryDelay(headers, text, attempt) {
  const h = (k) => headers?.get?.(k) ?? null;
  const dur = (v) => {
    if (!v) return null;
    let t = 0, hit = false;
    for (const [, n, u] of String(v).matchAll(/(\d*\.?\d+)\s*(ms|s|m|h)/g)) { hit = true; t += Number(n) * { ms: 0.001, s: 1, m: 60, h: 3600 }[u]; }
    return hit ? t : null;
  };
  const candidates = [
    h('retry-after-ms') && Number(h('retry-after-ms')) / 1000,
    h('retry-after') && Number(h('retry-after')),
    dur(/try again in ([\d.]+\s*(?:ms|s|m))/i.exec(text ?? '')?.[1]),
    dur(h('x-ratelimit-reset-tokens')),
    dur(h('x-ratelimit-reset-requests')),
  ].filter((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0);
  const backoff = Math.min(60, 2 ** (attempt + 1));
  // Small floor and jitter so parallel callers don't stampede at the reset instant.
  return (candidates.length ? Math.min(120, candidates[0]) : backoff) + 0.25 + Math.random() * 0.5;
}

// A 429 is retryable unless it is a quota or billing stop, which waiting won't fix.
export function retryable(status, text) {
  if (status === 429) return !/insufficient_quota|billing|exceeded your current quota/i.test(text ?? '');
  return status >= 500 && status < 600;
}

const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

// opts: { role: 'agent'|'judge', model, temperature, reasoningEffort, usageFile, meta: { step, variant, promptId, judge }, sleep }
// Unset opts fall back to roleConfig(role), so judges never inherit the agent's temperature or effort.
// Returns the reply text. On a 400 that mentions temperature, retries once without it. On a rate limit (429 that is
// not a quota stop) or a 5xx, waits as the response asks (see retryDelay) and retries up to VIBE_MAX_RETRIES times.
export async function chat(messages, opts = {}) {
  const { role = 'agent', usageFile, meta = {}, sleep = wait, ...rest } = opts;
  const cfg = { ...roleConfig(role), ...stripUndefined(rest) };
  const maxRetries = Number(process.env.VIBE_MAX_RETRIES ?? 6);
  const url = `${process.env.VIBE_API_BASE.replace(/\/$/, '')}/chat/completions`;
  const post = (body) => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.VIBE_API_KEY}` },
    body: JSON.stringify(body),
  });
  const send = async (body) => {
    for (let attempt = 0; ; attempt++) {
      const res = await post(body);
      if (res.ok || attempt >= maxRetries) return res;
      const text = await res.clone().text();
      if (!retryable(res.status, text)) return res;
      const s = retryDelay(res.headers, text, attempt);
      console.error(`LLM ${res.status} (${meta.step ?? role}${meta.variant ? ` ${meta.variant}` : ''}${meta.promptId ? `/${meta.promptId}` : ''}), retry ${attempt + 1}/${maxRetries} in ${s.toFixed(1)} s: ${text.slice(0, 160).replace(/\s+/g, ' ')}`);
      await sleep(s);
    }
  };
  let body = requestBody(messages, { ...cfg, stream: /^(1|true|yes)$/i.test(process.env.VIBE_STREAM ?? '') });
  let res = await send(body);
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 400 && 'temperature' in body && /temperature/i.test(text)) {
      const { temperature, ...rest } = body;
      body = rest;
      res = await send(body);
      if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 300)}`);
    } else {
      throw new Error(`LLM ${res.status}: ${text.slice(0, 300)}`);
    }
  }
  const json = body.stream ? foldStream(await res.text()) : await res.json();
  logUsage(usageFile, meta, body.model, json);
  return json.choices[0].message.content;
}

function stripUndefined(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
}
