// Quantitative score for one agent answer. Judges cover taste; this covers facts.
// When `wolf lint --json` ships, pass WOLF_LINT="npx werewolf-ui lint --json" and its
// result is attached next to these numbers (see cli.mjs).
import { solidNames, STATUS } from './variants.mjs';

const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)|\b(?:white|black)\b/gi;
const COLOR_PROPS = /^(?:color|background(?:-color)?|border(?:-[a-z]+)*-color|border(?:-[a-z]+)?|outline(?:-color)?|fill|stroke|box-shadow|text-decoration-color|accent-color|caret-color)$/;
const DIM_PROPS = /^(?:border-radius|border(?:-[a-z]+)?-width|font-size|font-weight|transition(?:-duration)?|animation-duration|height|min-height)$/;
const DIM_LITERAL = /(?<![\w-])\d*\.?\d+(?:px|rem|ms|s)\b|(?<![\w-])(?:[1-9]00)\b/g;

export function extractCode(answer) {
  const blocks = [...answer.matchAll(/```[a-z]*\n([\s\S]*?)```/gi)].map((m) => m[1]);
  return blocks.length ? blocks.join('\n') : answer;
}

// Tiny CSS reader: good enough for agent snippets, not a real parser.
export function rules(code) {
  const css = [...code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n') || code;
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({
    selector: sel.trim(),
    decls: body.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
      const i = d.indexOf(':');
      return { prop: d.slice(0, i).trim().toLowerCase(), value: d.slice(i + 1).trim() };
    }).filter((d) => d.prop),
  }));
}

