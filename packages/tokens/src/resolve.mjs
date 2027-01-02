// Seed + alias.json -> flat token maps and tailwind.css. Plain JS with no Node imports, so the build and the
// browser (the docs Theme panel) run the same code and produce the same bytes. Alias JSON is passed in.
import { derivedTokens, deriveTouchOverrides, themeFor, toCssDerived } from './derive.mjs';
import { rootMode } from './color-mode.mjs';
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
    case 'cubicBezier': return Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : v;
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
  const tree = { ...alias, ...toCssDerived(derived) };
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

/** Same shape as the json/*.tokens.json and werewolf.resolver.json files. */
function resolveDtcgToken(tree, token, seen = []) {
  const v = token.$value;
  const m = typeof v === 'string' ? /^\{([^}]+)\}$/.exec(v) : null;
  if (!m) {
    const out = { $type: token.$type, $value: structuredClone(v) };
    if (token.$extensions) out.$extensions = structuredClone(token.$extensions);
    return out;
  }
  if (seen.includes(m[1])) throw new Error(`Circular token reference {${m[1]}}`);
  const target = resolveDtcgToken(tree, lookup(tree, m[1]), [...seen, m[1]]);
  const out = { $type: token.$type ?? target.$type, $value: target.$value };
  const extensions = token.$extensions ?? target.$extensions;
  if (extensions) out.$extensions = extensions;
  return out;
}

function collectLeafTypes(node, out = new Set()) {
  if (isToken(node)) {
    if (node.$type) out.add(node.$type);
    return out;
  }
  for (const [k, v] of Object.entries(node)) {
    if ((!k.startsWith('$') || k === '$root') && v && typeof v === 'object') collectLeafTypes(v, out);
  }
  return out;
}

function hoistGroupTypes(node, inheritedType) {
  if (isToken(node)) {
    const out = {};
    if (node.$type && node.$type !== inheritedType) out.$type = node.$type;
    out.$value = node.$value;
    if (node.$description !== undefined) out.$description = node.$description;
    if (node.$extensions !== undefined) out.$extensions = node.$extensions;
    return out;
  }
  const types = collectLeafTypes(node);
  const groupType = types.size === 1 ? [...types][0] : undefined;
  const nextInherited = groupType ?? inheritedType;
  const out = {};
  if (groupType && groupType !== inheritedType) out.$type = groupType;
  if (node.$description !== undefined) out.$description = node.$description;
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('$') && k !== '$root') continue;
    out[k] = hoistGroupTypes(v, nextInherited);
  }
  return out;
}

function formatDtcgJson(node, indent = 0) {
  if (isToken(node)) return JSON.stringify(node);
  const pad = ' '.repeat(indent);
  const inner = ' '.repeat(indent + 2);
  const entries = Object.entries(node).map(([k, v]) => {
    const rendered = v && typeof v === 'object' && !Array.isArray(v)
      ? formatDtcgJson(v, indent + 2)
      : JSON.stringify(v);
    return `${inner}${JSON.stringify(k)}: ${rendered}`;
  });
  return `{\n${entries.join(',\n')}\n${pad}}`;
}

function resolveSubtree(node, tree) {
  if (isToken(node)) {
    const resolved = resolveDtcgToken(tree, node);
    if (node.$description !== undefined) resolved.$description = node.$description;
    return resolved;
  }
  const out = {};
  if (node.$description !== undefined) out.$description = node.$description;
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('$') && k !== '$root') continue;
    if (v && typeof v === 'object') out[k] = resolveSubtree(v, tree);
  }
  return out;
}

const TOUCH_DESCRIPTIONS = {
  'size-element-md': 'Touch target height for md controls under pointer: coarse.',
  'size-element-lg': 'Touch target height for lg controls under pointer: coarse.',
  'size-element-xl': 'Touch target height for xl controls under pointer: coarse.',
  'size-target-min': 'Minimum touch target size (44px) under pointer: coarse.',
  'font-size-input': 'Minimum input font size (16px) under pointer: coarse to prevent iOS Safari focus zoom.',
};

