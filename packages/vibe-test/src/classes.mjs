// Tailwind class mode. The agent gets the real utility class list derived from the Werewolf Tailwind theme
// (packages/tokens/src/tailwind.mjs) instead of CSS variables, and builds the same prompts with classes.
// Variants change only the class NAMES; every class still points at the same token, so values never change.
import fs from 'node:fs';
import path from 'node:path';
import { colorNamespaces } from '../../tokens/src/tailwind.mjs';
import { joinSkill, loadSkillFiles } from '../../core/src/skill-files.mjs';
import { rulesText } from './variants.mjs';

/** The design skill as one document, without its front matter. */
export function skillText() {
  const root = path.join(import.meta.dirname, '../../..');
  return joinSkill(loadSkillFiles(root)).replace(/^---\n[\s\S]*?\n---\n/, '').trim();
}

export const CLASS_VARIANTS = {
  'class-current': {
    question: 'Current class names: utility + token name (text-text-primary, bg-background-surface, border-border-control).',
    short: false,
  },
  'class-current-rules': {
    question: 'class-current plus two pairing rules with a JSX example (bg-danger with its on-danger classes, controls use border-border-control). Same classes; only the rules text differs.',
    short: false,
    rules: rulesText('pairing-rules.class.md'),
  },
  'class-current-skill': {
    question: 'class-current plus the whole design skill (the router and its references, front matter removed): does the shipped skill change the result? Same classes; only the rules text differs. Agents build static HTML, so rules about React components apply only through their classes.',
    short: false,
    rules: skillText(),
  },
  'class-short': {
    question: 'Hypothetical short aliases: the doubled word dropped (text-primary, bg-surface, border-control), same values. A name keeps its long form where the short one would collide (bg-background-red vs the solid bg-red).',
    short: true,
  },
};

// p10 writes a CSS variable theme block; class names don't change it, so class mode skips it.
export const CLASS_SKIP_PROMPTS = new Set(['p10-theme']);

const PREFIX = { 'background-color': 'bg', 'text-color': 'text', 'border-color': 'border', 'outline-color': 'outline', 'ring-color': 'ring', 'placeholder-color': 'placeholder', fill: 'fill', stroke: 'stroke' };
// The word a short alias drops per namespace: bg-background-surface -> bg-surface, border-border-strong -> border-strong.
const DOUBLED = { 'background-color': 'background', 'text-color': 'text', 'border-color': 'border', 'ring-color': 'border', 'placeholder-color': 'text', stroke: 'border' };

export function colorSuffixes(names, { short = false } = {}) {
  const out = {};
  for (const [ns, tokens] of Object.entries(colorNamespaces(names))) {
    const word = short ? DOUBLED[ns] : null;
    const want = Object.fromEntries(tokens.map((t) => [t, !word ? t : t === word ? 'default' : t.startsWith(`${word}-`) ? t.slice(word.length + 1) : t]));
    const count = {};
    for (const s of Object.values(want)) count[s] = (count[s] ?? 0) + 1;
    out[ns] = Object.fromEntries(tokens.map((t) => [t, want[t] !== t && (count[want[t]] > 1 || tokens.includes(want[t])) ? t : want[t]]));
  }
  return out;
}

const SPACING_UTILS = ['p', 'px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe', 'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me',
  'gap', 'gap-x', 'gap-y', 'space-x', 'space-y', 'inset', 'inset-x', 'inset-y', 'top', 'right', 'bottom', 'left', 'start', 'end'];

