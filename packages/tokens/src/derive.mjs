// Seed -> internal `_derived` tokens for one mode.
// Color math lives in `theme.mjs` (Designer's theme generator: OKLCH, sRGB gamut, WCAG 2 + APCA).
// `deriveColors` keeps the original stub's input and output shape.
import { generateTheme, HUES as HUE_SPEC, STATUS, CONTENT_SOLIDS, GLOSSY_SOLIDS } from './theme.mjs';

// Fixed OKLCH hues of the hue palette (gray uses the seed hue).
export const HUES = Object.fromEntries(Object.entries(HUE_SPEC).filter(([, v]) => v).map(([k, v]) => [k, v.h]));

const NEUTRAL_KEYS = ['page', 'surface', 'raised', 'sunken', 'inverse', 'seat-top', 'seat-bottom', 'picked-top', 'picked-bottom', 'well', 'track', 'knob'];
const TEXT_KEYS = ['text-primary', 'text-secondary', 'text-tertiary', 'text-disabled', 'text-inverse', 'border', 'border-strong', 'border-control'];
const PALETTE = ['gray', ...Object.keys(HUES)];

// Both modes come from one generator run; cache it so dark + light builds compute once per seed.
const cache = new Map();
export function themeFor(seed) {
  const key = JSON.stringify([seed.accent, seed['gray-tint'] ?? 0]);
  if (!cache.has(key)) cache.set(key, generateTheme(seed));
  return cache.get(key);
}

/**
 * @param {{ accent: string, 'gray-tint'?: number }} seed  seed values (accent hex, gray-tint 0..1)
 * @param {'dark'|'light'} mode
 * @returns {{ neutral: Record<string,string>, accent: { solid, 'on-solid', muted, text, 'on-muted' },
 *             hue: Record<string,{ solid, background, border, text }>,
 *             status: Record<'danger'|'success'|'warning'|'info',{ solid, 'on-solid' }>, overlay: { hover, pressed, scrim } }}  hex strings
 */
export function deriveColors(seed, mode) {
  if (mode !== 'dark' && mode !== 'light') throw new Error(`mode must be "dark" or "light", got "${mode}"`);
  const theme = themeFor(seed);
  const failures = theme.checks.filter((c) => !c.pass);
  if (failures.length) {
    throw new Error(`theme generator: ${failures.length} contrast/gamut check(s) failed: ` +
      failures.map((f) => `${f.mode} ${f.token} on ${f.on} ${f.metric} ${f.value} < ${f.min}`).join('; '));
  }
  const t = theme.tokens[mode];
  const h = (k) => t[k].hex;
  return {
    'focus-ring': h('focus-ring'),
    chart: { 'marker-border': '#ffffff', band: Object.fromEntries([1, 2, 3, 4].map((i) => [i, h(`band-${theme.chart.order?.[0] ?? 'orange'}-${i}`)])) },
    neutral: Object.fromEntries([
      ...NEUTRAL_KEYS.map((k) => [k, h(`background-${k}`)]),
      ...TEXT_KEYS.map((k) => [k, h(k)]),
      ['disabled', h('background-disabled')],
    ]),
    // material (glass) levels, solved in theme.mjs; refract refers to thick in alias.json.
    material: {
      thin: h('background-material-thin'),
      thick: h('background-material-thick'),
      clear: h('background-material-clear'),
      chrome: h('background-material-chrome'),
      edge: h('border-material-edge'),
      highlight: h('overlay-highlight-on-material'),
    },
    accent: {
      solid: h('accent'),
      hot: h('accent-hot'),
      deep: h('accent-deep'),
      'on-solid': h('on-accent'),
      muted: h('accent-muted'),
      text: h('text-accent'),
      'on-muted': h('text-on-muted'),
    },
    hue: Object.fromEntries(PALETTE.map((name) => [name, {
      solid: h(name),
      background: h(`background-${name}`),
      strong: h(`background-strong-${name}`),
      band: Object.fromEntries([1, 2, 3, 4].map((i) => [i, h(`band-${name}-${i}`)])),
      border: h(`border-${name}`),
      text: h(`text-${name}`),
      'on-solid': h(`text-on-${name}`),
    }])),
    // The status solids and their foreground. color-success and color-warning alias their hue solid in alias.json;
    // color-danger and color-info read `solid` here, the hue darkened for white text (WHITE_ON_STATUS).
    status: Object.fromEntries(Object.keys(STATUS).map((s) => [s, { solid: h(s), 'on-solid': h(`text-on-${s}`) }])),
    overlay: {
      hover: h('overlay-hover'),
      pressed: h('overlay-pressed'),
      scrim: h('overlay-scrim'),
      'scrim-sheet': h('overlay-scrim-sheet'),
      // Per solid that carries content: hover-on-accent, pressed-on-accent, hover-on-danger, ...
      ...Object.fromEntries(Object.keys(CONTENT_SOLIDS).flatMap((s) =>
        ['hover', 'pressed'].map((state) => [`${state}-on-${s}`, h(`overlay-${state}-on-${s}`)]))),
      // Gloss on the solids with a glossy Button: highlight-on-accent, shade-on-accent, highlight-on-danger, ...
      ...Object.fromEntries(GLOSSY_SOLIDS.flatMap((s) =>
        ['highlight', 'shade'].map((layer) => [`${layer}-on-${s}`, h(`overlay-${layer}-on-${s}`)]))),
      // Bevel of a raised knob, thumb or key.
      'highlight-on-raised': h('overlay-highlight-on-raised'),
      'shade-on-raised': h('overlay-shade-on-raised'),
    },
  };
}

