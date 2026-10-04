// Minimal OpenAI-compatible chat client. Configure with env:
//   VIBE_API_BASE  e.g. https://ai-gateway.vercel.sh/v1 or https://api.openai.com/v1
//   VIBE_API_KEY
//   VIBE_MODEL         model for the blank-slate agents
//   VIBE_JUDGE_MODEL   model for judges (defaults to VIBE_MODEL; ideally a different vendor)
export function llmConfigured() {
  return Boolean(process.env.VIBE_API_BASE && process.env.VIBE_API_KEY && process.env.VIBE_MODEL);
}

export async function chat(messages, { model = process.env.VIBE_MODEL, temperature = 0.2 } = {}) {
  const res = await fetch(`${process.env.VIBE_API_BASE.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.VIBE_API_KEY}` },
    body: JSON.stringify({ model, messages, temperature }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()).choices[0].message.content;
}
