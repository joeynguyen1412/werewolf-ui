// Werewolf theme generator core (ported from the Designer prototype, werewolf-theme 0.2.0).
// Seed -> per-mode role colors in OKLCH, sRGB-gamut, checked for WCAG 2 + APCA, plus the
// chart-palette CVD / CIEDE2000 analysis. `derive.mjs` maps the result onto `_derived`.
import {
  parse, oklch as toOklch, rgb as toRgb, clampChroma, displayable, formatHex, formatHex8,
  wcagContrast, differenceCiede2000, filterDeficiencyProt, filterDeficiencyDeuter, filterDeficiencyTrit,
} from 'culori';
import Color from 'colorjs.io'; // MIT. APCA 0.0.98G; same values as apca-w3 (whose license is web/WCAG-only).

export const GENERATOR_VERSION = '0.2.0';

const r4 = (n) => Math.round(n * 1e4) / 1e4;
const f4 = (n) => Math.floor(n * 1e4) / 1e4;
const r2 = (n) => Math.round(n * 100) / 100;

/** Every color goes through here so it stays displayable: chroma is clamped to sRGB at fixed L/H, then rounded. */
export function make(L, C, H, alpha = 1) {
  L = Math.min(1, Math.max(0, L));
  C = Math.max(0, C);
  H = ((H % 360) + 360) % 360;
  let c = clampChroma({ mode: 'oklch', l: L, c: C, h: H }, 'oklch');
  let l = r4(c.l), ch = f4(c.c ?? 0), h = r2(c.h ?? H);
  if (ch === 0) h = 0;
  while (ch > 0 && !displayable({ mode: 'oklch', l, c: ch, h })) ch = f4(ch - 0.0001);
  const col = { mode: 'oklch', l, c: ch, h, alpha };
  const a = alpha < 1 ? ` / ${alpha}` : '';
  return {
    l, c: ch, h, alpha,
    css: `oklch(${l} ${ch} ${h}${a})`,
    hex: alpha < 1 ? formatHex8(col) : formatHex(col),
    _c: col,
  };
}
/** Exact seed: keep the user's hex as the fallback if the rounded oklch round-trips to it. */
function fromHex(hex) {
  const o = toOklch(parse(hex));
  const chroma = o.c ?? 0;
  const achromatic = chroma < 1e-4 || o.h === undefined;
  const m = make(o.l, achromatic ? 0 : chroma, achromatic ? 0 : o.h);
  return { ...m, achromatic, roundTrip: m.hex === hex.toLowerCase() };
}

const toColorjs = (c) => { const x = toRgb(c); return new Color('srgb', [x.r, x.g, x.b]); };
const variants = (c) => [c._c, parse(c.hex)]; // what modern browsers render + the hex fallback
/** Worst-case WCAG 2 ratio over the oklch value and its hex fallback. */
export function wcag(a, b) {
  let m = Infinity;
  for (const x of variants(a)) for (const y of variants(b)) m = Math.min(m, wcagContrast(x, y));
  return m;
}
/** Worst-case |APCA Lc| (text on bg). */
export function apca(text, bg) {
  let m = Infinity;
  for (const x of variants(text)) for (const y of variants(bg))
    m = Math.min(m, Math.abs(toColorjs(y).contrast(toColorjs(x), 'APCA')));
  return m;
}

const WHITE = make(1, 0, 0);
const NEAR_BLACK = make(0.1448, 0, 0); // #0a0a0a
const onName = (c) => (c === WHITE ? 'white' : 'near-black');
/**
 * on-color rule (round 2): try white AND near-black (#0a0a0a); keep the ones reaching WCAG 4.5:1 on bg;
 * the higher WCAG ratio wins when both pass. Null means neither passes, so the caller has to adjust L.
 */
function onColor(bg) {
  const ok = [WHITE, NEAR_BLACK].map((c) => ({ c, r: wcag(c, bg) })).filter((x) => x.r >= 4.5);
  if (!ok.length) return null;
  return ok.sort((a, b) => b.r - a.r)[0].c;
}
const bestOn = (bg) => [WHITE, NEAR_BLACK].map((c) => ({ c, r: wcag(c, bg) })).sort((a, b) => b.r - a.r)[0];

/**
 * Walk L from preferL in direction dir until every bg passes the WCAG / APCA targets.
 * `wcagOnly` backgrounds (interactive states) only need the WCAG target.
 */
function solveText({ H, C, bgs, wcagOnly = [], wcagMin, apcaMin = 0, preferL, dir }) {
  for (let L = preferL; L >= 0 && L <= 1; L += dir * 0.0025) {
    const c = make(L, C, H);
    if (bgs.every((bg) => wcag(c, bg) >= wcagMin && apca(c, bg) >= apcaMin) && wcagOnly.every((bg) => wcag(c, bg) >= wcagMin)) return c;
  }
  throw new Error(`solveText: no L passes (H=${H}, C=${C}, wcag ${wcagMin}, apca ${apcaMin})`);
}

/** Solid fill rule: >=3:1 vs page AND on-color >=4.5:1; otherwise adjust L only (nearest L wins). */
function solveSolid(base, page) {
  const passes = (c) => { const on = onColor(c); return on && wcag(c, page) >= 3 ? on : null; };
  const on0 = passes(base);
  if (on0) return { color: base, on: on0, adjusted: false };
  for (let d = 0.0025; d <= 1; d += 0.0025) {
    for (const s of [-1, 1]) {
      const L = base.l + s * d;
      if (L < 0 || L > 1) continue;
      const c = make(L, base.cSeed ?? base.c, base.h);
      const on = passes(c);
      if (on) return { color: c, on, adjusted: true };
    }
  }
  throw new Error(`solveSolid: no L passes for ${base.css}`);
}

/**
 * Status solid that carries white text and icons (DECISIONS 2026-10-09): the hue solid, darkened in solveSolid's
 * 0.0025 L steps (hue and chroma kept) to the lightest step where white reaches WCAG 4.5:1, still 3:1 vs page.
 */
function solveWhiteSolid(hueSolid, cSeed, page) {
  for (let d = 0; d <= 1; d += 0.0025) {
    const L = hueSolid.l - d;
    if (L < 0) break;
    const c = make(L, cSeed, hueSolid.h);
    if (wcag(WHITE, c) >= 4.5 && wcag(c, page) >= 3) return c;
  }
  throw new Error(`solveWhiteSolid: no L gives white 4.5:1 on ${hueSolid.css}`);
}

