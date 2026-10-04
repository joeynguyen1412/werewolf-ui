// Estimated cost from logged usage. Prices are USD per 1M tokens, standard tier, short context,
// checked 2026-10-04. Sources: https://developers.openai.com/api/docs/pricing lists gpt-6-astra,
// gpt-6.1-sol, gpt-6-luna and gpt-5.6-sol. gpt-5.6-terra and gpt-6-sol are not on that page;
// their prices come from the per-model pages
// https://developers.openai.com/api/docs/models/gpt-5.6-terra and
// https://developers.openai.com/api/docs/models/gpt-6-sol. Cache writes
// (prompt_tokens_details.cache_write_tokens) are billed at cacheWrite, default 1.25x input.
// Long-context (>272K) surcharges are not modeled, so treat totals as estimates.
// Override or extend with env VIBE_PRICES='{"my-model":{"input":1,"cachedInput":0.1,"output":5}}'.
export const DEFAULT_PRICES = {
  'gpt-6-astra': { input: 10, cachedInput: 1, output: 50 },
  'gpt-6.1-sol': { input: 2, cachedInput: 0.1, output: 10 },
  'gpt-6-sol': { input: 2, cachedInput: 0.2, output: 10 },
  'gpt-6-luna': { input: 0.1, cachedInput: 0.01, output: 0.5 },
  'gpt-5.6-sol': { input: 4, cachedInput: 0.4, output: 20 },
  'gpt-5.6-terra': { input: 2, cachedInput: 0.2, output: 12 },
};

export function priceTable(env = process.env) {
  if (!env.VIBE_PRICES) return { ...DEFAULT_PRICES };
  return { ...DEFAULT_PRICES, ...JSON.parse(env.VIBE_PRICES) };
}

// Exact id first, then the longest table key that prefixes it (dated snapshots like gpt-x-2026-01-01).
export function priceFor(model, table) {
  if (!model) return null;
  if (table[model]) return table[model];
  const key = Object.keys(table).filter((k) => model.startsWith(`${k}-`)).sort((a, b) => b.length - a.length)[0];
  return key ? table[key] : null;
}

export function callCost(usage, price) {
  if (!usage || !price) return null;
  const input = usage.prompt_tokens ?? 0;
  const cached = usage.prompt_tokens_details?.cached_tokens ?? 0;
  const writes = usage.prompt_tokens_details?.cache_write_tokens ?? 0;
  const output = usage.completion_tokens ?? 0;
  return ((input - cached - writes) * price.input + cached * (price.cachedInput ?? price.input)
    + writes * (price.cacheWrite ?? price.input * 1.25) + output * price.output) / 1e6;
}

// lines: parsed usage.jsonl rows -> { rows: per model+step, total }
export function summarizeUsage(lines, table = priceTable()) {
  const by = {};
  const total = { calls: 0, input: 0, cached: 0, output: 0, reasoning: 0, cost: 0, unpriced: [] };
  for (const l of lines) {
    const model = l.model ?? l.responseModel ?? 'unknown';
    const k = `${model}\u0000${l.step ?? '-'}`;
    const r = (by[k] ??= { model, step: l.step ?? '-', calls: 0, input: 0, cached: 0, output: 0, reasoning: 0, cost: 0, priced: true });
    const u = l.usage ?? {};
    const add = {
      input: u.prompt_tokens ?? 0, cached: u.prompt_tokens_details?.cached_tokens ?? 0,
      output: u.completion_tokens ?? 0, reasoning: u.completion_tokens_details?.reasoning_tokens ?? 0,
    };
    const cost = callCost(l.usage, priceFor(model, table));
    for (const t of [r, total]) {
      t.calls += 1;
      for (const [f, n] of Object.entries(add)) t[f] += n;
      if (cost !== null) t.cost += cost;
    }
    if (cost === null) { r.priced = false; if (!total.unpriced.includes(model)) total.unpriced.push(model); }
  }
  return { rows: Object.values(by), total };
}