import { radiusScale, cornerSmoothing } from './radius.mjs';

// The motion of a bottom Sheet (Joey, 2026-11-18): present, dismiss and the settle-back after a swipe, like the iOS
// system sheet. The platform vendor does not publish the sheet's own spring. This is SwiftUI's documented default spring,
// Animation.smooth: perceptual duration 0.5s, bounce 0, which is critically damped. WWDC23 "Animate with springs"
// gives the model: mass 1, stiffness (2π / duration)², so x(t) = 1 - (1 + ωt)·e^(-ωt) with ω = 2π / duration.
// A spring has no end, so CSS runs it for `run` seconds (duration-spring), where 0.26% of the distance is left, and the
// last frame jumps to 1. CSS cannot carry the release velocity of a swipe into the curve the way UIKit does.
export const SPRING = { duration: 0.5, bounce: 0, run: 0.65 };

/** A critically damped spring as CSS linear(): sampled over the run time, then reduced to the points that matter. */
export function springEasing({ duration, run }, tolerance = 0.001) {
  const w = (2 * Math.PI) / duration;
  const n = 400;
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * run;
    return [i / n, i === n ? 1 : 1 - (1 + w * t) * Math.exp(-w * t)];
  });
  // Ramer-Douglas-Peucker on the progress curve: keep a point only where a straight line would miss by more than
  // the tolerance.
  const keep = new Set([0, n]);
  const split = (a, b) => {
    let max = 0;
    let at = -1;
    const [x1, y1] = points[a];
    const [x2, y2] = points[b];
    for (let i = a + 1; i < b; i++) {
      const [x, y] = points[i];
      const d = Math.abs(y - (y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)));
      if (d > max) [max, at] = [d, i];
    }
    if (max > tolerance) {
      keep.add(at);
      split(a, at);
      split(at, b);
    }
  };
  split(0, n);
  const round = (v, digits) => Number(v.toFixed(digits));
  const stops = [...keep].sort((a, b) => a - b).map((i) => {
    if (i === 0) return '0';
    if (i === n) return '1';
    const [x, y] = points[i];
    return `${round(y, 3)} ${round(x * 100, 1)}%`;
  });
  return `linear(${stops.join(', ')})`;
}
export { RADIUS_PRESETS, RADIUS_PRESET_NAMES, INNER_MAX, ITEM_INSET, CORNER_SMOOTHING, radiusScale, cornerSmoothing } from './radius.mjs';

