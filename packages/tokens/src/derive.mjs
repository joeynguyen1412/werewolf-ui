// Seed -> internal `_derived` tokens for one mode.
// Color math lives in `theme.mjs` (Designer's theme generator: OKLCH, sRGB gamut, WCAG 2 + APCA).
// `deriveColors` keeps the original stub's input and output shape.
import { generateTheme, HUES as HUE_SPEC, STATUS, CONTENT_SOLIDS, GLOSSY_SOLIDS } from './theme.mjs';

// Fixed OKLCH hues of the hue palette (gray uses the seed hue).
export const HUES = Object.fromEntries(Object.entries(HUE_SPEC).filter(([, v]) => v).map(([k, v]) => [k, v.h]));

const NEUTRAL_KEYS = ['page', 'surface', 'raised', 'sunken', 'inverse'];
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
    neutral: Object.fromEntries([
      ...NEUTRAL_KEYS.map((k) => [k, h(`background-${k}`)]),
      ...TEXT_KEYS.map((k) => [k, h(k)]),
      ['disabled', h('background-disabled')],
    ]),
    // material (glass) levels, solved in theme.mjs; refract refers to thick in alias.json.
    material: {
      thin: h('background-material-thin'),
      thick: h('background-material-thick'),
      edge: h('border-material-edge'),
      highlight: h('overlay-highlight-on-material'),
    },
    accent: {
      solid: h('accent'),
      'on-solid': h('on-accent'),
      muted: h('accent-muted'),
      text: h('text-accent'),
      'on-muted': h('text-on-muted'),
    },
    hue: Object.fromEntries(PALETTE.map((name) => [name, {
      solid: h(name),
      background: h(`background-${name}`),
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
      // Per solid that carries content: hover-on-accent, pressed-on-accent, hover-on-danger, ...
      ...Object.fromEntries(Object.keys(CONTENT_SOLIDS).flatMap((s) =>
        ['hover', 'pressed'].map((state) => [`${state}-on-${s}`, h(`overlay-${state}-on-${s}`)]))),
      // Gloss on the solids with a glossy Button: highlight-on-accent, shade-on-accent, highlight-on-danger, ...
      ...Object.fromEntries(GLOSSY_SOLIDS.flatMap((s) =>
        ['highlight', 'shade'].map((layer) => [`${layer}-on-${s}`, h(`overlay-${layer}-on-${s}`)]))),
    },
  };
}

// radius-base: a preset name or a px value. Preset steps signed off by Designer (sharp 2/4/6/8, default 4/8/12/16, pill 6/full/16/24).
export const RADIUS_PRESETS = {
  sharp: { inner: 2, element: 4, container: 6, page: 8 },
  default: { inner: 4, element: 8, container: 12, page: 16 },
  pill: { inner: 6, element: 9999, container: 16, page: 24 }, // pill buttons and inputs; full is always 9999
};
// radius-item: a row inside a container (menu item, select option). The row sits spacing-xs (4px) plus the 1px
// border in from the container's outer edge, so a concentric corner is the container radius minus 5px.
export const ITEM_INSET = 5;
export function radiusScale(value = 'default') {
  const px = (n) => `${n}px`;
  const preset = RADIUS_PRESETS[value];
  let steps = preset;
  if (!steps) {
    const base = parseFloat(value);
    if (!Number.isFinite(base) || base < 0) {
      throw new Error(`seed.radius-base must be one of ${Object.keys(RADIUS_PRESETS).join(', ')} or a px value, got "${value}"`);
    }
    steps = { inner: Math.max(base - 4, 0), element: base, container: base + 4, page: base + 8 };
  }
  const { inner, element, container, page } = steps;
  return { inner: px(inner), item: px(Math.max(container - ITEM_INSET, 0)), element: px(element), container: px(container), page: px(page) };
}

// Touch overrides, emitted by build.mjs as one `@media (pointer: coarse)` block.
// Size follows the input method, not the screen width: one size set for every screen,
// bumped on touch. Density never takes md below 44px or lg below 48px on touch.
// 44px and 48px are common minimum touch targets. Input text is 16px on
// touch because iOS Safari zooms the page when an input's font is smaller.
export const TOUCH = { 'element-md': 44, 'element-lg': 48, 'target-min': 44, 'font-size-input': 16 };

export function deriveTouchOverrides(seed) {
  const fine = deriveScales(seed).size;
  const px = (n) => `${n}px`;
  return {
    'size-element-md': px(Math.max(TOUCH['element-md'], parseFloat(fine['element-md']))),
    'size-element-lg': px(Math.max(TOUCH['element-lg'], parseFloat(fine['element-lg']))),
    'size-target-min': px(TOUCH['target-min']),
    'font-size-input': px(TOUCH['font-size-input']),
  };
}

// Non-color scales that are the same in both modes. DRAFT values on a 4px grid, pending Designer sign-off.
// Shadows differ per mode: deriveShadows below.
export function deriveScales(seed) {
  const density = { compact: -4, default: 0, comfortable: 4 }[seed.density] ?? 0;
  const px = (n) => `${n}px`;
  return {
    'border-width': '1px',
    outline: { 'width-focus-ring': '2px', 'offset-focus-ring': '2px' },
    radius: { none: '0px', ...radiusScale(seed['radius-base']), full: '9999px' },
    size: { 'element-sm': px(28 + density), 'element-md': px(36 + density), 'element-lg': px(44 + density), 'target-min': px(24) },
    // Padding, gaps and margins on the 4px grid. Fixed: density changes element heights, not spacing.
    spacing: { xs: '4px', sm: '8px', md: '12px', lg: '16px', xl: '24px', '2xl': '32px', '3xl': '48px', '4xl': '64px' },
    // loop: one cycle of a repeating animation (the Skeleton pulse), not a transition.
    duration: { fast: '120ms', medium: '200ms', slow: '320ms', loop: '2000ms' },
    ease: {
      standard: [0.2, 0, 0, 1], // state changes in place: hover, press, color
      enter: [0.05, 0.7, 0.1, 1], // decelerate: things arriving (menus, dialogs)
      exit: [0.3, 0, 0.8, 0.15], // accelerate: things leaving
    },
    scale: { pressed: 0.97 },
    // Opacity by role, three steps and no free scale. Never used to make text lighter: secondary text uses the text
    // tokens, which keep their contrast. pending: content kept on screen while the next content loads (primary text
    // under it still reaches 4.5:1 in both modes). disabled: non-text content in a disabled control (a swatch, an
    // image), two steps under pending so disabled never reads as loading. subtle: decorative imagery that should
    // recede, under disabled so decoration never outweighs a control.
    opacity: { disabled: 0.4, pending: 0.6, subtle: 0.3 },
    // material-thick 20px is the cap for every material level (material-thin refers to blur-md in alias.json).
    blur: { sm: '4px', md: '12px', lg: '24px', 'material-thick': '20px' },
    // Backdrop saturate() factor per material level: keeps the colors behind the glass alive under the tint.
    saturate: { 'material-thin': 1.4, 'material-thick': 1.6, 'material-refract': 1.8 },
    font: {
      'family-sans': ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      'family-mono': ['JetBrains Mono', 'ui-monospace', 'monospace'],
      'size-xs': '12px', 'size-sm': '13px', 'size-md': '14px', 'size-lg': '16px', 'size-xl': '18px', 'size-input': '14px',
      'weight-regular': 400, 'weight-medium': 500, 'weight-semibold': 600,
    },
    type: {
      'heading-1': { size: '32px', weight: 500, leading: 1.2 },
      'heading-2': { size: '24px', weight: 500, leading: 1.25 },
      'heading-3': { size: '18px', weight: 500, leading: 1.3 },
      body: { size: '14px', weight: 400, leading: 1.5 },
    },
  };
}

// Shadows, per mode (DRAFT, pending Designer sign-off). Light keeps the original values. On a near-black page a
// 12 to 20% black shadow barely shows, so dark uses a darker, slightly wider shadow (40 / 50 / 60%) and adds
// SHADOW_EDGE to every level.
const drop = (alpha, y, blur) => ({ color: `#000000${alpha}`, offsetX: '0px', offsetY: `${y}px`, blur: `${blur}px`, spread: '0px' });
export const SHADOW_DROP = {
  light: { low: drop('1f', 1, 2), med: drop('29', 4, 12), high: drop('33', 12, 32) },
  dark: { low: drop('66', 1, 3), med: drop('80', 4, 16), high: drop('99', 16, 40) },
};
// The edge of a raised layer in dark: a 1px light line along the inside of the top edge, as if lit from above. It is
// an inset layer, so it sits inside the element's own border and never draws a second outline next to it. It is the
// only inset layer of a shadow token; the Tailwind output relies on that to split it off (tailwind.mjs), so a layer
// with its own edge (gloss, material) can turn it off. Light has no edge: raised and page are both white there, and
// the border draws the outline.
export const SHADOW_EDGE = {
  light: [],
  dark: [{ inset: true, color: '#ffffff1a', offsetX: '0px', offsetY: '1px', blur: '0px', spread: '0px' }],
};
export function deriveShadows(mode) {
  if (mode !== 'dark' && mode !== 'light') throw new Error(`mode must be "dark" or "light", got "${mode}"`);
  const edge = SHADOW_EDGE[mode];
  return Object.fromEntries(Object.entries(SHADOW_DROP[mode]).map(([level, d]) => [level, edge.length ? [d, ...edge] : d]));
}

// Wrap plain values as DTCG tokens under `_derived`.
export function derivedTokens(seed, mode) {
  const typeOf = (path, v) => {
    if (path[0] === 'shadow') return 'shadow';
    if (path.at(-1) === 'leading') return 'number';
    if (String(path.at(-1)).startsWith('weight') || path.at(-1) === 'weight') return 'fontWeight';
    if (String(path.at(-1)).startsWith('family')) return 'fontFamily';
    if (path[0] === 'ease') return 'cubicBezier';
    if (path[0] === 'duration') return 'duration';
    if (path[0] === 'scale' || path[0] === 'opacity' || path[0] === 'saturate') return 'number';
    if (typeof v === 'string' && v.startsWith('#')) return 'color';
    return 'dimension';
  };
  const wrap = (obj, path = []) => {
    if (Array.isArray(obj) || typeof obj !== 'object' || obj === null || path[0] === 'shadow' && path.length === 2) {
      return { $type: typeOf(path, obj), $value: obj };
    }
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, wrap(v, [...path, k])]));
  };
  return { _derived: { ...wrap(deriveColors(seed, mode)), ...wrap(deriveScales(seed)), ...wrap({ shadow: deriveShadows(mode) }) } };
}