/** `layer` (with alpha) painted over the opaque `under`, composited like a browser does: in sRGB, from the hex values. */
export function composite(layer, under) {
  const top = parse(layer.hex), bottom = parse(under.hex);
  const a = top.alpha ?? 1;
  const o = toOklch({ mode: 'rgb', r: top.r * a + bottom.r * (1 - a), g: top.g * a + bottom.g * (1 - a), b: top.b * a + bottom.b * (1 - a) });
  return make(o.l, o.c ?? 0, o.h ?? 0);
}

// Glass (the material levels) sits over content nobody controls, so its alpha is solved against the two extremes behind it.
// Compositing is a per-channel weighted average and luminance rises with every channel, so any backdrop lands
// between these two; blur and saturation are not counted as help (they leave black and white as they are).
const BACKDROPS = { black: make(0, 0, 0), white: make(1, 0, 0) };
// The text that must stay readable on every material level, and its WCAG minimum (spec 2026-10-09, section 2).
export const MATERIAL_TEXTS = [['text-primary', 4.5], ['text-secondary', 4.5]];
// material-clear (the see-through level, closest to liquid glass) carries primary text only, like a large label or an
// icon, and is solved over the backdrops Werewolf itself paints: the page backgrounds and every hue, solid and soft.
// It is never placed over photos, video or user content, where thin or thick keep the any-backdrop guarantee.
// Blur averages neighbouring colors and an average can be darker than both (luminance is not linear in sRGB), so
// every 50/50 mix of two backdrops is a backdrop too.
export const MATERIAL_CLEAR_TEXTS = [['text-primary', 4.5]];
export function materialClearBackdrops(t) {
  const base = [
    ...['page', 'surface', 'raised', 'sunken'].map((k) => t[`background-${k}`]),
    ...Object.keys(HUES).flatMap((hue) => [t[hue], t[`background-${hue}`]]),
  ];
  const mixes = base.flatMap((a, i) => base.slice(i + 1).map((b) => composite(make(a.l, a.c, a.h, 0.5), b)));
  return [...base, ...mixes];
}
export function materialChromeBackdrops(t) {
  return ['page', 'surface', 'raised', 'sunken'].map((k) => t[`background-${k}`]);
}
// The material opacities sit on a 0.05 grid: the lowest passing step is the exact minimum rounded up.
export const MATERIAL_ALPHA_STEP = 0.05;
/**
 * Lowest alpha of `base` on the 0.05 grid at which every [text, min] pair keeps its WCAG ratio over a black and a
 * white backdrop: the exact minimum rounded up to 0.05. Composited from the hex values, as a browser paints it.
 */
function solveMaterial(base, texts, backdrops = Object.values(BACKDROPS), minAlpha = MATERIAL_ALPHA_STEP) {
  const start = Math.max(1, Math.round(minAlpha / MATERIAL_ALPHA_STEP));
  for (let i = start; i <= 1 / MATERIAL_ALPHA_STEP; i++) {
    const a = r2(i * MATERIAL_ALPHA_STEP);
    // Checked at the 8-bit alpha just under the step (0.85 -> 216/255), so a step only passes on its own merit,
    // never because the hex rounding happens to lift it (0.85 is written as d9, 0.851).
    const probe = make(base.l, base.c, base.h, Math.floor(a * 255) / 255);
    const ok = backdrops.every((bd) => texts.every(([fg, min]) => wcag(fg, composite(probe, bd)) >= min));
    if (ok) return make(base.l, base.c, base.h, a);
  }
  return make(base.l, base.c, base.h);
}

/**
 * Minimum OKLCH lightness change hover and pressed must make on a solid that carries content.
 * The generic overlays (white in dark, black in light) are tuned for neutral fills and all but vanish on a
 * near-white or near-black solid, such as the inverted achromatic accent.
 */
export const SOLID_STATE_DELTA_L = { hover: 0.05, pressed: 0.1 };
/**
 * Hover and pressed layers for one solid: white or black, whichever reaches both lightness changes at the
 * lower pressed alpha while the solid's own on-color keeps 4.5:1 on the result.
 */
function solidOverlays(fill, on) {
  const alphaFor = (layerL, target) => {
    for (let a = 0.01; a <= 0.5; a = r2(a + 0.01)) {
      const layer = make(layerL, 0, 0, a);
      const c = composite(layer, fill);
      if (Math.abs(c.l - fill.l) >= target && wcag(on, c) >= 4.5) return layer;
    }
    return null;
  };
  const options = [1, 0]
    .map((layerL) => ({ hover: alphaFor(layerL, SOLID_STATE_DELTA_L.hover), pressed: alphaFor(layerL, SOLID_STATE_DELTA_L.pressed) }))
    .filter((o) => o.hover && o.pressed)
    .sort((x, y) => x.pressed.alpha - y.pressed.alpha);
  if (!options.length) throw new Error(`solidOverlays: no white or black layer changes ${fill.hex} enough while keeping 4.5:1 text`);
  return options[0];
}
/** Solids that carry text and icons, with the token of their on-color. */
export const CONTENT_SOLIDS = { accent: 'on-accent', danger: 'text-on-danger', success: 'text-on-success', warning: 'text-on-warning', info: 'text-on-info' };

/** Solids with a glossy Button variant: lit from above, a white highlight at the top and a black shade at the bottom. */
export const GLOSSY_SOLIDS = ['accent', 'danger'];
/**
 * Gloss layer alpha: `usual` is enough to read as raised without the solid looking like another color. Only a sheen
 * that would stay below GLOSS_MIN_DELTA_L may go further, up to `boosted`.
 */
export const GLOSS_MAX_ALPHA = { usual: 0.2, boosted: 0.3 };
/** Minimum OKLCH lightness change between the top and the bottom of a glossy solid, so the sheen reads. */
export const GLOSS_MIN_DELTA_L = 0.05;
/**
 * Highlight and shade for one solid. Each takes the highest alpha up to a cap at which the on-color keeps 4.5:1 at
 * its end of the gradient, at rest and under the solid's own hover and pressed layers. A layer that can't keep it at
 * any alpha stays at 0: a mid-tone solid with dark text gets no shade, only the highlight. The cap starts at
 * GLOSS_MAX_ALPHA.usual and rises in 0.01 steps, up to `boosted`, until the top is GLOSS_MIN_DELTA_L lighter than the
 * bottom, so the layer that contrast doesn't hold back makes up for the one it does (an orange accent's highlight).
 */
