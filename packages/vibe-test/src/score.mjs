// Quantitative score for one agent answer. Judges cover taste; this covers facts.
// When `wolf lint --json` ships, pass WOLF_LINT="npx werewolf-ui lint --json" and its
// result is attached next to these numbers (see cli.mjs).
import { solidNames } from './variants.mjs';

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

export function scoreAnswer(answer, tokens, { promptId } = {}) {
  const code = extractCode(answer);
  const known = new Set(Object.keys(tokens));
  const solids = new Set(solidNames(tokens));
  const refs = [...code.matchAll(/var\(\s*--([a-z0-9-]+)/gi)].map((m) => m[1]);
  const unknown = [...new Set(refs.filter((r) => !known.has(r)))];
  const used = [...new Set(refs.filter((r) => known.has(r)))];

  let hardcodedColors = 0, hardcodedDims = 0;
  const textOnSolid = [];
  const declared = new Set();
  for (const r of rules(code)) {
    for (const { prop, value } of r.decls) {
      if (prop.startsWith('--')) { if (known.has(prop.slice(2))) declared.add(prop.slice(2)); continue; }
      const noVars = value.replace(/var\([^()]*(?:\([^()]*\))?[^()]*\)/g, '');
      if (COLOR_PROPS.test(prop)) hardcodedColors += (noVars.match(COLOR_LITERAL) ?? []).length;
      if (DIM_PROPS.test(prop)) hardcodedDims += (noVars.match(DIM_LITERAL) ?? []).filter((x) => !/^0(px|rem)?$/.test(x)).length;
    }
    const bg = r.decls.find((d) => /^background(-color)?$/.test(d.prop))?.value ?? '';
    const solid = [...bg.matchAll(/var\(\s*--([a-z0-9-]+)/g)].map((m) => m[1]).find((n) => solids.has(n));
    const hasText = r.decls.some((d) => d.prop === 'color');
    if (solid && hasText) textOnSolid.push(`${r.selector} on --${solid}`);
  }

  return {
    promptId,
    tokensUsed: used.length,
    unknownTokens: unknown,          // hallucinated names
    hardcodedColors,
    hardcodedDims,
    textOnSolid,                     // rule: never put text on color-<hue>
    themeOverrides: promptId === 'p10-theme' ? declared.size : undefined,
  };
}

export function summarize(scores) {
  const sum = (k) => scores.reduce((a, s) => a + (Array.isArray(s[k]) ? s[k].length : s[k] ?? 0), 0);
  return {
    prompts: scores.length,
    tokensUsed: sum('tokensUsed'),
    unknownTokens: sum('unknownTokens'),
    hardcodedColors: sum('hardcodedColors'),
    hardcodedDims: sum('hardcodedDims'),
    textOnSolid: sum('textOnSolid'),
    themeOverrides: scores.find((s) => s.promptId === 'p10-theme')?.themeOverrides ?? null,
  };
}
