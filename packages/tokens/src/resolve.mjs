// Seed + alias.json -> flat token maps and tailwind.css. Plain JS with no Node imports, so the build and the
// browser (the docs Theme panel) run the same code and produce the same bytes. Alias JSON is passed in.
import { derivedTokens, deriveTouchOverrides, themeFor } from './derive.mjs';
import { tailwindCss } from './tailwind.mjs';

const isToken = (n) => n !== null && typeof n === 'object' && '$value' in n;

function* leaves(tree, path = []) {
  for (const [k, v] of Object.entries(tree)) {
    if (k === 'DEFAULT') throw new Error('Root token must be named "$root", not "DEFAULT".');
    if (k.startsWith('$') && k !== '$root') continue;
    if (isToken(v)) yield { path: [...path, k], token: v };
    else if (v && typeof v === 'object') yield* leaves(v, [...path, k]);
  }
}

// color.border.$root -> color-border
const nameOf = (path) => path.filter((p) => p !== '$root').join('-');

const lookup = (tree, ref) => {
  let node = tree;
  for (const key of ref.split('.')) node = node?.[key];
  if (!isToken(node)) throw new Error(`Unknown token reference {${ref}}`);
  return node;
};

function resolveValue(tree, token, seen = []) {
  const v = token.$value;
  const m = typeof v === 'string' ? /^\{([^}]+)\}$/.exec(v) : null;
  if (!m) return { $type: token.$type, $value: v };
  if (seen.includes(m[1])) throw new Error(`Circular token reference {${m[1]}}`);
  const target = resolveValue(tree, lookup(tree, m[1]), [...seen, m[1]]);
  return { $type: token.$type ?? target.$type, $value: target.$value };
}

const family = (f) => (/\s/.test(f) ? `'${f}'` : f);

// DTCG value -> CSS string. Only the types the build uses.
export function toCss({ $type, $value: v }) {
  switch ($type) {
    case 'fontFamily': return Array.isArray(v) ? v.map(family).join(', ') : v;
    case 'cubicBezier': return `cubic-bezier(${v.join(', ')})`;
    // Same string as Style Dictionary's shadow/css/shorthand: layers joined with ", ", inset layers prefixed.
    case 'shadow': return (Array.isArray(v) ? v : [v])
      .map((s) => `${s.inset ? 'inset ' : ''}${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${s.color}`).join(', ');
    default: return v;
  }
}

/**
 * Public tokens for one mode, as { name: css value } in alias order. `_derived` is never in the result.
 * @param {object} alias parsed tokens/alias.json
 * @param {object} derived result of derivedTokens(seed, mode)
 */
export function resolveTokens(alias, derived) {
  const tree = { ...alias, ...derived };
  return Object.fromEntries([...leaves(tree)]
    .filter(({ path }) => path[0] !== '_derived')
    .map(({ path, token }) => [nameOf(path), toCss(resolveValue(tree, token))]));
}

/** Read ordered chart hues from alias.color.chart.1..N. */
export function chartOrderFromAlias(alias) {
  const series = alias?.color?.chart;
  if (!series || typeof series !== 'object' || Array.isArray(series)) {
    throw new TypeError('alias must define color.chart.1 through color.chart.8.');
  }
  const keys = Object.keys(series).filter((k) => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b));
  if (keys.length === 0 || keys.length > 8) {
    throw new TypeError('alias must define 1 to 8 numeric color.chart entries.');
  }
  return keys.map((key, i) => {
    if (key !== String(i + 1)) {
      throw new TypeError(`alias color.chart keys must be contiguous 1..${keys.length}; missing ${i + 1}.`);
    }
    const value = series[key]?.$value;
    const match = typeof value === 'string' ? /^\{color\.([a-z]+)\}$/.exec(value) : null;
    if (!match) {
      throw new TypeError(`alias color.chart.${key}.$value must reference {color.<hue>}.`);
    }
    return match[1];
  });
}

/** Bind chart role aliases to the supplied series order without mutating the packaged alias data. */
export function aliasForChart(alias, chart) {
  const mapped = structuredClone(alias);
  const series = mapped.color?.chart;
  if (!series || typeof series !== 'object') throw new TypeError('alias must define color.chart.1 through color.chart.8.');
  chart.forEach((hue, i) => {
    const token = series[String(i + 1)];
    if (!token || typeof token !== 'object' || !('$value' in token)) throw new TypeError(`alias is missing color.chart.${i + 1}.`);
    token.$value = `{color.${hue}}`;
    const background = mapped.color?.background?.chart?.[String(i + 1)];
    if (!background) throw new TypeError(`alias is missing color.background.chart.${i + 1}.`);
    background.$value = `{color.background.${hue}}`;
    const strong = mapped.color?.background?.['chart-strong']?.[String(i + 1)];
    const onChart = mapped.color?.text?.['on-chart']?.[String(i + 1)];
    if (onChart) onChart.$value = `{_derived.hue.${hue}.on-solid}`;
    if (strong) strong.$value = `{_derived.hue.${hue}.strong}`;
  });
  return mapped;
}

/** Same shape as the json/<mode>.json file. */
export function tokensJson(tokens, chart) {
  return JSON.stringify({ tokens, chartPalette: chart.map((_, i) => `color-chart-${i + 1}`) }, null, 2) + '\n';
}

/**
 * Everything a seed produces for the web, from one code path.
 * @param {{ accent: string, 'gray-tint'?: number, 'radius-base'?: string }} seed plain seed values
 * @param {object} alias parsed tokens/alias.json
 */
export function resolveTheme(seed, alias, { colorMode = 'dark' } = {}) {
  const dark = resolveTokens(alias, derivedTokens(seed, 'dark'));
  const light = resolveTokens(alias, derivedTokens(seed, 'light'));
  const touch = deriveTouchOverrides();
  const checks = themeFor(seed).checks.map(check => ({ ...check }));
  return { dark, light, touch, tailwind: tailwindCss({ dark, light, touch, colorMode }), checks };
}

export const tokensCss = (seed, alias, colorMode = 'dark') => resolveTheme(seed, alias, { colorMode }).tailwind;