/** [{ cls, value }] for every theme utility, values from one mode's flat token map. */
export function classList(tokens, { short = false } = {}) {
  const names = Object.keys(tokens);
  const list = [];
  const add = (cls, value) => list.push({ cls, value: String(value) });
  for (const [ns, map] of Object.entries(colorSuffixes(names, { short }))) {
    for (const [t, suffix] of Object.entries(map)) add(`${PREFIX[ns]}-${suffix}`, tokens[`color-${t}`]);
  }
  for (const n of names) {
    const v = tokens[n];
    let m;
    if ((m = /^color-(overlay-(?:hover|pressed)(?:-on-[a-z]+)?)$/.exec(n))) add(m[1], `${v} layered over the fill`);
    // Glass: one class per level draws the fill, blur, saturation, highlights and fallbacks; the highlight has no class.
    else if ((m = /^color-background-material-([a-z]+)$/.exec(n))) add(`material-${m[1]}`, `${v} fill, backdrop blur ${tokens[`blur-material-${m[1]}`]} and saturate ${tokens[`saturate-material-${m[1]}`]}, edge and top highlights, solid fallback`);
    else if (n === 'color-overlay-highlight-on-material' || n === 'color-border-material-edge') continue;
    else if (n === 'color-overlay-highlight-on-raised') add('bevel-raised', `face ${v} to ${tokens['color-overlay-shade-on-raised']} with inner edges, on a raised fill`);
    else if ((m = /^color-overlay-highlight-on-([a-z]+)$/.exec(n))) add(`gloss-on-${m[1]}`, `sheen ${v} to ${tokens[`color-overlay-shade-on-${m[1]}`]} with inner edges`);
    else if ((m = /^font-family-(.+)$/.exec(n))) add(`font-${m[1]}`, v);
    else if ((m = /^font-size-(.+)$/.exec(n))) add(`text-${m[1]}`, v);
    else if ((m = /^font-weight-(.+)$/.exec(n))) add(`font-${m[1]}`, v);
    else if ((m = /^(.+)-size$/.exec(n)) && tokens[`${m[1]}-leading`]) add(`text-${m[1]}`, `${v} / ${tokens[`${m[1]}-leading`]}, weight ${tokens[`${m[1]}-weight`]}`);
    else if ((m = /^radius-(.+)$/.exec(n))) add(`rounded-${m[1]}`, v);
    else if ((m = /^shadow-(.+)$/.exec(n))) add(`shadow-${m[1]}`, v);
    else if ((m = /^ease-(.+)$/.exec(n))) add(`ease-${m[1]}`, v);
    // duration-loop is a loop, not a transition: the class that reads it is animate-pulse (one cycle of the pulse).
    else if (n === 'duration-loop') add('animate-pulse', `${v} per cycle, opacity pulse loop`);
    else if ((m = /^duration-(.+)$/.exec(n))) add(`duration-${m[1]}`, v);
    else if ((m = /^scale-(.+)$/.exec(n))) add(`scale-${m[1]}`, v);
    else if ((m = /^opacity-(.+)$/.exec(n))) add(`opacity-${m[1]}`, v);
    else if ((m = /^blur-(.+)$/.exec(n))) { add(`blur-${m[1]}`, v); add(`backdrop-blur-${m[1]}`, v); }
    else if ((m = /^z-index-(.+)$/.exec(n))) add(`z-${m[1]}`, v);
    else if ((m = /^size-element-(.+)$/.exec(n))) add(`h-element-${m[1]}`, v);
    // Safe area insets only pad, offset and place: no gap-safe-* or space-y-safe-* (tailwind.mjs).
    else if ((m = /^spacing-(.+)$/.exec(n))) for (const u of SPACING_UTILS) { if (!m[1].startsWith('safe-') || !/^(gap|space)/.test(u)) add(`${u}-${m[1]}`, v); }
    else if (n === 'border-width') add('border', `${v} solid border`);
  }
  if (tokens['color-focus-ring']) {
    add('focus-ring', `outline ${tokens['outline-width-focus-ring']} solid ${tokens['color-focus-ring']}, offset ${tokens['outline-offset-focus-ring']}`);
  }
  if (tokens['font-family-mono']) add('code-inline', 'mono font at 0.9em');
  if (tokens['shadow-panel'] && tokens['color-background-surface']) add('surface-panel', `${tokens['color-background-surface']} fill, transparent border, ${tokens['shadow-panel']}`);
  if (tokens['shadow-seat'] && tokens['color-background-seat-top'] && tokens['color-background-seat-bottom']) add('surface-seat', `gradient ${tokens['color-background-seat-top']} to ${tokens['color-background-seat-bottom']}, transparent border, ${tokens['shadow-seat']}`);
  if (tokens['shadow-picked'] && tokens['color-background-picked-top'] && tokens['color-background-picked-bottom']) add('surface-picked', `gradient ${tokens['color-background-picked-top']} to ${tokens['color-background-picked-bottom']}, transparent border, ${tokens['shadow-picked']}`);
  if (tokens['color-background-well']) add('surface-well', `${tokens['color-background-well']} fill`);
  if (tokens['color-accent-deep'] && tokens['color-accent'] && tokens['color-accent-hot']) {
    add('surface-heat-track', `gradient ${tokens['color-accent-deep']} to ${tokens['color-accent']}`);
    add('caret-accent-hot', `caret ${tokens['color-accent-hot']}`);
  }
  if (tokens['shadow-glow-accent']) add('glow-accent', tokens['shadow-glow-accent']);
  if (tokens['duration-fast'] && tokens['ease-standard']) add('transition-control', `transitions color, background-color, border-color, box-shadow, scale and overlay over ${tokens['duration-fast']} ${tokens['ease-standard']}`);
  if (['duration-fast', 'duration-medium', 'ease-standard', 'ease-exit'].every((n) => tokens[n])) {
    for (const exit of ['fade', 'scale', 'slide-top', 'slide-right', 'slide-bottom', 'slide-left', 'collapse']) {
      add(`animate-exit-${exit}`, `exit animation ${exit} using ${tokens['ease-exit']}`);
    }
  }
  return list;
}