// Touch overrides, emitted by build.mjs as one `@media (pointer: coarse)` block.
// Size follows the input method, not the screen width: one size set for every screen, raised on touch.
// On touch md, lg and xl move up the size ladder (36, 44, 48px) and stay three distinct heights; sm keeps its look
// and every control reaches 44px through size-target-min. Input text is 16px on touch because iOS Safari zooms the
// page when an input's font is smaller.
export const TOUCH = { 'element-md': 36, 'element-lg': 44, 'element-xl': 48, 'target-min': 44, 'font-size-input': 16 };

export function deriveTouchOverrides() {
  const px = (n) => `${n}px`;
  return {
    'size-element-md': px(TOUCH['element-md']),
    'size-element-lg': px(TOUCH['element-lg']),
    'size-element-xl': px(TOUCH['element-xl']),
    'size-target-min': px(TOUCH['target-min']),
    'font-size-input': px(TOUCH['font-size-input']),
  };
}

// Shared non-color scales. Foundation values approved by Joey on 2026-10-15.
// Shadows differ per mode: deriveShadows below.
export function deriveScales(seed) {
  return {
    'border-width': '1px',
    outline: { 'width-focus-ring': '2px', 'offset-focus-ring': '2px' },
    radius: { none: '0px', ...radiusScale(seed['radius-base']), full: '9999px' },
    // Corner smoothing (2026-11-21; pending review): 0.6 is the iOS continuous corner, 0 for the sharp and pill presets. It follows
    // radius-base and is not a seed choice of its own: radius-base sets the size and the curve together.
    corner: { smoothing: cornerSmoothing(seed['radius-base']) },
    // Control heights on mouse: one ladder for every seed (DESIGN.md 9). md is the default control. Touch: TOUCH above.
    size: { 'element-sm': '28px', 'element-md': '32px', 'element-lg': '36px', 'element-xl': '44px', 'target-min': '24px',
      // Inline sizes (Joey, 2026-11-08): fixed heights for badges, keys, tokens and counts. They do not change on touch.
      'inline-xs': '16px', 'inline-sm': '20px', 'inline-md': '24px',
      // Icon sizes (Joey, 2026-11-09): the box of an icon a component draws. They do not change on touch; the target does.
      'icon-sm': '12px', 'icon-md': '16px', 'icon-lg': '20px',
      // Panel widths by role (Joey, 2026-10-15): fixed-width panels, not containers. Dialog keeps max-w-* containers.
      'panel-sidebar': '256px', 'panel-popover': '288px', 'panel-sm': '320px', 'panel-md': '384px', 'panel-lg': '448px', 'panel-xl': '640px' },
    // Padding, gaps and margins: a 2px compact step, then the 4px grid.
    spacing: { '2xs': '2px', xs: '4px', sm: '8px', md: '12px', lg: '16px', xl: '24px', '2xl': '32px', '3xl': '48px', '4xl': '64px', '5xl': '96px',
      // Safe area insets (Joey, 2026-10-15): web only, added to a component's own padding, never max(). They are 0
      // unless the page sets viewport-fit=cover.
      'safe-top': 'env(safe-area-inset-top, 0px)', 'safe-right': 'env(safe-area-inset-right, 0px)',
      'safe-bottom': 'env(safe-area-inset-bottom, 0px)', 'safe-left': 'env(safe-area-inset-left, 0px)' },
    // Stacking order, six steps 10 apart (Joey, 2026-10-15). Web only. A layer that can open from inside another sits
    // above it: popover over overlay, tooltip over everything.
    'z-index': { base: 0, sticky: 10, overlay: 20, popover: 30, toast: 40, tooltip: 50 },
    // loop stays apart from the transition steps because a repeating pulse (Skeleton) needs a far slower cycle.
    // spring is the run time of ease-spring, longer than the spring's 0.5s perceptual duration: SPRING below.
    duration: { fast: '160ms', medium: '250ms', slow: '400ms', tactile: '320ms', seat: '380ms', loop: '2000ms', spring: `${Math.round(SPRING.run * 1000)}ms` },
    ease: {
      standard: [0.2, 0, 0, 1], // state changes in place: hover, press, color
      enter: [0.05, 0.7, 0.1, 1], // decelerate: things arriving (menus, dialogs)
      exit: [0.3, 0, 0.8, 0.15], // accelerate: things leaving
      tactile: [0.3, 1.35, 0.5, 1], // physical toggle / switch thumb overshoot
      seat: [0.2, 0.9, 0.25, 1], // weighted sliding active capsule / seat
      spring: springEasing(SPRING), // the iOS-like spring of a bottom Sheet: CSS linear(), web only
    },
    scale: { pressed: 0.96 },
    // Opacity by role, three steps and no free scale. Never used to make text lighter: secondary text uses the text
    // tokens, which keep their contrast. pending: content kept on screen while the next content loads (primary text
    // under it still reaches 4.5:1 in both modes). disabled: non-text content in a disabled control (a swatch, an
    // image), two steps under pending so disabled never reads as loading. subtle: decorative imagery that should
    // recede, under disabled so decoration never outweighs a control.
    opacity: { disabled: 0.4, pending: 0.6, subtle: 0.3 },
    // Glass levels have independent blur values, capped at 20px. The refracting levels keep a low blur so the bent
    // backdrop stays sharp.
    blur: { sm: '4px', md: '12px', lg: '24px', 'material-thin': '8px', 'material-thick': '16px', 'material-refract': '3px', 'material-clear': '1px', 'material-chrome': '3px' },
    // Backdrop saturate() factor per material level: keeps the colors behind the glass alive under the tint.
    saturate: { 'material-thin': 1.6, 'material-thick': 1.8, 'material-refract': 1.8, 'material-clear': 2, 'material-chrome': 1.8 },
    font: {
      'family-sans': ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      'family-mono': ['JetBrains Mono', 'ui-monospace', 'monospace'],
      'size-xs': '12px', 'size-sm': '14px', 'size-md': '16px', 'size-lg': '18px', 'size-xl': '20px', 'size-input': '14px',
      'weight-light': 300, 'weight-regular': 400, 'weight-medium': 500, 'weight-semibold': 600,
    },
    'letter-spacing': { display: '-0.035em', heading: '-0.025em', body: '-0.012em', normal: '0em', wide: '0.06em' },
    'line-height': { xs: '16px', sm: '20px', md: '24px', lg: '28px', xl: '28px', input: '20px' },
    type: {
      display: { size: '40px', weight: 300, leading: '44px' },
      'heading-1': { size: '32px', weight: 300, leading: '38px' },
      'heading-2': { size: '24px', weight: 400, leading: '30px' },
      'heading-3': { size: '18px', weight: 500, leading: '24px' },
      body: { size: '14px', weight: 400, leading: '20px' },
    },
  };
}

