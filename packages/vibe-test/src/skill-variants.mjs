// Skill variants for the design-skill eval. They share the class-current theme.
// The gap between them is which skill text the agent can see.
import fs from 'node:fs';
import path from 'node:path';
import { skillText } from './classes.mjs';

export const SKILL_DIR = path.resolve(import.meta.dirname, '../../../skills/werewolf-design');
export const CASES_FILE = path.join(SKILL_DIR, 'evals/cases.json');

export const REFERENCE_FILES = [
  'references/type.md',
  'references/spacing.md',
  'references/surfaces.md',
  'references/motion.md',
  'references/size-loading.md',
  'references/glass.md',
  'references/layout.md',
  'references/identity.md',
  'references/review.md',
  'references/native.md',
];

const stripFrontMatter = (text) => text.replace(/^---\n[\s\S]*?\n---\n/, '').trim();

/** Router only: SKILL.md with the front matter removed. Before the split, this is the whole skill. */
export function routerText() {
  return stripFrontMatter(fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8'));
}

/**
 * Every rule in one document. Before the split this is SKILL.md.
 * After the split, skillText() joins the router and the references, and this follows it.
 */
export function fullSkillText() {
  return skillText();
}

export const SKILL_VARIANTS = {
  'skill-none': {
    question: 'No design skill. The agent gets the theme class list and the task.',
    skill: () => '',
    readFiles: false,
  },
  'skill-full': {
    question: 'The whole design skill in the prompt, the same text as class-current-skill. The agent cannot open files.',
    skill: () => fullSkillText(),
    readFiles: false,
  },
  'skill-router': {
    question: 'Only the router SKILL.md. The agent cannot open files.',
    skill: () => routerText(),
    readFiles: false,
  },
  'skill-routed': {
    question: 'The router plus read_file, limited to the skill folder. The harness logs which files the agent opened.',
    skill: () => routerText(),
    readFiles: true,
  },
};
