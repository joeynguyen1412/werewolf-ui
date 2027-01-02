import fs from 'node:fs/promises';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { parse } from 'culori';
import { derivedTokens } from './derive.mjs';
import { aliasForChart, chartOrderFromAlias, resolveTheme, tokensJson } from './resolve.mjs';
import { captureNativeTokens, kotlinTheme, swiftTheme } from './native-theme.mjs';
import { assertColorMode, modeBlocks, modeSelector, systemDarkBlock } from './color-mode.mjs';

const MODES = ['dark', 'light'];
const pascal = (s) => s.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
const camel = (s) => pascal(s).replace(/^\w/, (c) => c.toLowerCase());

export function validateOutputOptions({ out, platforms }) {
  if (typeof out !== 'string' || out.trim() === '') throw new TypeError('out must be a non-empty directory path.');
  validatePlatforms(platforms);
}

export function validatePlatforms(platforms) {
  if (!Array.isArray(platforms) || platforms.length === 0 || new Set(platforms).size !== platforms.length ||
      [...platforms].some(platform => !['web', 'ios', 'android'].includes(platform))) {
    throw new TypeError('platforms must be a non-empty unique subset of web, ios, android.');
  }
}

function validateAlias(alias) {
  if (!alias || typeof alias !== 'object' || Array.isArray(alias) || Object.hasOwn(alias, '_derived')) {
    throw new TypeError('alias must contain public reference tokens.');
  }
  let count = 0;
  function visit(group) {
    for (const [name, token] of Object.entries(group)) {
      if (name === 'DEFAULT') throw new TypeError('Root token must be named "$root", not "DEFAULT".');
      if (name.startsWith('$') && name !== '$root') continue;
      if (!token || typeof token !== 'object' || Array.isArray(token)) throw new TypeError(`Invalid alias group ${name}.`);
      if (Object.hasOwn(token, '$value')) {
        if (typeof token.$value !== 'string' || !/^\{[^{}]+\}$/.test(token.$value)) {
          throw new TypeError(`alias token ${name} must have a reference value.`);
        }
        count++;
      } else visit(token);
    }
  }
  visit(alias);
  if (count === 0) throw new TypeError('alias must contain public reference tokens.');
}

function validateChart(chart, theme) {
  if (!Array.isArray(chart) || chart.length === 0 || chart.length > 8 || new Set(chart).size !== chart.length ||
      [...chart].some(hue => typeof hue !== 'string' || !/^[a-z]+$/.test(hue) ||
        MODES.some(mode => !Object.hasOwn(theme[mode], `color-${hue}`) || !parse(theme[mode][`color-${hue}`])))) {
    throw new TypeError('chart must be a non-empty unique list of up to eight public color hues.');
  }
}

StyleDictionary.registerTransform({
  name: 'name/werewolf',
  type: 'name',
  // color.border.$root -> color-border, color.text.on-accent -> color-text-on-accent
  transform: (t) => t.path.filter((p) => p !== '$root').join('-'),
});

const value = (t) => t.$value ?? t.value;
const rgba = (hex) => {
  const c = parse(hex);
  return { r: c.r, g: c.g, b: c.b, a: c.alpha ?? 1 };
};
const num = (v) => parseFloat(v);
const argb = (hex) => {
  const h = hex.replace('#', '').toUpperCase();
  return (h.length === 8 ? h.slice(6, 8) + h.slice(0, 6) : 'FF' + h.slice(0, 6));
};
const isFontSize = (t) => t.path[0] === 'font' || t.path[0] === 'line-height' || t.path.at(-1) === 'leading' || (t.path.at(-1) === 'size' && t.path[0] !== 'size');
const f = (n) => Number(n.toFixed(4));

// Web-only tokens (Joey, 2026-10-15): native platforms have their own safe area and stacking, so the safe area
// insets and the z-index scale are left out of Swift and Kotlin. So is the bottom Sheet's iOS-like scrim and spring
// (Joey, 2026-11-18): native sheets take their dim and motion from the platform.
export const isWebOnly = (t) => t.path[0] === 'z-index' || t.path[0] === 'letter-spacing' || (t.path[0] === 'spacing' && t.path[1] === 'safe') || t.path.at(-1) === 'scrim-sheet' || t.path.at(-1) === 'spring';