// Shadows, per mode. Light uses contact and spread layers (Joey, 2026-10-15). On a near-black page a
// 12 to 20% black shadow barely shows, so dark uses a darker, slightly wider shadow (40 / 50 / 60%) and adds
// SHADOW_EDGE to every level.
const drop = (alpha, y, blur, spread = 0) => ({ color: `#000000${alpha}`, offsetX: '0px', offsetY: `${y}px`, blur: `${blur}px`, spread: `${spread}px` });
const hexAlpha = (hex, alphaHex) => `${hex.slice(0, 7)}${alphaHex}`;
export const SHADOW_DROP = {
  light: { low: [drop('0f', 1, 2), drop('1a', 1, 3)], med: [drop('0f', 2, 4), drop('1a', 8, 16)], high: [drop('14', 4, 8), drop('29', 24, 48)] },
  dark: { low: drop('66', 1, 3), med: drop('80', 4, 16), high: drop('99', 16, 40) },
};
// The edge of a raised layer in dark: a 1px light line along the inside of the top edge, as if lit from above.
export const SHADOW_EDGE = {
  light: [],
  dark: [{ inset: true, color: '#ffffff1a', offsetX: '0px', offsetY: '1px', blur: '0px', spread: '0px' }],
};
// Sculpted borderless panel & selected metallic seat shadows (v2). The light seat is near white, so its first layer is
// a hairline: without it the key's top edge disappears on a white card.
export const SHADOW_PANEL = {
  light: [drop('0a', 1, 2), drop('08', 4, 12, -2)],
  dark: [drop('40', 1, 2), { inset: true, color: '#ffffff0c', offsetX: '0px', offsetY: '1px', blur: '0px', spread: '0px' }],
};
export const SHADOW_SEAT = {
  light: [
    drop('14', 0, 0, 1),
    drop('14', 1, 2),
    drop('0f', 2, 4, -1),
  ],
  dark: [drop('80', 8, 20, -8), { inset: true, color: '#ffffff1a', offsetX: '0px', offsetY: '1px', blur: '0px', spread: '0px' }],
};
// A picked row in a panel: flat in light (one transparent layer, since a shadow token needs a layer), the seat in dark.
export const SHADOW_PICKED = { light: [drop('00', 0, 0)], dark: SHADOW_SEAT.dark };
// A recessed rail or track (tactile controls): one inset layer, darker in dark where black on near-black barely shows.
const inset = (alpha, y, blur) => ({ inset: true, color: `#000000${alpha}`, offsetX: '0px', offsetY: `${y}px`, blur: `${blur}px`, spread: '0px' });
export const SHADOW_INSET = { light: [inset('24', 1, 2)], dark: [inset('cc', 1, 3)] };
export function deriveShadows(mode, colors) {
  if (mode !== 'dark' && mode !== 'light') throw new Error(`mode must be "dark" or "light", got "${mode}"`);
  const edge = SHADOW_EDGE[mode];
  const accentHex = colors?.accent?.hex ?? (mode === 'dark' ? '#f4f1ec' : '#111113');
  const hotHex = colors?.['accent-hot']?.hex ?? (mode === 'dark' ? '#fdfaf4' : '#38383a');
  const glowAccent = mode === 'dark'
    ? [
      { color: hexAlpha(accentHex, '47'), offsetX: '0px', offsetY: '0px', blur: '7px', spread: '0px' },
      { color: hexAlpha(accentHex, '21'), offsetX: '0px', offsetY: '0px', blur: '14px', spread: '-2px' },
    ]
    : [
      { color: hexAlpha(accentHex, '2e'), offsetX: '0px', offsetY: '1px', blur: '4px', spread: '0px' },
    ];
  return {
    ...Object.fromEntries(Object.entries(SHADOW_DROP[mode]).map(([level, d]) => [level, edge.length ? [d, ...edge] : d])),
    panel: SHADOW_PANEL[mode],
    seat: SHADOW_SEAT[mode],
    picked: SHADOW_PICKED[mode],
    'glow-accent': glowAccent,
    inset: SHADOW_INSET[mode],
  };
}

