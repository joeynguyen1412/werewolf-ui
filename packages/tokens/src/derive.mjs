// Seed -> internal `_derived` tokens for one mode.
// STUB color math so the pipeline runs end to end. The Designer's theme
// generator replaces `deriveColors` (same input, same output shape).
import { converter, formatHex, formatHex8, toGamut, wcagContrast } from 'culori';

const toOklch = converter('oklch');
const clamp = toGamut('rgb', 'oklch');
const hex = (l, c, h, alpha = 1) => (alpha === 1 ? formatHex : formatHex8)(clamp({ mode: 'oklch', l, c, h, alpha }));

export const HUES = { red: 25, orange: 55, yellow: 90, green: 150, teal: 190, blue: 255, purple: 300 };

// Move lightness from `start` in `dir` until `fg` vs `bg` reaches `min`.
function solveL({ c, h, bg, min, start, dir }) {
  for (let l = start; l >= 0 && l <= 1; l += dir * 0.005) {
    const fg = hex(l, c, h);
    if (wcagContrast(fg, bg) >= min) return fg;
  }
  return dir < 0 ? '#000000' : '#ffffff';
}

const NEUTRAL = {
  light: { page: 0.985, surface: 1, raised: 1, sunken: 0.965, inverse: 0.21,
    'text-primary': 0.21, 'text-secondary': 0.45, 'text-tertiary': 0.55, 'text-disabled': 0.72,
    'text-inverse': 0.985, border: 0.92, 'border-strong': 0.85 },
  dark: { page: 0.145, surface: 0.18, raised: 0.22, sunken: 0.12, inverse: 0.95,
    'text-primary': 0.97, 'text-secondary': 0.72, 'text-tertiary': 0.6, 'text-disabled': 0.45,
    'text-inverse': 0.145, border: 0.27, 'border-strong': 0.35 },
};

export function deriveColors(seed, mode) {
  const dark = mode === 'dark';
  const a = toOklch(seed.accent);
  if (!a) throw new Error(`seed.accent is not a valid color: ${seed.accent}`);
  const ah = a.h ?? 0;
  const tint = Math.min(Math.max(Number(seed['gray-tint']) || 0, 0), 0.01);

  const neutral = Object.fromEntries(
    Object.entries(NEUTRAL[mode]).map(([k, l]) => [k, hex(l, tint, ah)]),
  );
  const surface = neutral.surface;

  // Accent solid: keep the chosen color; nudge lightness only if neither
  // white nor near-black text reaches 4.5:1 on it.
  const WHITE = '#ffffff', INK = hex(0.15, 0.01, ah);
  let solidL = a.l;
  let solid = hex(solidL, a.c, ah);
  const best = (bg) => (wcagContrast(WHITE, bg) >= wcagContrast(INK, bg) ? WHITE : INK);
  let guard = 0;
  while (wcagContrast(best(solid), solid) < 4.5 && guard++ < 200) {
    solidL += solidL > 0.6 ? 0.005 : -0.005;
    solid = hex(solidL, a.c, ah);
  }
  const accent = {
    solid,
    'on-solid': best(solid),
    muted: hex(dark ? 0.28 : 0.95, a.c * (dark ? 0.35 : 0.25), ah),
    text: solveL({ c: a.c, h: ah, bg: surface, min: 4.5, start: dark ? 0.6 : 0.6, dir: dark ? 1 : -1 }),
  };
  accent['on-muted'] = solveL({ c: a.c * 0.6, h: ah, bg: accent.muted, min: 4.5, start: dark ? 0.75 : 0.45, dir: dark ? 1 : -1 });

  const hue = {};
  const grayHue = { solid: null, h: ah, c: tint };
  for (const [name, h] of [['gray', grayHue.h], ...Object.entries(HUES)]) {
    const isGray = name === 'gray';
    const c = isGray ? tint : 0.17;
    const background = hex(dark ? 0.26 : 0.96, isGray ? tint : dark ? 0.05 : 0.03, h);
    hue[name] = {
      solid: hex(name === 'yellow' ? (dark ? 0.82 : 0.8) : dark ? 0.7 : 0.62, isGray ? tint : c, h),
      background,
      border: hex(dark ? 0.38 : 0.88, isGray ? tint : dark ? 0.08 : 0.07, h),
      text: solveL({ c: isGray ? tint : 0.14, h, bg: background, min: 4.5, start: dark ? 0.7 : 0.5, dir: dark ? 1 : -1 }),
    };
  }

  const overlay = dark
    ? { hover: '#ffffff0f', pressed: '#ffffff1a', scrim: '#00000099' }
    : { hover: '#0000000a', pressed: '#00000014', scrim: '#00000066' };

  return { neutral, accent, hue, overlay };
}

