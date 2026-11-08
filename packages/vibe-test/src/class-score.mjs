// Linter numbers for class mode answers (static HTML with Tailwind classes). Judges cover taste; this covers facts:
// classes that produce no CSS in the variant's theme, numeric or arbitrary spacing, hardcoded colors and arbitrary
// values, and text on a solid fill without its own on-* class.
import { extractCode } from './score.mjs';

// Same rule as apps/docs/test/registry-classes.test.ts (DECISIONS 2026-10-05): numeric or arbitrary padding, margin,
// gap or space, any variant prefix, negative margins. Zero is fine.
export const NUMERIC_SPACING = /^(?:[^\s:]+:)*-?(?:p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y)-(?:(?!0$)\d+(?:\.\d+)?|px|\[[^\]]*\]|\([^)]*\))$/;
const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix|color)\(/i;
const PALETTE = /^(?:[^\s:]+:)*(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|divide|placeholder|decoration|shadow|accent|caret)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?:\/\d+)?$/;
// Valid Tailwind markers that emit no CSS on their own.
const MARKER = /^(?:group|peer)(?:\/[\w-]+)?$/;
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/** Class words in a class / className attribute value: "a b", {"a b"}, {`a ${x}`}, {cn("a", ok && "b")}. */
export function classWords(value) {
  let v = value.trim();
  if (/^["']/.test(v)) v = v.slice(1, -1);
  else if (v.startsWith('{')) v = [...v.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]).join(' ');
  return v.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/).filter((w) => /^!?-?[a-z0-9@[(*]/i.test(w));
}

/** Walks the markup: [{ type: 'open', tag, classes, attrs, selfClosing } | { type: 'close', tag } | { type: 'text', text }]. */
export function markup(code) {
  const html = code.replace(/<!--[\s\S]*?-->/g, '').replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, '');
  const out = [];
  const re = /<\/([a-z][\w.-]*)\s*>|<([a-z][\w.-]*)((?:[^>"'{]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})*)>|([^<]+)/gi;
  for (const m of html.matchAll(re)) {
    if (m[1]) out.push({ type: 'close', tag: m[1].toLowerCase() });
    else if (m[2]) {
      const attrs = m[3] ?? '';
      const cls = /\bclass(?:Name)?\s*=\s*("[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})/.exec(attrs);
      out.push({ type: 'open', tag: m[2].toLowerCase(), attrs, classes: cls ? classWords(cls[1]) : [], selfClosing: /\/\s*$/.test(attrs) || VOID.has(m[2].toLowerCase()) });
    } else if (m[4] && m[4].replace(/&nbsp;|\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '').trim()) out.push({ type: 'text', text: m[4].trim() });
  }
  return out;
}

const base = (c) => !c.includes(':');

/**
 * Variant shape: { valid(cls) -> bool, solids: { 'bg-red': ['text-text-on-red'], ... }, textColors: [...] }
 * Counts are per answer over unique classes, except textOnSolid (one per solid element with text in it).
 */
export function scoreClassAnswer(answer, variant, { promptId } = {}) {
  const code = extractCode(answer);
  const nodes = markup(code);
  const local = new Set([...code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].flatMap((m) => [...m[1].matchAll(/\.([a-z_-][\w-]*)/gi)].map((x) => x[1])));
  const classes = [...new Set(nodes.flatMap((n) => n.classes ?? []))];
  const invalid = classes.filter((c) => !MARKER.test(c) && !local.has(c) && !variant.valid(c));
  const numericSpacing = classes.filter((c) => NUMERIC_SPACING.test(c));
  const arbitrary = classes.filter((c) => /\[[^\]]*\]|\(--/.test(c) && !NUMERIC_SPACING.test(c));
  const arbitraryColors = arbitrary.filter((c) => COLOR_LITERAL.test(c));
  const palette = classes.filter((c) => PALETTE.test(c));
  const styleColors = nodes.filter((n) => n.type === 'open').reduce((a, n) => a + ((/\bstyle\s*=\s*("[^"]*"|\{\{[\s\S]*?\}\})/.exec(n.attrs)?.[1] ?? '').match(new RegExp(COLOR_LITERAL.source, 'gi')) ?? []).length, 0)
    + (code.match(/<style[^>]*>[\s\S]*?<\/style>/gi) ?? []).join('').split(/[;{}]/).filter((d) => /^\s*(?:color|background|border|outline|fill|stroke|box-shadow)/i.test(d) && COLOR_LITERAL.test(d)).length;

  // Text on a solid: for each text node, the nearest ancestor-or-self with a plain bg-* class decides the fill.
  // On a solid, the nearest text color class between that element and the text must be the solid's own on-* class.
  const textColors = new Set(variant.textColors);
  const isTextColor = (c) => textColors.has(c) || (/^text-/.test(c) && !variant.valid(c) && !/^text-(?:xs|sm|base|lg|[2-9]?xl|left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/.test(c));
  const stack = [];
  const textOnSolid = [];
  const flagged = new Set();
  const paired = new Set();
  for (const n of nodes) {
    if (n.type === 'open') { if (!n.selfClosing) stack.push(n); continue; }
    if (n.type === 'close') { const i = stack.map((s) => s.tag).lastIndexOf(n.tag); if (i > -1) stack.length = i; continue; }
    let textColor = null;
    for (let i = stack.length - 1; i >= 0; i--) {
      const el = stack[i];
      textColor ??= el.classes.filter(base).find(isTextColor) ?? null;
      const bg = el.classes.filter(base).find((c) => /^bg-/.test(c) && !c.includes('/') && !/^bg-(?:linear|radial|conic|none|clip|origin|fixed|local|scroll|repeat|no-repeat|cover|contain|center|top|bottom|left|right|auto)/.test(c));
      if (!bg) continue;
      const allowed = variant.solids[bg];
      if (allowed && !allowed.includes(textColor) && !flagged.has(el)) { flagged.add(el); textOnSolid.push(`${bg}${textColor ? ` + ${textColor}` : ''}: ${n.text.slice(0, 24)}`); }
      else if (allowed && allowed.includes(textColor) && /^bg-(?:fill-)?(?:danger|error)$/.test(bg)) paired.add(el);
      break;
    }
  }

  // Pairing counts (round 2 follow-up), per class occurrence: on-danger classes (text, icon, overlay, under any
  // variant prefix), control borders, and text or icon colors used as borders.
  const all = nodes.flatMap((n) => n.classes ?? []);
  const onDangerUses = all.filter((c) => /-on-(?:danger|error)$/.test(c)).length;
  const controlBorders = all.filter((c) => /^(?:[^\s:]+:)*border(?:-[xytrblse])?-(?:border-)?control$/.test(c)).length;
  const textAsBorder = all.filter((c) => /^(?:[^\s:]+:)*(?:border(?:-[xytrblse])?|ring|outline|divide)-(?:text|icon)-/.test(c)).length;

  return {
    promptId,
    classes: classes.length,
    invalid,              // produce no CSS in this variant's theme
    numericSpacing,       // p-4, gap-2, p-[13px]
    arbitrary,            // other arbitrary values: w-[13px], rounded-[6px], text-[14px]
    arbitraryColors,      // bg-[#0a0a0a], text-[rgb(...)]
    palette,              // Tailwind default palette habits: bg-red-500, text-white (also invalid)
    styleColors,          // hex / color functions in style attributes or a <style> block
    textOnSolid,
    dangerPaired: [...paired].filter((el) => !flagged.has(el)).length, // danger-solid elements whose text uses its on-* class
    dangerTextOnSolid: textOnSolid.filter((t) => /^bg-(?:fill-)?(?:danger|error)\b/.test(t)).length,
    onDangerUses,
    controlBorders,
    textAsBorder,
  };
}

export function summarizeClass(scores) {
  const n = (k) => scores.reduce((a, s) => a + (Array.isArray(s[k]) ? s[k].length : s[k] ?? 0), 0);
  const classes = n('classes');
  const top = {};
  for (const s of scores) for (const c of s.invalid) top[c] = (top[c] ?? 0) + 1;
  return {
    prompts: scores.length,
    classes,
    invalid: n('invalid'),
    invalidRate: classes ? +(n('invalid') / classes).toFixed(4) : 0,
    numericSpacing: n('numericSpacing'),
    arbitrary: n('arbitrary'),
    arbitraryColors: n('arbitraryColors'),
    palette: n('palette'),
    styleColors: n('styleColors'),
    textOnSolid: n('textOnSolid'),
    dangerAnswers: scores.filter((s) => s.dangerPaired + s.dangerTextOnSolid > 0).length,
    dangerPairedOk: scores.filter((s) => s.dangerPaired > 0 && s.dangerTextOnSolid === 0).length,
    dangerTextOnSolid: n('dangerTextOnSolid'),
    onDangerUses: n('onDangerUses'),
    controlBorders: n('controlBorders'),
    textAsBorder: n('textAsBorder'),
    topInvalid: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([c, k]) => `${c} (${k})`),
  };
}