function glossLayers(fill, on, states) {
  const strongest = (layerL, max) => {
    let best = make(layerL, 0, 0, 0);
    for (let a = 0.01; a <= max; a = r2(a + 0.01)) {
      const layer = make(layerL, 0, 0, a);
      const end = composite(layer, fill);
      if (![end, ...states.map((s) => composite(s, end))].every((bg) => wcag(on, bg) >= 4.5)) break;
      best = layer;
    }
    return best;
  };
  for (let max = GLOSS_MAX_ALPHA.usual; ; max = r2(max + 0.01)) {
    const layers = { highlight: strongest(1, max), shade: strongest(0, max) };
    const spread = composite(layers.highlight, fill).l - composite(layers.shade, fill).l;
    if (spread >= GLOSS_MIN_DELTA_L || max >= GLOSS_MAX_ALPHA.boosted) return layers;
  }
}

/**
 * Bevel of a raised knob, thumb or key (bevel-raised): a white highlight at the top and a black shade at the bottom,
 * fixed per mode and checked against the page text. Light has nothing to lift off a white raised fill, so its
 * highlight is the fill itself; the shade carries the edge.
 */
export const BEVEL_RAISED = { light: { highlight: 1, shade: 0.07 }, dark: { highlight: 0.04, shade: 0.11 } };

/**
 * Achromatic seeds: OKLCH chroma below this counts as grey. gray-tint chroma tops out at 0.02, so tinted
 * greys count too. An achromatic seed that fails 3:1 on a mode's page is inverted (see generateTheme).
 */
export const ACHROMATIC_MAX_C = 0.02;

const muted = (base, mode) => make(mode === 'light' ? 0.95 : 0.25, Math.min((base.cSeed ?? base.c) * 0.25, 0.05), base.h);

// Hue palette (fixed OKLCH hues). Status roles reference red / green / yellow.
export const HUES = {
  red:    { l: 0.60, c: 0.22, h: 25 },
  orange: { l: 0.68, c: 0.19, h: 50 },
  yellow: { l: 0.80, c: 0.16, h: 85 },
  green:  { l: 0.64, c: 0.17, h: 150 },
  teal:   { l: 0.65, c: 0.12, h: 190 },
  blue:   { l: 0.60, c: 0.19, h: 255 },
  purple: { l: 0.58, c: 0.22, h: 300 },
  pink:   { l: 0.66, c: 0.20, h: 350 }, // Designer 2026-10-05: in sRGB, between red and purple; UI hue for Token
  gray:   null, // neutral (seed hue, gray-tint chroma); reserved for "other / no data"
};
// Light mode only: solids lowered (OKLCH L, hue and chroma kept, chroma still clamped to sRGB) to the smallest 0.0025
// step that reaches WCAG 3:1 against background-page and background-surface. Orange sits lower: on the warm light page
// yellow darkens toward orange, and under deutan vision the two merged (dE00 1.94) until orange moved to 0.58.
// Dark mode keeps HUES.
export const HUES_LIGHT_L = { orange: 0.58, green: 0.6225, teal: 0.6275 };
// Gray is not a series ("other / no data"). Red is reserved for the last position (Joey, 2026-10-16).
// Pink participates in the greedy pool so the first four non-red series retain the required CVD floor.
export const CHART_EXCLUDE = ['gray', 'red'];
export const CHART_TAIL = ['red'];
// The first series stays excluded explicitly, and red is also reserved for the tail.
export const CHART_NOT_FIRST = ['red'];
// Series 1 also has to read as a graphic on the surfaces: WCAG 3:1 against background-page and background-surface
// in both modes (Designer, 2026-10-15). A hue whose solid misses that in either mode is skipped as the start, the
// same way an excluded hue is; a low-contrast hue can still appear after series 1.
export const CHART_FIRST_MIN_CONTRAST = 3;
export const CHART_FIRST_BACKGROUNDS = ['page', 'surface'];
const CHART_FLOOR_SERIES = 4;
export const STATUS = { danger: 'red', success: 'green', warning: 'yellow', info: 'blue' };
/**
 * Status solids that take white text and icons (Joey, 2026-10-09). Each is its hue solid, darkened just enough for
 * white text by solveWhiteSolid. The soft fill, text and border stay aliases of the hue. The other status solids are
 * plain aliases of their hue solid.
 */
export const WHITE_ON_STATUS = ['danger', 'info'];
export const HUE_COLOR_NAMES = Object.keys(HUES).flatMap((h) => [h, `background-${h}`, `border-${h}`, `text-${h}`]);

/**
 * Accepts the repo seed shape ({ accent, 'gray-tint', 'radius-base' }) or the prototype
 * shape ({ accent, grayTint, radius }). Only accent and gray-tint affect color.
 */
