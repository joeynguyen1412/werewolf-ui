import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../../tokens/src/build.mjs';
import { readBuiltTokens } from '../../tokens/src/read.mjs';
import { VARIANTS } from './variants.mjs';
import { classDoc } from './classes.mjs';

export const ROOT = path.resolve(import.meta.dirname, '../../..');
export const PROMPTS = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, '../prompts/prompts.json'), 'utf8')).prompts;

// The agent gets nothing but this. No design system names, no categories, no hints.
export const AGENT_SYSTEM = `You are a front-end developer with NO prior knowledge of any design system,
component library or CSS framework, Tailwind included.
You are given a flat list of CSS custom properties with their values. Use them as var(--name).
For each task, reply with ONE fenced \`\`\`html block containing self-contained HTML with a <style> tag.
Do not invent custom properties that are not in the list. If nothing in the list fits, write the raw value.`;

// Class mode: the agent knows Tailwind (that is the point) but not this design system.
export const CLASS_AGENT_SYSTEM = `You are a front-end developer who knows Tailwind CSS v4 but has NO prior knowledge of any design system
or component library. This project's Tailwind theme removes Tailwind's default color palette, border radius, shadow,
font weight and font size scales; those classes produce no CSS. Layout utilities (flex, grid, position, width, height)
work as usual. You are given the flat list of the theme's utility classes with their values.
For each task, reply with ONE fenced \`\`\`html block containing static HTML styled only with Tailwind classes in class
attributes: no <style> tag, no style attributes, no scripts. Do not invent theme classes that are not in the list.`;

// Builds the token set from a seed. Returns the flat token map; with { withCss: true } also the Tailwind theme file.
export async function baseTokens({ seed, mode = 'dark', withCss = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-vibe-'));
  const seedPath = seed ?? path.join(ROOT, 'tokens/fixtures/seed.violet.json');
  await build({ seedPath, out: dir });
  const tokens = readBuiltTokens(path.join(dir, 'json'), { theme: mode }).tokens;
  return withCss ? { tokens, tailwindCss: fs.readFileSync(path.join(dir, 'web/tailwind.css'), 'utf8') } : tokens;
}

// Flat, alphabetical, values shown. Alphabetical on purpose: no grouping hints.
export function tokenDoc(tokens) {
  return Object.keys(tokens).sort().map((k) => `--${k}: ${tokens[k]};`).join('\n');
}

export function variantTokens(base) {
  return Object.fromEntries(Object.entries(VARIANTS).map(([id, v]) => [id, v.apply(base)]));
}

// A variant's rules text goes after the list and before the task; without rules the kit is unchanged.
const rulesBlock = (rules) => (rules ? `\n\nRules:\n\n${rules}` : '');

export function agentMessages(tokens, prompt, rules) {
  return [
    { role: 'system', content: AGENT_SYSTEM },
    { role: 'user', content: `Tokens:\n\n${tokenDoc(tokens)}${rulesBlock(rules)}\n\nTask (${prompt.id}): ${prompt.task}` },
  ];
}

export function classAgentMessages(list, prompt, rules) {
  return [
    { role: 'system', content: CLASS_AGENT_SYSTEM },
    { role: 'user', content: `Classes:\n\n${classDoc(list)}${rulesBlock(rules)}\n\nTask (${prompt.id}): ${prompt.task}` },
  ];
}

// A round can run by hand in any chat app from these copy-paste kits when no API is configured.
export function writeKits(outDir, variants) {
  for (const [id, tokens] of Object.entries(variants)) {
    const dir = path.join(outDir, 'kits', id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(tokens, null, 2));
    for (const p of PROMPTS) {
      const [sys, user] = agentMessages(tokens, p, VARIANTS[id]?.rules);
      fs.writeFileSync(path.join(dir, `${p.id}.md`), `<!-- system -->\n${sys.content}\n\n<!-- user -->\n${user.content}\n`);
    }
  }
}