// Flat and alphabetical, values shown, same as tokenDoc: no grouping hints.
export function classDoc(list) {
  return [...list].sort((a, b) => a.cls.localeCompare(b.cls)).map(({ cls, value }) => `${cls}: ${value}`).join('\n');
}

/** The variant's Tailwind theme: the real tailwind.css with color utilities renamed per colorSuffixes. */
export function themeCss(baseCss, names, { short = false } = {}) {
  if (!short) return baseCss;
  let css = baseCss;
  for (const [ns, map] of Object.entries(colorSuffixes(names, { short }))) {
    for (const [t, suffix] of Object.entries(map)) {
      if (suffix === t) continue;
      const re = new RegExp(`^(\\s*)--${ns}-${t}:`, 'm');
      if (!re.test(css)) throw new Error(`tailwind.css has no --${ns}-${t}`);
      css = css.replace(re, `$1--${ns}-${suffix}:`);
    }
  }
  return css;
}

/**
 * Solid fill classes (bg-red, bg-accent, bg-danger) and the text classes allowed on each:
 * its own text-on-* (and icon-on-* for accent and status solids) in this variant's spelling.
 */
export function solidPairs(names, { short = false } = {}) {
  const ns = colorSuffixes(names, { short });
  const solids = colorNamespaces(names)['background-color'].filter((t) => names.includes(`color-${t}`) && /^[a-z]+$/.test(t));
  return Object.fromEntries(solids.map((s) => [`bg-${ns['background-color'][s]}`,
    [`text-on-${s}`, `icon-on-${s}`].filter((t) => t in ns['text-color']).map((t) => `text-${ns['text-color'][t]}`)]));
}

/** Text color classes in this variant (so the scorer can tell text-text-primary from text-sm). */
export function textColorClasses(names, { short = false } = {}) {
  return Object.values(colorSuffixes(names, { short })['text-color']).map((s) => `text-${s}`);
}

/** Writes classes/<id>.css (theme) and classes/<id>.json ({ list, solids, textColors }) per class variant. */
export function writeClassVariants(outDir, tokens, baseCss) {
  const names = Object.keys(tokens);
  const res = {};
  for (const [id, v] of Object.entries(CLASS_VARIANTS)) {
    const dir = path.join(outDir, 'classes');
    fs.mkdirSync(dir, { recursive: true });
    const cssPath = path.join(dir, `${id}.css`);
    fs.writeFileSync(cssPath, themeCss(baseCss, names, v));
    res[id] = { cssPath, list: classList(tokens, v), solids: solidPairs(names, v), textColors: textColorClasses(names, v) };
    fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(res[id], null, 2));
  }
  return res;
}