function nativeLines(dictionary, lang, touch) {
  const out = [];
  for (const t of dictionary.allTokens) {
    if (isWebOnly(t)) continue;
    const name = camel(t.name);
    const v = touch[t.name] ?? value(t);
    switch (t.$type) {
      case 'color': {
        const { r, g, b, a } = rgba(v);
        if (lang === 'swift') out.push(`    public static let ${name} = Color(.sRGB, red: ${f(r)}, green: ${f(g)}, blue: ${f(b)}, opacity: ${f(a)})`);
        else out.push(`    val ${name} = Color(0x${argb(v)})`);
        break;
      }
      case 'dimension':
        out.push(lang === 'swift' ? `    public static let ${name}: CGFloat = ${num(v)}` : `    val ${name} = ${num(v)}.${isFontSize(t) ? 'sp' : 'dp'}`);
        break;
      case 'fontWeight':
      case 'number':
        out.push(lang === 'swift' ? `    public static let ${name}: Double = ${v}` : `    const val ${name} = ${v}f`);
        break;
      case 'duration':
        out.push(lang === 'swift' ? `    public static let ${name}: TimeInterval = ${num(v) / 1000}` : `    const val ${name}Ms = ${num(v)}`);
        break;
      case 'fontFamily':
        out.push(lang === 'swift' ? `    public static let ${name} = "${String(v).split(',')[0].replace(/['"]/g, '').trim()}"` : `    const val ${name} = "${String(v).split(',')[0].replace(/['"]/g, '').trim()}"`);
        break;
      default: // shadow, cubicBezier: web only in v1
        break;
    }
  }
  return out;
}

StyleDictionary.registerFormat({
  name: 'werewolf/swift',
  format: ({ dictionary, options }) => [
    '// Do not edit. Generated from @werewolf-ui/tokens.',
    'import SwiftUI',
    '',
    `public enum ${options.typeName} {`,
    ...nativeLines(dictionary, 'swift', options.touch),
    `    public static let chartPalette: [Color] = [${options.chart.map((_, i) => camel(`color-chart-${i + 1}`)).join(', ')}]`,
    '}',
    '',
  ].join('\n'),
});
StyleDictionary.registerFormat({
  name: 'werewolf/kotlin',
  format: ({ dictionary, options }) => [
    '// Do not edit. Generated from @werewolf-ui/tokens.',
    'package dev.werewolfui.tokens',
    '',
    'import androidx.compose.ui.graphics.Color',
    'import androidx.compose.ui.unit.dp',
    'import androidx.compose.ui.unit.sp',
    '',
    `object ${options.typeName} {`,
    ...nativeLines(dictionary, 'kotlin', options.touch),
    `    val chartPalette = listOf(${options.chart.map((_, i) => camel(`color-chart-${i + 1}`)).join(', ')})`,
    '}',
    '',
  ].join('\n'),
});