const round4 = (n) => Number(n.toFixed(4));

function hexToColor(hex) {
  const clean = hex.slice(1).toLowerCase();
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const color = {
    colorSpace: 'srgb',
    components: [round4(r / 255), round4(g / 255), round4(b / 255)],
    hex: `#${clean.slice(0, 6)}`,
  };
  if (clean.length === 8) {
    const a = parseInt(clean.slice(6, 8), 16);
    if (a < 255) color.alpha = round4(a / 255);
  }
  return color;
}

function colorToHex(color) {
  if (typeof color === 'string') return color;
  const rgb = color.components
    .slice(0, 3)
    .map((c) => Math.round(c * 255).toString(16).padStart(2, '0'))
    .join('');
  const a = color.alpha !== undefined && color.alpha < 1
    ? Math.round(color.alpha * 255).toString(16).padStart(2, '0')
    : '';
  return `#${rgb}${a}`;
}

function parseMeasure(str) {
  const match = /^(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px|rem|ms|s|em)$/i.exec(str);
  if (!match) throw new Error(`Invalid measure: ${str}`);
  return { value: Number(match[1]), unit: match[2].toLowerCase() };
}

function shadowLayerToDtcg(layer) {
  const out = {
    color: hexToColor(layer.color),
    offsetX: parseMeasure(layer.offsetX),
    offsetY: parseMeasure(layer.offsetY),
    blur: parseMeasure(layer.blur),
    spread: parseMeasure(layer.spread),
  };
  if (layer.inset) out.inset = true;
  return out;
}

