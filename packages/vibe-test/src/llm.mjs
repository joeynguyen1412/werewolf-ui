// Minimal OpenAI-compatible chat client. Configure with env:
//   VIBE_API_BASE  e.g. https://ai-gateway.vercel.sh/v1 or https://api.openai.com/v1
//   VIBE_API_KEY
//   VIBE_MODEL         model for the blank-slate agents
//   VIBE_JUDGE_MODEL   model for judges (defaults to VIBE_MODEL; ideally a different vendor)
// Optional, sent only when set (many reasoning models reject a non-default temperature):
//   VIBE_TEMPERATURE / VIBE_JUDGE_TEMPERATURE
//   VIBE_REASONING_EFFORT / VIBE_JUDGE_REASONING_EFFORT   e.g. none|low|medium|high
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

export function requestBody(messages, { model, temperature, reasoningEffort } = {}) {
  const body = { model, messages };
  if (temperature !== undefined && !Number.isNaN(temperature)) body.temperature = temperature;
  if (reasoningEffort) body.reasoning_effort = reasoningEffort;
  return body;
}

// Appends one JSON line per call: { ts, step, variant, promptId, judge, model, responseModel, usage }.
export function logUsage(file, meta, model, json) {
  if (!file) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify({
    ts: new Date().toISOString(), ...meta, model, responseModel: json?.model ?? null, usage: json?.usage ?? null,
  })}\n`);
}

// opts: { role: 'agent'|'judge', model, temperature, reasoningEffort, usageFile, meta: { step, variant, promptId, judge } }
// Unset opts fall back to roleConfig(role), so judges never inherit the agent's temperature or effort.
// Returns the reply text. On a 400 that mentions temperature, retries once without it.
export async function chat(messages, opts = {}) {
  const { role = 'agent', usageFile, meta = {}, ...rest } = opts;
  const cfg = { ...roleConfig(role), ...stripUndefined(rest) };
  const url = `${process.env.VIBE_API_BASE.replace(/\/$/, '')}/chat/completions`;
  const send = (body) => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.VIBE_API_KEY}` },
    body: JSON.stringify(body),
  });
  let body = requestBody(messages, cfg);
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
  const json = await res.json();
  logUsage(usageFile, meta, body.model, json);
  return json.choices[0].message.content;
}

function stripUndefined(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
}
