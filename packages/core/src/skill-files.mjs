import fs from 'node:fs';
import path from 'node:path';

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
  'references/refine.md',
  'references/native.md',
];

const HAND_BACK = '## Before you hand UI back';
const HAND_OVER = '## Hand the work over';
const SCREENS = '## Screens';
const WHICH_FILE = '## Which file to read';

export function loadSkillFiles(root) {
  const dir = path.join(root, 'skills/werewolf-design');
  const files = { 'SKILL.md': fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8') };
  for (const name of REFERENCE_FILES) {
    files[name] = fs.readFileSync(path.join(dir, name), 'utf8');
  }
  return files;
}

function cut(text, start, end) {
  const at = text.indexOf(start);
  if (at < 0) throw new Error(`Missing heading: ${start}`);
  const until = end ? text.indexOf(end, at + start.length) : text.length;
  if (end && until < 0) throw new Error(`Missing heading: ${end}`);
  return text.slice(at, until).trim();
}

function head(text, marker) {
  const at = text.indexOf(marker);
  if (at < 0) throw new Error(`Missing heading: ${marker}`);
  return text.slice(0, at).trim();
}

function dropSection(text, heading) {
  const at = text.indexOf(heading);
  if (at < 0) throw new Error(`Missing heading: ${heading}`);
  const next = text.indexOf('\n## ', at + heading.length);
  return `${text.slice(0, at)}${next < 0 ? '' : text.slice(next + 1)}`.trim();
}

const stripPairWith = text => text.replace(/^Pair with:[^\n]*\n\n?/gm, '').trim();

/** One skill document: lead, rules in number order, then the closing sections. */
export function joinSkill(files) {
  const router = files['SKILL.md'];
  const front = router.match(/^---\n[\s\S]*?\n---\n/)?.[0] ?? '';
  const body = front ? router.slice(front.length) : router;
  const layout = stripPairWith(files['references/layout.md']);
  const parts = [
    front + dropSection(head(body, HAND_BACK), WHICH_FILE).replaceAll('`references/native.md`', 'the Native section'),
    ...['references/type.md', 'references/spacing.md', 'references/surfaces.md', 'references/motion.md', 'references/size-loading.md', 'references/glass.md'].map(name => stripPairWith(files[name])),
    head(layout, SCREENS),
    stripPairWith(files['references/identity.md']),
    cut(layout, SCREENS),
    stripPairWith(files['references/native.md']),
    cut(body, HAND_BACK, HAND_OVER),
    stripPairWith(files['references/review.md']),
    stripPairWith(files['references/refine.md']),
    cut(body, HAND_OVER),
  ];
  return `${parts.join('\n\n')}\n`;
}