export function normalizeSeed(s) {
  let hex = String(s.accent ?? '').trim().toLowerCase();
  if (!hex.startsWith('#')) hex = '#' + hex;
  if (/^#[0-9a-f]{3}$/.test(hex)) hex = '#' + [...hex.slice(1)].map((x) => x + x).join('');
  if (!/^#[0-9a-f]{6}$/.test(hex)) throw new Error(`seed.accent must be a hex color, got "${s.accent}"`);
  const grayTint = Number(s['gray-tint'] ?? s.grayTint ?? 0);
  if (!(grayTint >= 0 && grayTint <= 1)) throw new Error(`seed.gray-tint must be within 0..1, got "${s['gray-tint'] ?? s.grayTint}"`);
  return { accent: hex, grayTint };
}

export function generateTheme(seedIn) {
  const seed = normalizeSeed(seedIn);
  const S = fromHex(seed.accent);
  const H = S.h, C = S.c;
  const grayC = S.achromatic ? 0 : seed.grayTint * 0.02;
  const warnings = [], notes = [], checks = [];
  if (S.achromatic) notes.push('Seed is achromatic (no hue); accent tokens and greys stay neutral (gray-tint has no hue to pick up).');
  if (!S.roundTrip) notes.push(`Seed oklch rounding gives ${S.hex} as hex fallback (seed ${seed.accent}).`);
  const tokens = { light: {}, dark: {} };
  const accentInfo = {};
  const refs = { light: {}, dark: {} };   // alias references (DTCG "{color.x}")
  const check = (mode, token, fg, on, bg, metric, min) => {
    const value = metric === 'wcag' ? wcag(fg, bg) : apca(fg, bg);
    checks.push({ mode, token, on, metric, value: Math.round(value * 100) / 100, min, pass: value >= min });
  };

  for (const mode of ['light', 'dark']) {
    const t = tokens[mode];
    const light = mode === 'light';
    const dir = light ? -1 : 1; // direction that increases contrast against the surfaces
    // Dual-temperature neutrals (v2 Tactile Obsidian / Matte Ceramic Stone):
    // When gray-tint is 0, dark uses cool obsidian shells (H 286) + warm alabaster ink (H 78),
    // and light uses warm ceramic stone shells (H 82) + cool obsidian ink (H 286).
    // When gray-tint > 0 on a chromatic seed, the seed hue tints both shells and ink cleanly.
    const shellH = grayC > 0 ? H : (light ? 0 : 286);
    const inkH = grayC > 0 ? H : (light ? 0 : 78);
    const subInkH = grayC > 0 ? H : (light ? 0 : 72);
    const nShell = (L, defaultC) => make(L, grayC > 0 ? grayC : defaultC, shellH);
    const nInk = (L, defaultC) => make(L, grayC > 0 ? grayC : defaultC, inkH);
    const n = (L) => nShell(L, light ? 0 : 0.003);

    // backgrounds
    t['background-page']        = light ? nShell(0.978, 0)    : nShell(0.140, 0.003); // #f7f7f7 / #09090a
    t['background-surface']     = light ? make(1, 0, 0)       : nShell(0.192, 0.003); // #ffffff / #141416
    t['background-raised']      = light ? make(1, 0, 0)       : nShell(0.242, 0.004); // #ffffff / #1f1f22
    t['background-sunken']      = light ? nShell(0.955, 0)    : nShell(0.118, 0.003); // #f0f0f0 / #050506
    t['background-inverse']     = light ? nInk(0.180, 0)      : nInk(0.959, 0.007);
    // A key or moving segment lifts off its background, so in light it is lighter than the page and the rail. The top
    // stop stays a hair under white: native tells a seat from a white surface by its color.
    t['background-seat-top']    = light ? nShell(0.997, 0)    : nShell(0.294, 0.004); // #fefefe / #2c2c2e
    t['background-seat-bottom'] = light ? nShell(0.985, 0)    : nShell(0.253, 0.004); // #fafafa / #222224
    // A picked row sits in a white panel, where a white seat would vanish: flat gray in light, the seat in dark.
    t['background-picked-top']    = light ? nShell(0.955, 0)  : t['background-seat-top'];
    t['background-picked-bottom'] = light ? nShell(0.955, 0)  : t['background-seat-bottom'];
    t['background-well']        = light ? make(0, 0, 0, 0.04) : make(1, 0, 0, 0.06);  // circular icon wells
    // A rail, like background-well: translucent so it reads one step down from whatever it sits on, raised included.
    t['background-track']       = light ? make(0, 0, 0, 0.06) : make(1, 0, 0, 0.08);
    const surface = t['background-surface'], page = t['background-page'];
    const chromeOverRaised = composite(light ? make(1, 0, 0, 0.55) : make(1, 0, 0, 0.06), t['background-raised']);
    const textSurfaces = light ? [surface, page, t['background-sunken'], t['background-picked-bottom'], chromeOverRaised] : [surface, t['background-raised'], t['background-seat-top'], chromeOverRaised];

    // text / icon
    t['text-primary']   = solveText({ H: inkH, C: grayC > 0 ? grayC : (light ? 0 : 0.007), bgs: textSurfaces, wcagMin: 7, preferL: light ? 0.180 : 0.959, dir });
    t['text-secondary'] = solveText({ H: subInkH, C: grayC > 0 ? grayC : (light ? 0 : 0.006), bgs: textSurfaces, wcagMin: 4.5, preferL: light ? 0.460 : 0.665, dir });
    t['text-tertiary']  = solveText({ H: subInkH, C: grayC > 0 ? grayC : (light ? 0 : 0.005), bgs: [surface, t['background-raised']], wcagMin: 3, preferL: light ? 0.580 : 0.545, dir });
    t['text-disabled']  = nShell(light ? 0.74 : 0.40, light ? 0 : 0.004);
    t['text-inverse']   = solveText({ H: shellH, C: grayC > 0 ? grayC : (light ? 0 : 0.004), bgs: [t['background-inverse']], wcagMin: 7, preferL: light ? 0.985 : 0.180, dir: -dir });
    t['icon-primary']   = t['text-primary'];   refs[mode]['icon-primary'] = 'text-primary';
    t['icon-secondary'] = t['text-secondary']; refs[mode]['icon-secondary'] = 'text-secondary';

    // border and border-strong are decorative hairlines (dividers, panel edges) with no minimum. Opaque, so stacked
    // List dividers never band.
    t['border']         = light ? nShell(0.900, 0) : nShell(0.252, 0.004);
    t['border-strong']  = light ? nShell(0.840, 0) : nShell(0.302, 0.004);
    // Edges that identify a control (WCAG 1.4.11) need 3:1 on every background they can sit on: checkbox and radio
    // rings, the Slider thumb. Lightness only, walking from the subtle hairline until 3:1.
    const controlBgs = ['page', 'surface', 'raised', 'sunken'].map((k) => t[`background-${k}`]);
    t['border-control'] = solveText({ H: shellH, C: grayC > 0 ? grayC : (light ? 0 : 0.006), bgs: controlBgs, wcagMin: 3, preferL: light ? 0.840 : 0.348, dir });

    // disabled controls: a neutral fill between surface and border, with the disabled text and icon on it.
    t['background-disabled'] = nShell(light ? 0.945 : 0.220, light ? 0 : 0.004);
    t['icon-disabled'] = t['text-disabled']; refs[mode]['icon-disabled'] = 'text-disabled';

    // material (glass): thin/thick guarantee 4.5:1 over any backdrop; chrome uses a luminous white glass veil
    // solved over neutral UI surfaces (page/surface/raised/sunken) so glass buttons & bars read clearly on cards too.
    const materialTexts = MATERIAL_TEXTS.map(([k, min]) => [t[k], min]);
    t['background-material-thin'] = solveMaterial(t['background-surface'], materialTexts);
    t['background-material-thick'] = solveMaterial(t['background-raised'], materialTexts);
    // material-chrome (liquid glass for floating controls and tab bars) is a fixed veil, not solved over any backdrop:
    // its text contrast holds only over the system's own surfaces (checked below). Over photos or user content use thin.
    t['background-material-chrome'] = light ? make(0.991069, 0, 0, 0.5) : make(0.538237, 0, 0, 0.35);
    t['border-material-edge'] = light ? make(0, 0, 0, 0.06) : make(0, 0, 0, 0.2);
    t['overlay-highlight-on-material'] = light ? make(1, 0, 0, 0.5) : make(1, 0, 0, 0.27);

    // accent
    const seedBase = { ...S, cSeed: C };
    const seedOn = bestOn(S), seedPage = wcag(S, page);
    // Achromatic inversion: a grey seed that fails 3:1 on this page would only lift to a
    // muddy mid-grey, so the accent becomes text-primary (same L/C/H, follows gray-tint) with the best on-color.
    const inverted = C < ACHROMATIC_MAX_C && seedPage < 3;
    const acc = inverted ? { color: t['text-primary'], on: bestOn(t['text-primary']).c, adjusted: true } : solveSolid(seedBase, page);
    const strategy = inverted ? 'inverted' : acc.adjusted ? 'lightness-adjusted' : 'exact';
    if (inverted) {
      refs[mode]['accent'] = 'text-primary';
      warnings.push(`${mode}: color-accent inverted (${seed.accent} -> ${acc.color.hex} = text-primary); achromatic seed (C ${C} < ${ACHROMATIC_MAX_C}) ` +
        `failed 3:1 vs background-page (${seedPage.toFixed(2)}); on-accent = ${onName(acc.on)} ${wcag(acc.on, acc.color).toFixed(2)}:1`);
    } else if (acc.adjusted) {
      const why = [];
      if (seedPage < 3) why.push(`3:1 vs background-page (${seedPage.toFixed(2)})`);
      if (seedOn.r < 4.5) why.push(`4.5:1 for any on-accent (best: ${onName(seedOn.c)} ${seedOn.r.toFixed(2)})`);
      warnings.push(`${mode}: color-accent adjusted L ${S.l} -> ${acc.color.l} (${seed.accent} -> ${acc.color.hex}); seed failed ${why.join(' and ')}; ` +
        `on-accent = ${onName(acc.on)} ${wcag(acc.on, acc.color).toFixed(2)}:1`);
    }
    accentInfo[mode] = { exact: !acc.adjusted, strategy, accent: acc.color.hex, onAccent: onName(acc.on), onAccentHex: acc.on.hex,
      ratio: Math.round(wcag(acc.on, acc.color) * 100) / 100, accentVsPage: Math.round(wcag(acc.color, page) * 100) / 100 };
    t['accent'] = acc.color;
    t['on-accent'] = acc.on;
    // The knob rides on the accent (Switch on, Slider range), so it takes 3:1 there: porcelain when that passes,
    // pure white next, obsidian otherwise (a near-white accent, such as the inverted default seed in dark).
    const knobs = [light ? make(1, 0, 0) : nInk(0.974, 0.008), make(1, 0, 0), nShell(0.145, 0.003)];
    t['background-knob'] = knobs.find((k) => wcag(k, acc.color) >= 3) ?? knobs.reduce((a, b) => (wcag(b, acc.color) > wcag(a, acc.color) ? b : a));
    // 3-step signal spectrum (pilot light in dark, deep ceramic pigment in light), hue-preserving.
    if (S.achromatic || C < ACHROMATIC_MAX_C) {
      t['accent-hot']  = light ? nInk(0.340, 0.005) : nInk(0.985, 0.008);
      t['accent-deep'] = light ? nInk(0.120, 0.003) : nShell(0.320, 0.004);
    } else if (light) {
      t['accent-hot']  = make(Math.min(0.70, Math.max(0.56, t['accent'].l + 0.04)), Math.min(C * 0.95, 0.22), H);
      t['accent-deep'] = make(Math.max(0.30, Math.min(0.42, t['accent'].l - 0.24)), Math.min(C * 0.80, 0.15), H);
    } else {
      t['accent-hot']  = make(Math.min(0.90, Math.max(0.84, t['accent'].l + 0.19)), Math.min(C * 0.44, 0.085), H);
      t['accent-deep'] = make(Math.max(0.28, Math.min(0.42, t['accent'].l - 0.30)), Math.min(C * 0.72, 0.13), H);
    }
    // accent-muted sits on both page (L 0.978) and sunken sidebars (L 0.955) in light mode, so L 0.895 keeps clear contrast on both.
    t['accent-muted'] = light ? make(0.895, Math.min((seedBase.cSeed ?? seedBase.c) * 0.25, 0.05), seedBase.h) : muted(seedBase, mode);
    t['text-accent'] = solveText({ H, C, bgs: [surface, t['accent-muted']], wcagMin: 4.5, apcaMin: 60, preferL: acc.color.l, dir });
    t['icon-accent'] = t['text-accent']; refs[mode]['icon-accent'] = 'text-accent';
    // repo token: strong text on accent-muted (7:1, starting from text-accent)
    t['text-on-muted'] = solveText({ H, C, bgs: [t['accent-muted']], wcagMin: 7, apcaMin: 75, preferL: t['text-accent'].l, dir });
    t['focus-ring'] = controlBgs.every((bg) => wcag(t['accent'], bg) >= 3)
      ? t['accent']
      : solveText({ H, C, bgs: controlBgs, wcagMin: 3, preferL: acc.color.l, dir });
    if (t['focus-ring'] === t['accent']) refs[mode]['focus-ring'] = 'accent';

    // overlays (fixed by spec). Defined before the hues: soft fills are solved against their pressed state.
    t['overlay-hover']   = light ? make(0, 0, 0, 0.04) : make(1, 0, 0, 0.06);
    t['overlay-pressed'] = light ? make(0, 0, 0, 0.08) : make(1, 0, 0, 0.10);
    t['overlay-scrim']   = light ? make(0, 0, 0, 0.40) : make(0, 0, 0, 0.60);
    // The dim behind a bottom Sheet, like the iOS system sheet (Joey, 2026-11-18). The platform vendor does not document it; a view
    // hierarchy dump of UIDimmingView behind an iOS sheet shows black at 0.2 alpha. The dump does not name its
    // appearance, so dark uses the same value until it is checked on a device.
    t['overlay-scrim-sheet'] = make(0, 0, 0, 0.20);

    // hue palette: color-<hue>, color-background-<hue>, color-border-<hue>, color-text-<hue>
    for (const [hue, b] of Object.entries(HUES)) {
      const bl = light && HUES_LIGHT_L[hue] !== undefined ? HUES_LIGHT_L[hue] : b?.l;
      const base = b ? { ...make(bl, b.c, b.h), cSeed: b.c } : { ...n(0.56), cSeed: grayC };
      const solid = solveSolid(base, page);
      if (solid.adjusted) notes.push(`${mode}: color-${hue} base L ${base.l} -> ${solid.color.l} (solid rule: 3:1 vs page, on-color 4.5:1)`);
      t[hue] = solid.color;
      // Text on the solid (solid Avatar fallback, DECISIONS 2026-10-05): white or #0a0a0a, whichever has the higher
      // WCAG ratio, same rule as on-accent. solveSolid already guarantees one of them reaches 4.5:1.
      t[`text-on-${hue}`] = bestOn(t[hue]).c;
      t[`background-${hue}`] = muted(base, mode);
      // One step stronger than the soft fill: the top of an area fade and the base of the cohort bands.
      t[`background-strong-${hue}`] = make(light ? 0.88 : 0.34, Math.min(base.cSeed * 0.4, 0.09), base.h);
      // Four tints between the page and the solid, light to dark in the light theme and dim to bright in the dark one.
      // Primary text stays on them (checked below); the fifth step is the solid itself with its on-hue text.
      [0.25, 0.45, 0.65, 0.85].forEach((share, i) => {
        t[`band-${hue}-${i + 1}`] = make(light ? [0.95, 0.89, 0.83, 0.77][i] : [0.30, 0.36, 0.42, 0.48][i], Math.min(base.cSeed * share * 0.6, 0.14), base.h);
      });
      // Same chroma as before; only L moves, from the old fixed L toward more contrast until 3:1 on all four
      // backgrounds (DECISIONS 2026-10-05). gray lands on border-control.
      t[`border-${hue}`] = solveText({ H: base.h, C: Math.min(base.cSeed * 0.5, 0.1), bgs: controlBgs, wcagMin: 3, preferL: light ? 0.85 : 0.40, dir });
      // Soft fills can be interactive (soft buttons, clickable tags), so the text must also keep WCAG 4.5:1 on the
      // fill with the pressed overlay on it, the lowest-contrast state (hover is a lighter version of the same layer).
      const pressedSoft = composite(t['overlay-pressed'], t[`background-${hue}`]);
      t[`text-${hue}`] = solveText({ H: base.h, C: base.cSeed, bgs: [surface, t[`background-${hue}`]], wcagOnly: [pressedSoft], wcagMin: 4.5, apcaMin: 60, preferL: solid.color.l, dir });
    }
    // status roles reference the hue palette
    for (const [s, hue] of Object.entries(STATUS)) {
      if (WHITE_ON_STATUS.includes(s)) {
        t[s] = solveWhiteSolid(t[hue], HUES[hue].c, page);
        if (t[s].hex !== t[hue].hex) notes.push(`${mode}: color-${s} L ${t[hue].l} -> ${t[s].l} (${t[hue].hex} -> ${t[s].hex}) so white text reaches 4.5:1`);
      } else {
        t[s] = t[hue];                            refs[mode][s] = hue;
      }
      t[`${s}-muted`] = t[`background-${hue}`];   refs[mode][`${s}-muted`] = `background-${hue}`;
      t[`text-${s}`] = t[`text-${hue}`];          refs[mode][`text-${s}`] = `text-${hue}`;
      // On-status foreground: same rule as on-accent, i.e. white or #0a0a0a, whichever has the higher WCAG ratio on
      // the solid. On the WHITE_ON_STATUS solids that is white; a check below fails the build if it isn't. The
      // `text-on-<status>` check below fails the build if it is below 4.5:1.
      t[`text-on-${s}`] = bestOn(t[s]).c;
      t[`icon-on-${s}`] = t[`text-on-${s}`];      refs[mode][`icon-on-${s}`] = `text-on-${s}`;
    }

    // material-clear: the raised surface at the lowest alpha, rounded up to 0.05, where primary text keeps 4.5:1 over
    // every page background and hue (solved after the hues, which are its backdrops).
    t['background-material-clear'] = solveMaterial(t['background-raised'], MATERIAL_CLEAR_TEXTS.map(([k, min]) => [t[k], min]), materialClearBackdrops(t));

    // hover and pressed on the solids that carry content (see solidOverlays)
    for (const [s, onKey] of Object.entries(CONTENT_SOLIDS)) {
      const { hover, pressed } = solidOverlays(t[s], t[onKey]);
      t[`overlay-hover-on-${s}`] = hover;
      t[`overlay-pressed-on-${s}`] = pressed;
    }
    // gloss on the solids with a glossy Button (see glossLayers); solved under that solid's hover and pressed
    for (const s of GLOSSY_SOLIDS) {
      const { highlight, shade } = glossLayers(t[s], t[CONTENT_SOLIDS[s]], [t[`overlay-hover-on-${s}`], t[`overlay-pressed-on-${s}`]]);
      t[`overlay-highlight-on-${s}`] = highlight;
      t[`overlay-shade-on-${s}`] = shade;
    }

    t['overlay-highlight-on-raised'] = make(1, 0, 0, BEVEL_RAISED[mode].highlight);
    t['overlay-shade-on-raised'] = make(0, 0, 0, BEVEL_RAISED[mode].shade);

    // deriveColors throws if any check fails, so a seed that breaks a rule cannot build
    check(mode, 'text-primary', t['text-primary'], 'background-surface', surface, 'wcag', 7);
    check(mode, 'text-secondary', t['text-secondary'], 'background-surface', surface, 'wcag', 4.5);
    check(mode, 'text-tertiary', t['text-tertiary'], 'background-surface', surface, 'wcag', 3);
    check(mode, 'text-inverse', t['text-inverse'], 'background-inverse', t['background-inverse'], 'wcag', 7);
    check(mode, 'icon-primary', t['icon-primary'], 'background-surface', surface, 'wcag', 4.5);
    check(mode, 'icon-secondary', t['icon-secondary'], 'background-surface', surface, 'wcag', 4.5);
    check(mode, 'accent', t['accent'], 'background-page', page, 'wcag', 3);
    for (const bg of ['page', 'surface', 'raised', 'sunken'])
      check(mode, 'focus-ring', t['focus-ring'], `background-${bg}`, t[`background-${bg}`], 'wcag', 3);
    check(mode, 'on-accent', t['on-accent'], 'accent', t['accent'], 'wcag', 4.5);
    check(mode, 'text-on-muted', t['text-on-muted'], 'accent-muted', t['accent-muted'], 'wcag', 7);
    for (const hue of Object.keys(HUES)) check(mode, `text-${hue}`, t[`text-${hue}`], `background-${hue}`, t[`background-${hue}`], 'wcag', 4.5);
    for (const hue of Object.keys(HUES)) check(mode, `text-on-${hue}`, t[`text-on-${hue}`], hue, t[hue], 'wcag', 4.5);
    check(mode, 'background-knob', t['background-knob'], 'accent', t['accent'], 'wcag', 3);
    for (const k of ['border-control', ...Object.keys(HUES).map((hue) => `border-${hue}`)])
      for (const bg of ['page', 'surface', 'raised', 'sunken']) check(mode, k, t[k], `background-${bg}`, t[`background-${bg}`], 'wcag', 3);
    for (const tk of ['text-accent', ...Object.keys(STATUS).map((s) => `text-${s}`)]) {
      const mutedName = tk === 'text-accent' ? 'accent-muted' : `${tk.slice(5)}-muted`;
      check(mode, tk, t[tk], 'background-surface', surface, 'wcag', 4.5);
      check(mode, tk, t[tk], 'background-surface', surface, 'apca', 60);
      check(mode, tk, t[tk], mutedName, t[mutedName], 'wcag', 4.5);
      check(mode, tk, t[tk], mutedName, t[mutedName], 'apca', 60);
    }
    for (const s of WHITE_ON_STATUS) {
      checks.push({ mode, token: `text-on-${s}`, on: s, metric: 'white', value: t[`text-on-${s}`].hex, min: WHITE.hex, pass: t[`text-on-${s}`] === WHITE });
      check(mode, `text-on-${s}`, WHITE, s, t[s], 'wcag', 4.5);
    }
    for (const s of Object.keys(STATUS)) {
      check(mode, s, t[s], 'background-page', page, 'wcag', 3);
      check(mode, `text-on-${s}`, t[`text-on-${s}`], s, t[s], 'wcag', 4.5);
      check(mode, `icon-on-${s}`, t[`icon-on-${s}`], s, t[s], 'wcag', 4.5);
    }
    for (const hue of Object.keys(HUES)) {
      for (const i of [1, 2, 3, 4]) check(mode, 'text-primary', t['text-primary'], `band-${hue}-${i}`, t[`band-${hue}-${i}`], 'wcag', 4.5);
      check(mode, 'text-primary', t['text-primary'], `background-strong-${hue}`, t[`background-strong-${hue}`], 'wcag', 4.5);
    }
    for (const hue of Object.keys(HUES)) {
      for (const state of ['hover', 'pressed']) {
        const soft = composite(t[`overlay-${state}`], t[`background-${hue}`]);
        check(mode, `text-${hue}`, t[`text-${hue}`], `background-${hue} + overlay-${state}`, soft, 'wcag', 4.5);
      }
      check(mode, hue, t[hue], 'background-page', page, 'wcag', 3);
      check(mode, `text-${hue}`, t[`text-${hue}`], 'background-surface', surface, 'wcag', 4.5);
      check(mode, `text-${hue}`, t[`text-${hue}`], 'background-surface', surface, 'apca', 60);
    }
    for (const level of ['thin', 'thick']) {
      for (const [name, bd] of Object.entries(BACKDROPS)) {
        const shown = composite(t[`background-material-${level}`], bd);
        for (const [k, min] of MATERIAL_TEXTS) check(mode, k, t[k], `background-material-${level} over ${name}`, shown, 'wcag', min);
      }
    }
    materialClearBackdrops(t).forEach((bd, i) => {
      const shown = composite(t['background-material-clear'], bd);
      for (const [k, min] of MATERIAL_CLEAR_TEXTS) check(mode, k, t[k], `background-material-clear over backdrop ${i} (${bd.hex})`, shown, 'wcag', min);
    });
    materialChromeBackdrops(t).forEach((bd, i) => {
      const shown = composite(t['background-material-chrome'], bd);
      for (const [k, min] of MATERIAL_CLEAR_TEXTS) check(mode, k, t[k], `background-material-chrome over neutral backdrop ${i} (${bd.hex})`, shown, 'wcag', min);
    });
    for (const [s, onKey] of Object.entries(CONTENT_SOLIDS)) {
      for (const [state, min] of Object.entries(SOLID_STATE_DELTA_L)) {
        const token = `overlay-${state}-on-${s}`;
        const shown = composite(t[token], t[s]);
        const value = Math.abs(shown.l - t[s].l);
        checks.push({ mode, token, on: s, metric: 'delta-l', value: Math.round(value * 1000) / 1000, min, pass: value >= min });
        check(mode, onKey, t[onKey], `${s} + ${token}`, shown, 'wcag', 4.5);
      }
    }
    for (const s of GLOSSY_SOLIDS) {
      const onKey = CONTENT_SOLIDS[s];
      const ends = {};
      for (const layer of ['highlight', 'shade']) {
        const token = `overlay-${layer}-on-${s}`;
        ends[layer] = composite(t[token], t[s]);
        check(mode, onKey, t[onKey], `${s} + ${token}`, ends[layer], 'wcag', 4.5);
        for (const state of ['hover', 'pressed']) {
          check(mode, onKey, t[onKey], `${s} + ${token} + overlay-${state}-on-${s}`, composite(t[`overlay-${state}-on-${s}`], ends[layer]), 'wcag', 4.5);
        }
      }
      const value = ends.highlight.l - ends.shade.l;
      checks.push({ mode, token: `overlay-highlight-on-${s}`, on: `overlay-shade-on-${s}`, metric: 'delta-l', value: Math.round(value * 1000) / 1000, min: GLOSS_MIN_DELTA_L, pass: value >= GLOSS_MIN_DELTA_L });
    }
    const bevelEnds = {};
    for (const layer of ['highlight', 'shade']) {
      const token = `overlay-${layer}-on-raised`;
      bevelEnds[layer] = composite(t[token], t['background-raised']);
      check(mode, 'text-primary', t['text-primary'], `background-raised + ${token}`, bevelEnds[layer], 'wcag', 4.5);
    }
    const bevelSpread = bevelEnds.highlight.l - bevelEnds.shade.l;
    checks.push({ mode, token: 'overlay-highlight-on-raised', on: 'overlay-shade-on-raised', metric: 'delta-l', value: Math.round(bevelSpread * 1000) / 1000, min: GLOSS_MIN_DELTA_L, pass: bevelSpread >= GLOSS_MIN_DELTA_L });
    for (const [k, v] of Object.entries(t)) if (!displayable(v._c)) checks.push({ mode, token: k, metric: 'gamut', pass: false });
  }

  const chart = chartAnalysis(tokens);
  return {
    generator: `werewolf-theme ${GENERATOR_VERSION}`,
    seed,
    seedOklch: S.css,
    tokens,
    refs,
    accentInfo,
    chart,
    checks,
    warnings,
    notes,
    summary: {
      checks: checks.length,
      failures: checks.filter((c) => !c.pass).length,
      warnings: warnings.length,
    },
  };
}

const VISION = {
  normal: (c) => c,
  protan: filterDeficiencyProt(1),
  deutan: filterDeficiencyDeuter(1),
  tritan: filterDeficiencyTrit(1),
};
const de00 = differenceCiede2000();
export function chartAnalysis(tokens) {
  const hues = Object.keys(HUES).filter((h) => !CHART_EXCLUDE.includes(h));
  const perMode = {};
  // worst-case dE00 between two hues over all vision types and both modes
  const worst = (a, b) => Math.min(...['light', 'dark'].flatMap((m) =>
    Object.values(VISION).map((f) => de00(f(tokens[m][a]._c), f(tokens[m][b]._c)))));
  for (const m of ['light', 'dark']) {
    perMode[m] = {};
    for (const [v, f] of Object.entries(VISION)) {
      const pairs = [];
      for (let i = 0; i < hues.length; i++) for (let j = i + 1; j < hues.length; j++)
        pairs.push({ a: hues[i], b: hues[j], dE00: r2(de00(f(tokens[m][hues[i]]._c), f(tokens[m][hues[j]]._c))) });
      pairs.sort((x, y) => x.dE00 - y.dE00);
      perMode[m][v] = { min: pairs[0], below10: pairs.filter((p) => p.dE00 < 10) };
    }
  }
  // greedy ordering: from a start hue, add the hue that maximises its minimum worst-case dE00 to all series
  // already placed. Every allowed start is tried; the one with the best floor over the first 4 series wins
  // (ties: the hue whose nearest neighbour is farthest, then by name).
  const nearest = (h, set) => Math.min(...set.filter((x) => x !== h).map((x) => worst(h, x)));
  const greedy = (start) => {
    const left = hues.filter((h) => h !== start);
    const order = [start];
    const steps = [];
    while (left.length) {
      left.sort((a, b) => nearest(b, order) - nearest(a, order) || a.localeCompare(b));
      const next = left.shift();
      steps.push({ series: order.length + 1, hue: next, minWorstDE00ToPrevious: r2(nearest(next, order)) });
      order.push(next);
    }
    const floor = Math.min(...steps.slice(0, CHART_FLOOR_SERIES - 1).map((s) => s.minWorstDE00ToPrevious));
    return { order, steps, floor };
  };
  const starts = hues
    .filter((h) => !CHART_NOT_FIRST.includes(h))
    .sort((a, b) => nearest(b, hues) - nearest(a, hues) || a.localeCompare(b));
  const { order, steps } = starts.map(greedy).reduce((best, c) => (c.floor > best.floor ? c : best));
  // Series 1 must keep 3:1 on the surfaces. If the greedy start misses it, the first hue of the same first-4 set
  // that passes moves to the front: the set (and so its dE00 floor) is unchanged, only series 1 changes.
  const readsOnSurfaces = (h) => ['light', 'dark'].every((m) => CHART_FIRST_BACKGROUNDS.every((b) =>
    wcag(tokens[m][h], tokens[m][`background-${b}`]) >= CHART_FIRST_MIN_CONTRAST));
  if (!readsOnSurfaces(order[0])) {
    const i = order.slice(0, CHART_FLOOR_SERIES).findIndex((h) => readsOnSurfaces(h) && !CHART_NOT_FIRST.includes(h));
    if (i < 0) throw new Error('chart: no hue in the first 4 series reads 3:1 on the surfaces for series 1');
    order.unshift(...order.splice(i, 1));
    for (let k = 1; k < CHART_FLOOR_SERIES; k++)
      steps[k - 1] = { series: k + 1, hue: order[k], minWorstDE00ToPrevious: r2(nearest(order[k], order.slice(0, k))) };
  }
  // Tail hues are appended, not placed by the greedy step, but get the same number for the record.
  for (const h of CHART_TAIL) {
    steps.push({ series: order.length + 1, hue: h, minWorstDE00ToPrevious: r2(nearest(h, order)) });
    order.push(h);
  }
  return {
    reserved: { gray: 'other / no data' },
    order,
    chartPalette: order.map((h) => `{color.${h}}`),
    orderingSteps: steps,
    perMode,
    method: 'CIEDE2000 on simulated colors (culori Machado 2009 filters, severity 1) for normal/protan/deutan/tritan; order = greedy max-min of worst-case dE00 across all vision types and both modes.',
  };
}