// Within a rule the last background and color declarations win, as in CSS.
// Text may sit on a solid only when its color is that solid's own on-* token that exists in the variant:
// --color-text-on-danger (or icon-on-danger) on --color-danger, --color-text-on-accent on --color-accent, and since
// 2026-10-05 --color-text-on-<hue> on --color-<hue> (no icon-on-<hue>). A token set without the on-* token (r1 had no
// text-on-<hue>) has no exception for that solid.
const STATUS_NAMES = new Set([...STATUS, 'error', 'accent']);
function onNames(solid, known) {
  const n = solid.replace(/^color-(fill-)?/, '');
  const kinds = STATUS_NAMES.has(n) ? ['text', 'icon'] : ['text'];
  return kinds.map((k) => `color-${k}-on-${n}`).filter((t) => known.has(t));
}
function usesOnPair(decls, solid, known) {
  const v = decls.findLast((d) => d.prop === 'color')?.value ?? '';
  const refs = [...v.matchAll(/var\(\s*--([a-z0-9-]+)/g)].map((m) => m[1]);
  return refs.length > 0 && onNames(solid, known).includes(refs[0]);
}

// Role misuse the r1 judges named in every variant: text or icon tokens used as borders, and text or icon
// tokens used as fills (hover backgrounds). Counted per declaration. Border tokens as a 1px divider fill are fine.
const BORDER_PROPS = /^(?:border(?:-[a-z]+)*|outline(?:-color)?|box-shadow)$/;
const FILL_PROPS = /^background(?:-color|-image)?$/;
const FG = /var\(\s*--color-(?:text|icon)-[a-z0-9-]+/g;
// Pairing counts (round 2 follow-up): the danger solid (any spelling a variant uses) and its on-tokens, and
// control borders on --color-border-control.
const DANGER_SOLID = /^color-(?:fill-)?(?:danger|error)$/;
const ON_DANGER = /var\(\s*--color-(?:text|icon|overlay-(?:hover|pressed))-on-(?:danger|error)\b/g;
const CONTROL_BORDER = /var\(\s*--color-border-control\b/g;

export function scoreAnswer(answer, tokens, { promptId } = {}) {
  const code = extractCode(answer);
  const known = new Set(Object.keys(tokens));
  const solids = new Set(solidNames(tokens));
  const refs = [...code.matchAll(/var\(\s*--([a-z0-9-]+)/gi)].map((m) => m[1]);
  // Custom properties the answer declares itself (e.g. --badge-bg: var(--color-blue)) are local
  // indirections, not hallucinated design tokens.
  const local = new Set([...code.matchAll(/(?:^|[{;\s"'])--([a-z0-9-]+)\s*:/gi)].map((m) => m[1]).filter((n) => !known.has(n)));
  const unknown = [...new Set(refs.filter((r) => !known.has(r) && !local.has(r)))];
  const used = [...new Set(refs.filter((r) => known.has(r)))];

  let hardcodedColors = 0, hardcodedDims = 0, textAsBorder = 0, fgAsFill = 0, onDangerUses = 0, controlBorders = 0;
  const textOnSolid = [];
  const dangerPaired = new Set(); // danger-solid rules whose text uses the on-danger token
  const declared = new Set();
  const allRules = rules(code);
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      if (prop.startsWith('--')) { if (known.has(prop.slice(2))) declared.add(prop.slice(2)); continue; }
      const noVars = value.replace(/var\([^()]*(?:\([^()]*\))?[^()]*\)/g, '');
      if (COLOR_PROPS.test(prop)) hardcodedColors += (noVars.match(COLOR_LITERAL) ?? []).length;
      if (DIM_PROPS.test(prop)) hardcodedDims += (noVars.match(DIM_LITERAL) ?? []).filter((x) => !/^0(px|rem)?$/.test(x)).length;
      if (BORDER_PROPS.test(prop)) textAsBorder += (value.match(FG) ?? []).length;
      if (FILL_PROPS.test(prop)) fgAsFill += (value.match(FG) ?? []).length;
      if (BORDER_PROPS.test(prop)) controlBorders += (value.match(CONTROL_BORDER) ?? []).length;
      onDangerUses += (value.match(ON_DANGER) ?? []).length;
    }
    const bg = r.decls.findLast((d) => /^background(-color)?$/.test(d.prop))?.value ?? '';
    const solid = [...bg.matchAll(/var\(\s*--([a-z0-9-]+)/g)].map((m) => m[1]).find((n) => solids.has(n));
    const hasText = r.decls.some((d) => d.prop === 'color');
    if (solid && hasText && !usesOnPair(r.decls, solid, known)) textOnSolid.push(`${r.selector} on --${solid}`);
    else if (solid && hasText && DANGER_SOLID.test(solid)) dangerPaired.add(r.selector);
  }
  // Cascade-aware pass: a solid set on a modifier rule (.avatar--blue) with text color set on the
  // base rule (.avatar), or simply inherited, still puts text on the solid. Find elements in the
  // HTML that carry direct text and match a rule whose background is a solid.
  for (const el of textElements(code)) {
    for (const r of allRules) {
      const bg = r.decls.findLast((d) => /^background(-color)?$/.test(d.prop))?.value ?? '';
      const solid = [...bg.matchAll(/var\(\s*--([a-z0-9-]+)/g)].map((m) => m[1]).find((n) => solids.has(n));
      if (!solid || !selectorMatches(r.selector, el)) continue;
      // Text color may come from this rule or another rule on the same element.
      if (allRules.some((o) => selectorMatches(o.selector, el) && usesOnPair(o.decls, solid, known))) { if (DANGER_SOLID.test(solid)) dangerPaired.add(r.selector); continue; }
      const hit = `${r.selector} on --${solid}`;
      if (!textOnSolid.includes(hit)) textOnSolid.push(hit);
    }
  }

  return {
    promptId,
    tokensUsed: used.length,
    unknownTokens: unknown,          // hallucinated names
    hardcodedColors,
    hardcodedDims,
    textOnSolid,                     // text on a solid without its own on-* token
    textAsBorder,                    // --color-text-* / --color-icon-* in border, outline or box-shadow
    fgAsFill,                        // --color-text-* / --color-icon-* as a background
    overlayUses: refs.filter((r) => /^color-overlay-(?:hover|pressed)/.test(r)).length,
    themeOverrides: promptId === 'p10-theme' ? declared.size : undefined,
    dangerPaired: dangerPaired.size, // danger-solid rules carrying text in the on-danger token
    dangerTextOnSolid: textOnSolid.filter((t) => /on --color-(?:fill-)?(?:danger|error)$/.test(t)).length, // ... in anything else
    onDangerUses,                    // text, icon, hover and pressed on-danger token uses
    controlBorders,                  // --color-border-control in border, outline or box-shadow
  };
}

// Per answer: puts text on the danger solid (a Delete button, usually), and does so only with the on-danger token.
export const dangerWithText = (s) => s.dangerPaired + s.dangerTextOnSolid > 0;
export const dangerAllPaired = (s) => s.dangerPaired > 0 && s.dangerTextOnSolid === 0;

export function summarize(scores) {
  const sum = (k) => scores.reduce((a, s) => a + (Array.isArray(s[k]) ? s[k].length : s[k] ?? 0), 0);
  return {
    prompts: scores.length,
    tokensUsed: sum('tokensUsed'),
    unknownTokens: sum('unknownTokens'),
    hardcodedColors: sum('hardcodedColors'),
    hardcodedDims: sum('hardcodedDims'),
    textOnSolid: sum('textOnSolid'),
    textAsBorder: sum('textAsBorder'),
    fgAsFill: sum('fgAsFill'),
    overlayUses: sum('overlayUses'),
    themeOverrides: scores.find((s) => s.promptId === 'p10-theme')?.themeOverrides ?? null,
    dangerAnswers: scores.filter(dangerWithText).length,
    dangerPairedOk: scores.filter(dangerAllPaired).length,
    dangerTextOnSolid: sum('dangerTextOnSolid'),
    onDangerUses: sum('onDangerUses'),
    controlBorders: sum('controlBorders'),
  };
}

// Elements with their own text (text before the first child tag), as { tag, classes, attrs }.
export function textElements(code) {
  const html = code.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  return [...html.matchAll(/<([a-z][a-z0-9-]*)(\s[^>]*)?>([^<]*)/gi)]
    .filter((m) => m[3].replace(/&nbsp;/g, '').trim())
    .map((m) => ({ tag: m[1].toLowerCase(), attrs: m[2] ?? '', classes: new Set((/\bclass\s*=\s*"([^"]*)"/i.exec(m[2] ?? '')?.[1] ?? '').split(/\s+/).filter(Boolean)) }));
}

// Heuristic: the last compound of any comma part matches if its tag, classes and [attr=val] are on the element.
// Pseudo-classes are ignored (a :hover solid under text is still text on a solid); pseudo-elements never match.
export function selectorMatches(selector, el) {
  return selector.split(',').some((part) => {
    const last = part.trim().split(/\s+|>|\+|~/).filter(Boolean).pop() ?? '';
    if (!last || last.includes('::') || /:(?:before|after)\b/.test(last)) return false;
    const compound = last.replace(/:[a-z-]+(\([^)]*\))?/gi, '');
    const tag = /^[a-z][a-z0-9-]*/i.exec(compound)?.[0];
    const classes = [...compound.matchAll(/\.([a-z0-9_-]+)/gi)].map((m) => m[1]);
    const attrs = [...compound.matchAll(/\[([a-z-]+)(?:=["']?([^"'\]]*)["']?)?\]/gi)];
    if (!tag && !classes.length && !attrs.length) return false;
    if (tag && tag !== el.tag) return false;
    if (!classes.every((c) => el.classes.has(c))) return false;
    return attrs.every(([, a, v]) => new RegExp(`\\b${a}\\s*=\\s*["']?${v === undefined ? '' : v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(el.attrs));
  });
}