function buildTouchTree() {
  const touch = deriveTouchOverrides();
  const px = (key) => ({
    $type: 'dimension',
    $value: { value: parseFloat(touch[key]), unit: 'px' },
    $description: TOUCH_DESCRIPTIONS[key],
  });
  return hoistGroupTypes({
    size: {
      element: {
        md: px('size-element-md'),
        lg: px('size-element-lg'),
        xl: px('size-element-xl'),
      },
      target: {
        min: px('size-target-min'),
      },
    },
    font: {
      size: {
        input: px('font-size-input'),
      },
    },
  });
}

/**
 * Produce the 5 Design Tokens 2025.10 JSON export files for one seed + alias.
 * Returns { 'base.tokens.json', 'light.tokens.json', 'dark.tokens.json', 'touch.tokens.json', 'werewolf.resolver.json' }.
 */
export function dtcgExportFiles({ seed, alias, colorMode = 'dark' }) {
  const darkTree = { ...alias, ...derivedTokens(seed, 'dark') };
  const lightTree = { ...alias, ...derivedTokens(seed, 'light') };
  const baseRaw = {};
  const lightRaw = {};
  const darkRaw = {};

  for (const [k, v] of Object.entries(alias)) {
    if (k.startsWith('$') && k !== '$root') continue;
    if (!v || typeof v !== 'object') continue;
    const resolvedLight = resolveSubtree(v, lightTree);
    const resolvedDark = resolveSubtree(v, darkTree);
    if (k === 'color' || k === 'shadow' || JSON.stringify(resolvedLight) !== JSON.stringify(resolvedDark)) {
      lightRaw[k] = resolvedLight;
      darkRaw[k] = resolvedDark;
    } else {
      baseRaw[k] = resolvedDark;
    }
  }

  const base = hoistGroupTypes(baseRaw);
  const light = hoistGroupTypes(lightRaw);
  const dark = hoistGroupTypes(darkRaw);
  const touch = buildTouchTree();
  const resolver = {
    $schema: 'https://www.designtokens.org/schemas/2025.10/resolver.json',
    version: '2025.10',
    sets: {
      base: { sources: [{ $ref: './base.tokens.json' }] },
    },
    modifiers: {
      theme: {
        description: 'Color theme mode (light or dark).',
        contexts: {
          light: [{ $ref: './light.tokens.json' }],
          dark: [{ $ref: './dark.tokens.json' }],
        },
        default: rootMode(colorMode),
      },
      input: {
        description: 'Pointer input precision (mouse or touch).',
        contexts: {
          mouse: [],
          touch: [{ $ref: './touch.tokens.json' }],
        },
        default: 'mouse',
      },
    },
    resolutionOrder: [
      { $ref: '#/sets/base' },
      { $ref: '#/modifiers/theme' },
      { $ref: '#/modifiers/input' },
    ],
  };

  return {
    'base.tokens.json': `${formatDtcgJson(base)}\n`,
    'light.tokens.json': `${formatDtcgJson(light)}\n`,
    'dark.tokens.json': `${formatDtcgJson(dark)}\n`,
    'touch.tokens.json': `${formatDtcgJson(touch)}\n`,
    'werewolf.resolver.json': `${JSON.stringify(resolver, null, 2)}\n`,
  };
}

function mergeDtcgTrees(target, source, sourceType) {
  for (const [k, v] of Object.entries(source)) {
    if (k.startsWith('$') && k !== '$root') continue;
    if (isToken(v)) {
      const token = structuredClone(v);
      const effectiveType = token.$type ?? sourceType;
      if (effectiveType && !token.$type) token.$type = effectiveType;
      target[k] = token;
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      const existing = target[k];
      if (!existing || typeof existing !== 'object' || Array.isArray(existing) || isToken(existing)) {
        target[k] = {};
      }
      if (v.$description !== undefined) target[k].$description = v.$description;
      mergeDtcgTrees(target[k], v, v.$type ?? sourceType);
    }
  }
  return target;
}