export async function renderTokens({ seed, alias, chart, platforms, colorMode = 'dark' }) {
  validatePlatforms(platforms);
  assertColorMode(colorMode);
  validateAlias(alias);
  const chartOrder = chart === undefined ? chartOrderFromAlias(alias) : chart;
  validateChart(chartOrder, resolveTheme(seed, alias));
  const effectiveAlias = aliasForChart(alias, chartOrder);
  const theme = resolveTheme(seed, effectiveAlias, { colorMode });
  const artifacts = new Map();
  const publicOnly = (t) => t.path[0] !== '_derived';
  for (const mode of MODES) {
    const config = {
      tokens: { ...effectiveAlias, ...derivedTokens(seed, mode) },
      usesDtcg: true,
      log: { verbosity: 'silent', warnings: 'disabled' },
      platforms: {
        css: {
          transforms: ['attribute/cti', 'name/werewolf', 'color/css', 'fontFamily/css', 'cubicBezier/css', 'shadow/css/shorthand'],
          buildPath: 'web/',
          files: [{
            destination: `${mode}.css`,
            format: 'css/variables',
            filter: publicOnly,
            options: { selector: modeSelector(colorMode, mode), outputReferences: false },
          }],
        },
        ios: {
          transforms: ['attribute/cti', 'name/werewolf', 'fontFamily/css'],
          buildPath: 'ios/',
          files: [{ destination: `Werewolf${pascal(mode)}.swift`, format: 'werewolf/swift', filter: publicOnly, options: { typeName: `Werewolf${pascal(mode)}`, chart: chartOrder, touch: theme.touch } }],
        },
        android: {
          transforms: ['attribute/cti', 'name/werewolf', 'fontFamily/css'],
          buildPath: 'android/',
          files: [{ destination: `Werewolf${pascal(mode)}.kt`, format: 'werewolf/kotlin', filter: publicOnly, options: { typeName: `Werewolf${pascal(mode)}`, chart: chartOrder, touch: theme.touch } }],
        },
      },
    };
    config.platforms = Object.fromEntries(Object.entries(config.platforms)
      .filter(([name]) => platforms.includes(name === 'css' ? 'web' : name)));
    const sd = new StyleDictionary(config);
    const formatted = await sd.formatAllPlatforms();
    for (const files of Object.values(formatted)) {
      for (const { destination, output } of files) artifacts.set(destination, output);
    }
  }
  if (platforms.includes('web')) {
    combineWebCss(artifacts, theme.touch, colorMode);
    artifacts.set('web/tailwind.css', theme.tailwind);
  }
  if (platforms.includes('ios') || platforms.includes('android')) {
    const captured = {
      dark: await captureNativeTokens({ ...effectiveAlias, ...derivedTokens(seed, 'dark') }),
      light: await captureNativeTokens({ ...effectiveAlias, ...derivedTokens(seed, 'light') }),
    };
    if (platforms.includes('ios')) artifacts.set('ios/WerewolfTokens.swift', swiftTheme(captured));
    if (platforms.includes('android')) artifacts.set('android/WerewolfTokens.kt', kotlinTheme(captured));
  }
  for (const mode of MODES) artifacts.set(`json/${mode}.json`, tokensJson(theme[mode], chartOrder));
  return [...artifacts.keys()].sort().map(file => ({ path: file, content: artifacts.get(file) }));
}

export async function writeTokens({ seed, alias, chart, out, platforms, colorMode = 'dark' }) {
  validateOutputOptions({ out, platforms });
  const artifacts = await renderTokens({ seed, alias, chart, platforms, colorMode });
  for (const file of artifacts) {
    const destination = path.join(out, file.path);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, file.content);
  }
  return { out, files: artifacts.map(file => file.path) };
}

const COARSE = '@media (pointer: coarse)';
// Lines may end with a trailing doc comment after the semicolon, so do not anchor on `;$`.
const decls = (css) => [...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(([, n, v]) => [n, v.trim()]);
const block = (selector, entries, indent = '') =>
  [`${indent}${selector} {`, ...entries.map(([n, v]) => `${indent}  ${n}: ${v};`), `${indent}}`].join('\n');
const coarseBlock = (selector, touch) => `${COARSE} {\n${block(selector, Object.entries(touch).map(([n, v]) => [`--${n}`, v]), '  ')}\n}`;

// Shared non-color tokens stay outside theme blocks so light mode cannot undo touch sizes.
function combineWebCss(artifacts, touch, colorMode) {
  const raw = Object.fromEntries(MODES.map((m) => [m, artifacts.get(`web/${m}.css`)]));
  const byMode = Object.fromEntries(MODES.map((m) => [m, decls(raw[m])]));
  const light = new Map(byMode.light);
  const shared = byMode.dark.filter(([n, v]) => !n.startsWith('--color-') && light.get(n) === v).map(([n]) => n);
  const sharedSet = new Set(shared);
  for (const n of Object.keys(touch)) {
    if (!sharedSet.has(`--${n}`)) throw new Error(`touch override --${n} must be a shared non-color token`);
  }
  const header = '/* Do not edit. Generated from @werewolf-ui/tokens. */';
  const css = [
    header,
    block(':root', byMode.dark.filter(([n]) => sharedSet.has(n))),
    ...modeBlocks(colorMode, (selector, mode, indent) => block(selector, byMode[mode].filter(([n]) => !sharedSet.has(n)), indent)),
    coarseBlock(':root', touch),
  ].join('\n\n') + '\n';
  artifacts.set('web/werewolf.css', css);
  const systemDark = systemDarkBlock(colorMode, (selector, mode, indent) => block(selector, byMode[mode], indent));
  for (const m of MODES) {
    const parts = [raw[m].trimEnd(), ...(m === 'dark' && systemDark ? [systemDark] : []), coarseBlock(modeSelector(colorMode, m), touch)];
    artifacts.set(`web/${m}.css`, `${parts.join('\n\n')}\n`);
  }
}
