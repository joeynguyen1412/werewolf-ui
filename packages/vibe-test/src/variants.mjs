// Naming variants. Each one starts from the real Werewolf token set (same values)
// and changes ONE naming decision, so a score gap can be pinned on that decision.
// Add a variant here when the team has a new naming question.
import fs from 'node:fs';
import path from 'node:path';

// A variant may also carry `rules`: usage text appended to the kit after the token list, with the tokens unchanged,
// so a gap pins on the text (round 2 follow-up: the Designer's pairing rules, prompts/pairing-rules.token.md).
export const rulesText = (file) => fs.readFileSync(path.join(import.meta.dirname, '../prompts', file), 'utf8').trim();

export const HUES = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
export const STATUS = ['danger', 'success', 'warning'];

const renameAll = (map) => (tokens) =>
  Object.fromEntries(Object.entries(tokens).map(([k, v]) => [map[k] ?? k, v]));

export const VARIANTS = {
  baseline: {
    question: 'Current Werewolf naming (docs/DECISIONS.md).',
    apply: (t) => ({ ...t }),
  },
  'bg-ordinal': {
    question: 'Background elevation: page/surface/raised vs plain/secondary/tertiary.',
    apply: renameAll({
      'color-background-page': 'color-background',
      'color-background-surface': 'color-background-secondary',
      'color-background-raised': 'color-background-tertiary',
    }),
  },
  'hue-fill-prefix': {
    question: 'Hue solid: color-<hue> vs color-fill-<hue>. Does a prefix stop agents putting text on the solid?',
    apply: renameAll(Object.fromEntries(
      [...HUES, ...STATUS].map((h) => [`color-${h}`, `color-fill-${h}`]))),
  },
  'icon-split': {
    question: 'Hue icons: share color-text-<hue> vs a separate color-icon-<hue> (same value).',
    apply: (t) => {
      const out = { ...t };
      for (const h of [...HUES, ...STATUS]) if (t[`color-text-${h}`]) out[`color-icon-${h}`] = t[`color-text-${h}`];
      return out;
    },
  },
  'status-error': {
    question: 'Status name: danger vs error.',
    apply: (t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k.replace(/-danger\b/, '-error'), v])),
  },
  'pairing-rules': {
    question: 'Baseline names plus two pairing rules with examples (danger fill uses its on-tokens, controls use border-control). Same tokens; only the rules text differs.',
    apply: (t) => ({ ...t }),
    rules: rulesText('pairing-rules.token.md'),
  },
};

// Names the rule "never put text on a solid" applies to, per variant.
export function solidNames(tokens) {
  // color-accent is a solid too: in dark it equals text-primary, so text-primary on it is 1:1.
  const re = new RegExp(`^color-(?:(?:fill-)?(?:${[...HUES, ...STATUS, 'error'].join('|')})|accent)$`);
  return Object.keys(tokens).filter((k) => re.test(k));
}