/** Resolve a DTCG 2025.10 resolver document and referenced token files for a modifier input map. */
export function resolveDtcgExport(resolver, files, input = {}) {
  const doc = typeof resolver === 'string' ? JSON.parse(resolver) : resolver;
  if (!doc || typeof doc !== 'object' || Array.isArray(doc) || doc.version !== '2025.10') {
    throw new TypeError('resolver must be a DTCG 2025.10 resolver document.');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('resolver input must be a plain object.');
  }
  const modifiers = doc.modifiers ?? {};
  for (const [key, val] of Object.entries(input)) {
    if (!Object.hasOwn(modifiers, key)) throw new TypeError(`Unknown resolver modifier "${key}".`);
    if (typeof val !== 'string' || !Object.hasOwn(modifiers[key].contexts ?? {}, val)) {
      throw new TypeError(`Invalid context ${JSON.stringify(val)} for modifier "${key}".`);
    }
  }

  const readFileDoc = (ref) => {
    const clean = String(ref).replace(/^\.\//, '');
    const raw = files[clean] ?? files[ref] ?? files[`json/${clean}`];
    if (raw === undefined) throw new Error(`Missing resolver source "${ref}".`);
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  };

  const merged = {};
  for (const step of doc.resolutionOrder ?? []) {
    const ref = step?.$ref;
    if (typeof ref !== 'string') throw new TypeError('Invalid resolutionOrder entry.');
    const setMatch = /^#\/sets\/([^/]+)$/.exec(ref);
    const modMatch = /^#\/modifiers\/([^/]+)$/.exec(ref);
    let sources;
    if (setMatch) {
      const setObj = doc.sets?.[setMatch[1]];
      if (!setObj) throw new Error(`Unknown set "${setMatch[1]}".`);
      sources = setObj.sources ?? [];
    } else if (modMatch) {
      const modName = modMatch[1];
      const modObj = modifiers[modName];
      if (!modObj) throw new Error(`Unknown modifier "${modName}".`);
      const ctx = Object.hasOwn(input, modName) ? input[modName] : modObj.default;
      if (typeof ctx !== 'string' || !Object.hasOwn(modObj.contexts ?? {}, ctx)) {
        throw new TypeError(`Invalid context ${JSON.stringify(ctx)} for modifier "${modName}".`);
      }
      sources = modObj.contexts[ctx];
    } else {
      throw new TypeError(`Unsupported resolutionOrder reference "${ref}".`);
    }
    for (const src of sources) {
      const fileDoc = readFileDoc(src.$ref);
      mergeDtcgTrees(merged, fileDoc, fileDoc.$type);
    }
  }
  return merged;
}

/** Convert a resolved DTCG 2025.10 token tree into a flat CSS token map. */
export function dtcgTokensToCss(tree) {
  const out = {};
  function walk(node, inheritedType, trail) {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$') && k !== '$root') continue;
      if (!v || typeof v !== 'object') continue;
      const at = [...trail, k];
      if (isToken(v)) {
        const extCss = v.$extensions?.['dev.werewolf-ui']?.css;
        if (extCss !== undefined) {
          out[nameOf(at)] = extCss;
        } else {
          const type = v.$type ?? inheritedType;
          const legacy = toCssDerived({ _t: { $type: type, $value: v.$value } })._t;
          out[nameOf(at)] = toCss(legacy);
        }
      } else {
        walk(v, v.$type ?? inheritedType, at);
      }
    }
  }
  walk(tree, tree?.$type, []);
  return out;
}

/** Extract the ordered chart series token names from a resolved DTCG token tree. */
export function dtcgChartPalette(tree) {
  const series = tree?.color?.chart;
  if (!series || typeof series !== 'object' || Array.isArray(series)) {
    throw new TypeError('DTCG token tree must define color.chart.1 through color.chart.N.');
  }
  const keys = Object.keys(series).filter((k) => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b));
  if (keys.length === 0 || keys.length > 8) {
    throw new TypeError('DTCG token tree must define 1 to 8 numeric color.chart entries.');
  }
  return keys.map((key, i) => {
    if (key !== String(i + 1)) {
      throw new TypeError(`color.chart keys must be contiguous 1..${keys.length}; missing ${i + 1}.`);
    }
    return `color-chart-${key}`;
  });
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