function shadowLayerToCss(layer) {
  const fmt = (m) => (typeof m === 'string' ? m : `${m.value}${m.unit}`);
  const out = {
    color: colorToHex(layer.color),
    offsetX: fmt(layer.offsetX),
    offsetY: fmt(layer.offsetY),
    blur: fmt(layer.blur),
    spread: fmt(layer.spread),
  };
  if (layer.inset) out.inset = true;
  return out;
}

export function derivedTokens(seed, mode) {
  const typeOf = (path, v) => {
    if (path[0] === 'shadow') return 'shadow';
    if (String(path.at(-1)).startsWith('weight') || path.at(-1) === 'weight') return 'fontWeight';
    if (String(path.at(-1)).startsWith('family')) return 'fontFamily';
    if (path[0] === 'ease') return 'cubicBezier';
    if (path[0] === 'duration') return 'duration';
    if (['scale', 'opacity', 'z-index', 'saturate', 'corner', 'letter-spacing'].includes(path[0])) return 'number';
    if (typeof v === 'string' && v.startsWith('#')) return 'color';
    return 'dimension';
  };
  const wrap = (obj, path = []) => {
    if (Array.isArray(obj) || typeof obj !== 'object' || obj === null || (path[0] === 'shadow' && path.length === 2)) {
      const $type = typeOf(path, obj);
      if ($type === 'shadow') {
        return { $type, $value: Array.isArray(obj) ? obj.map(shadowLayerToDtcg) : shadowLayerToDtcg(obj) };
      }
      if ($type === 'color') {
        return { $type, $value: hexToColor(obj) };
      }
      if ($type === 'duration') {
        return { $type, $value: parseMeasure(obj) };
      }
      if (path[0] === 'spacing' && String(path.at(-1)).startsWith('safe-')) {
        return {
          $type: 'dimension',
          $value: { value: 0, unit: 'px' },
          $extensions: { 'dev.werewolf-ui': { css: obj } },
        };
      }
      if (path[0] === 'letter-spacing') {
        const { value, unit } = parseMeasure(obj);
        return {
          $type: 'number',
          $value: value,
          $extensions: { 'dev.werewolf-ui': { unit, css: obj } },
        };
      }
      if (path[0] === 'ease' && path[1] === 'spring') {
        return {
          $type: 'cubicBezier',
          $value: [0.36, 0.83, 0.32, 0.88],
          $extensions: { 'dev.werewolf-ui': { css: obj } },
        };
      }
      if ($type === 'dimension') {
        return { $type, $value: parseMeasure(obj) };
      }
      return { $type, $value: obj };
    }
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, wrap(v, [...path, k])]));
  };
  const colors = deriveColors(seed, mode);
  return { _derived: { ...wrap(colors), ...wrap(deriveScales(seed)), ...wrap({ shadow: deriveShadows(mode, themeFor(seed).tokens[mode]) }) } };
}

/** Convert DTCG 2025.10 derived token objects back to CSS strings and legacy shadow layers without mutating input. */
export function toCssDerived(derived) {
  const convert = (node) => {
    if (!node || typeof node !== 'object') return node;
    if (Object.hasOwn(node, '$value')) {
      const extCss = node.$extensions?.['dev.werewolf-ui']?.css;
      if (extCss !== undefined) return { $type: node.$type, $value: extCss };
      const v = node.$value;
      switch (node.$type) {
        case 'color':
          return { $type: 'color', $value: colorToHex(v) };
        case 'dimension':
        case 'duration':
          return { $type: node.$type, $value: typeof v === 'string' ? v : `${v.value}${v.unit}` };
        case 'shadow':
          return { $type: 'shadow', $value: Array.isArray(v) ? v.map(shadowLayerToCss) : shadowLayerToCss(v) };
        default:
          return { $type: node.$type, $value: Array.isArray(v) ? [...v] : v };
      }
    }
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, convert(v)]));
  };
  return convert(derived);
}