// radius-base: a preset name or a px value. DRAFT steps, pending Designer sign-off.
export const RADIUS_PRESETS = {
  sharp: { inner: 2, element: 4, container: 6, page: 8 },
  default: { inner: 4, element: 8, container: 12, page: 16 },
  pill: { inner: 6, element: 9999, container: 16, page: 24 }, // pill buttons and inputs; full is always 9999
};
export function radiusScale(value = 'default') {
  const px = (n) => `${n}px`;
  const preset = RADIUS_PRESETS[value];
  if (preset) return Object.fromEntries(Object.entries(preset).map(([k, n]) => [k, px(n)]));
  const base = parseFloat(value);
  if (!Number.isFinite(base) || base < 0) {
    throw new Error(`seed.radius-base must be one of ${Object.keys(RADIUS_PRESETS).join(', ')} or a px value, got "${value}"`);
  }
  return { inner: px(Math.max(base - 4, 0)), element: px(base), container: px(base + 4), page: px(base + 8) };
}

// Non-color scales. DRAFT values on a 4px grid, pending Designer sign-off.
export function deriveScales(seed) {
  const density = { compact: -4, default: 0, comfortable: 4 }[seed.density] ?? 0;
  const px = (n) => `${n}px`;
  return {
    'border-width': '1px',
    radius: { none: '0px', ...radiusScale(seed['radius-base']), full: '9999px' },
    size: { 'element-sm': px(28 + density), 'element-md': px(36 + density), 'element-lg': px(44 + density) },
    'duration-fast': '120ms',
    'ease-standard': [0.2, 0, 0, 1],
    shadow: {
      low: { color: '#0000001f', offsetX: '0px', offsetY: '1px', blur: '2px', spread: '0px' },
      med: { color: '#00000029', offsetX: '0px', offsetY: '4px', blur: '12px', spread: '0px' },
      high: { color: '#00000033', offsetX: '0px', offsetY: '12px', blur: '32px', spread: '0px' },
    },
    font: {
      'family-sans': ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      'family-mono': ['Geist Mono', 'ui-monospace', 'monospace'],
      'size-xs': '12px', 'size-sm': '13px', 'size-md': '14px', 'size-lg': '16px', 'size-xl': '18px',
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

// Wrap plain values as DTCG tokens under `_derived`.
export function derivedTokens(seed, mode) {
  const typeOf = (path, v) => {
    if (path[0] === 'shadow') return 'shadow';
    if (path.at(-1) === 'leading') return 'number';
    if (String(path.at(-1)).startsWith('weight') || path.at(-1) === 'weight') return 'fontWeight';
    if (String(path.at(-1)).startsWith('family')) return 'fontFamily';
    if (path[0] === 'ease-standard') return 'cubicBezier';
    if (path[0] === 'duration-fast') return 'duration';
    if (typeof v === 'string' && v.startsWith('#')) return 'color';
    return 'dimension';
  };
  const wrap = (obj, path = []) => {
    if (Array.isArray(obj) || typeof obj !== 'object' || obj === null || path[0] === 'shadow' && path.length === 2) {
      return { $type: typeOf(path, obj), $value: obj };
    }
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, wrap(v, [...path, k])]));
  };
  return { _derived: { ...wrap(deriveColors(seed, mode)), ...wrap(deriveScales(seed)) } };
}
