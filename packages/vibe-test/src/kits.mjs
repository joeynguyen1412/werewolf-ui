import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../../tokens/src/build.mjs';
import { VARIANTS } from './variants.mjs';

export const ROOT = path.resolve(import.meta.dirname, '../../..');
export const PROMPTS = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, '../prompts/prompts.json'), 'utf8')).prompts;

// The agent gets nothing but this. No design system names, no categories, no hints.
export const AGENT_SYSTEM = `You are a front-end developer with NO prior knowledge of any design system,
component library or CSS framework (no Tailwind, Material, shadcn, Radix or similar).
You are given a flat list of CSS custom properties with their values. Use them as var(--name).
For each task, reply with ONE fenced \`\`\`html block containing self-contained HTML with a <style> tag.
Do not invent custom properties that are not in the list. If nothing in the list fits, write the raw value.`;

export async function baseTokens({ seed, mode = 'dark' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-vibe-'));
  const seedPath = seed ?? path.join(ROOT, 'tokens/fixtures/seed.violet.json');
  await build({ seedPath, out: dir });
  return JSON.parse(fs.readFileSync(path.join(dir, `json/${mode}.json`), 'utf8')).tokens;
}

// Flat, alphabetical, values shown. Alphabetical on purpose: no grouping hints.
export function tokenDoc(tokens) {
  return Object.keys(tokens).sort().map((k) => `--${k}: ${tokens[k]};`).join('\n');
}

export function variantTokens(base) {
  return Object.fromEntries(Object.entries(VARIANTS).map(([id, v]) => [id, v.apply(base)]));
}

export function agentMessages(tokens, prompt) {
  return [
    { role: 'system', content: AGENT_SYSTEM },
    { role: 'user', content: `Tokens:\n\n${tokenDoc(tokens)}\n\nTask (${prompt.id}): ${prompt.task}` },
  ];
}

// Writes copy-paste kits so a round can run by hand in any chat app when no API is configured.
export function writeKits(outDir, variants) {
  for (const [id, tokens] of Object.entries(variants)) {
    const dir = path.join(outDir, 'kits', id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(tokens, null, 2));
    for (const p of PROMPTS) {
      const [sys, user] = agentMessages(tokens, p);
      fs.writeFileSync(path.join(dir, `${p.id}.md`), `<!-- system -->\n${sys.content}\n\n<!-- user -->\n${user.content}\n`);
    }
  }
}
