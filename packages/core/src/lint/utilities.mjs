import { __unstable__loadDesignSystem as loadDesignSystem } from 'tailwindcss';
import postcss from 'postcss';
import { validateSeed, createThemeGenerator } from '../theme.mjs';

export const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function splitCandidate(value) {
  let depth = 0;
  let start = 0;
  const variants = [];
  for (let index = 0; index < value.length; index++) {
    if (value[index] === '\\') { index++; continue; }
    if ('[('.includes(value[index])) depth++;
    if ('])'.includes(value[index])) depth--;
    if (value[index] === ':' && depth === 0) { variants.push(value.slice(start, index)); start = index + 1; }
  }
  const raw = value.slice(start);
  const important = raw.startsWith('!') || raw.endsWith('!');
  const base = raw.replace(/^!|!$/g, '');
  return { variants, base, important, prefix: value.slice(0, start), suffix: important && raw.endsWith('!') ? '!' : '' };
}

function references(css, names) {
  const tokens = new Set();
  for (const [, name] of css.matchAll(/var\(--([\w-]+)/g)) if (names.has(name)) tokens.add(name);
  return [...tokens].sort(compare);
}

function utilityMetadata(design, names) {
  const entries = design.getClassList().map(([name]) => name);
  const css = design.candidatesToCss(entries);
  return new Map(entries.flatMap((name, index) => {
    if (!css[index]) return [];
    const tokens = references(css[index], names);
    if (!tokens.length) return [];
    return [[name, { tokens, css: css[index] }]];
  }));
}

export function createUtilityCache(assets) {
  const generate = createThemeGenerator(assets);
  const defaults = Object.fromEntries(Object.entries(assets.tokens.seed.seed).map(([name, token]) => [name, token.$value]));
  const cache = new Map();
  return async function utilities(seed = {}) {
    const normalized = validateSeed(seed, defaults);
    const key = `${assets.dataVersion}:${JSON.stringify(normalized)}`;
    if (cache.has(key)) return cache.get(key);
    const theme = generate({ seed: normalized });
    const pending = loadDesignSystem(`${assets.tokens.utilityTheme}\n${theme.artifacts[0].content}`).then(design => {
      const names = new Set(Object.keys(theme.modes.dark));
      const metadata = utilityMetadata(design, names);
      const generated = new Map();
      return { theme, names, metadata, parse(candidate) { return design.parseCandidate(candidate); }, available(candidate) {
        if (!generated.has(candidate)) generated.set(candidate, Boolean(design.candidatesToCss([candidate])[0]));
        return generated.get(candidate);
      }, declarations(candidate) {
        const css = design.candidatesToCss([candidate])[0];
        if (!css) return [];
        const result = [];
        postcss.parse(css).walkDecls(node => result.push({ property: node.prop, value: node.value }));
        return result;
      } };
    });
    cache.set(key, pending);
    if (cache.size > 4) cache.delete(cache.keys().next().value);
    try { return await pending; } catch (error) { cache.delete(key); throw error; }
  };
}
