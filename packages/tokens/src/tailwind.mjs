import { assertColorMode, colorModeNote, modeBlocks } from './color-mode.mjs';

// Tailwind v4 output, imported after `@import "tailwindcss"`. Tokens keep their public names as CSS variables, which
// werewolf.css, components and agents all use; @theme only maps utilities onto them.

const SOLIDS = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'danger', 'success', 'warning', 'info', ...Array.from({ length: 8 }, (_, i) => `chart-${i + 1}`)];
// Hover and pressed are layers on top of a fill, never a fill: color-overlay-hover, color-overlay-pressed and the
// per-solid ones (color-overlay-hover-on-accent, ...). They get overlay-* utilities and no bg-* utility, so
// `hover:bg-overlay-hover` (which would replace the fill) does not exist.
const isLayer = (n) => /^overlay-(hover|pressed)(-on-[a-z]+)?$/.test(n);
// Gloss layers (color-overlay-highlight-on-accent, color-overlay-shade-on-accent, ...) get no utility of their own:
// each solid that has them gets one gloss-on-<solid> utility (see GLOSS_EDGE for what it draws on web). Its edges ride
// on --tw-inset-shadow, so they show through any shadow-* class on the same element (glossy Button uses shadow-med).
// The glass light on a gloss, measured from Joey's reference key (2026-10-30) and tuned by Joey (2026-10-31): white,
// fixed rather than solved per theme. The face is flat from the top to past the middle, then turns lighter toward the
// bottom (lift: from 55% of the height to 0.14 at the bottom, so the label's lowest line sits on about 0.05). A light
// 1px rim runs all the way round, brightest along the top and the bottom. The top line has a soft 1px fade inward; the
// bottom line has a stronger glow (glow) that reaches about 3px in, still below the label.
export const GLOSS_EDGE = {
  lift: 'linear-gradient(transparent 55%, rgb(255 255 255 / 0.14))',
  rim: 'rgb(255 255 255 / 0.14)',
  top: 'rgb(255 255 255 / 0.28)',
  bottom: 'rgb(255 255 255 / 0.3)',
  fade: 'rgb(255 255 255 / 0.1)',
  glow: 'rgb(255 255 255 / 0.22)',
};
// The drop under material-chrome: one soft shadow, 1px down with a 3px blur. Light glass keeps a faint one at every
// use. In dark only a glass control keeps it (the 0.28 one), set by the control itself through
// --werewolf-glass-drop-control, so a Button lifts off the page while a bar or a pill floats without it. Native draws
// the same numbers (packages/core runtime werewolfGlass; a test holds them equal): SwiftUI's shadow radius is half
// the blur, Compose's is the blur.
export const GLASS_DROP = { y: 1, blur: 3, light: 0.06, darkControl: 0.28 };
const glossSolid = (n) => !['color-overlay-highlight-on-material', 'color-overlay-highlight-on-raised'].includes(n) && n.match(/^color-overlay-highlight-on-([a-z]+)$/)?.[1];
// The material (glass) colors are only drawn through the material-* utilities, which carry the blur, the highlights and
// every fallback. A bare bg-background-material-thin would be see-through with no blur and no solid fallback.
const isMaterial = (n) => /(^|-)material(-|$)/.test(n);
export const MATERIAL_LEVELS = { thin: 'background-surface', thick: 'background-raised', refract: 'background-raised', clear: 'background-raised', chrome: 'background-surface' };
// The levels that take the edge refraction (refractMaterial in the registry item `material`).
const REFRACT_LEVELS = ['refract', 'clear', 'chrome'];
// Tailwind namespaces that take the spacing tokens: p-md, m-sm, gap-lg, space-y-xs, top-md. Not --spacing-*:
// Tailwind reads that one for widths too, and `max-w-md` would turn into 12px.
const SPACING_NAMESPACES = ['padding', 'margin', 'gap', 'space', 'inset'];
const SAFE_NAMESPACES = ['padding', 'margin', 'inset'];
const PANEL_NAMESPACES = ['width', 'min-width', 'max-width'];
const INLINE_NAMESPACES = ['height', 'width', 'min-height', 'min-width'];
const ICON_NAMESPACES = ['height', 'width'];

// Namespaces Tailwind ships defaults for that Werewolf replaces. Cleared so only Werewolf values exist:
// no `bg-red-500`, `text-white`, `rounded-lg`, `shadow-md`, `font-bold`, `blur-xl`.
// Opacity is cleared too, so the only named steps are the three role tokens. Tailwind still accepts bare numbers
// (opacity-60) without a theme; apps/docs/test/registry-classes.test.ts rejects them in components.
const RESETS = ['color', 'font', 'font-weight', 'text', 'tracking', 'radius', 'shadow', 'inset-shadow', 'drop-shadow', 'text-shadow', 'ease', 'blur', 'opacity'];

/**
 * Which color tokens (name without `color-`) each Tailwind color namespace may use.
 * Each utility only sees the tokens made for its property: `bg-text-primary` and `text-background-page` do not exist.
 */
export function colorNamespaces(names) {
  const color = names.filter((n) => n.startsWith('color-') && !isMaterial(n)).map((n) => n.slice('color-'.length));
  const solids = color.filter((n) => n === 'accent' || n === 'accent-hot' || n === 'accent-deep' || SOLIDS.includes(n));
  const fill = color.filter((n) => n.startsWith('background-') || /^chart-band-[1-4]$/.test(n) || n === 'accent-muted' || n === 'overlay-scrim' || n === 'overlay-scrim-sheet' || solids.includes(n));
  const text = color.filter((n) => n.startsWith('text-'));
  const icon = color.filter((n) => n.startsWith('icon-'));
  const border = color.filter((n) => n === 'border' || n.startsWith('border-'));
  return {
    'background-color': fill, // bg-background-surface, bg-accent, bg-red (solid), bg-overlay-scrim
    'text-color': [...text, ...icon], // text-text-primary, text-icon-on-accent (icons use currentColor)
    'border-color': [...border, 'focus-ring'], // border-border, border-border-strong; divide-* falls back to it
    'outline-color': ['focus-ring'], // outline-focus-ring
    'ring-color': [...border, 'focus-ring', 'accent'], // ring-border (shadowed layers, DESIGN.md 15 rule 9), ring-focus-ring, ring-accent (a picked tile)
    'placeholder-color': text, // placeholder-text-tertiary
    fill: [...solids, ...icon, ...color.filter(n => /^background-chart-[1-8]$/.test(n))], // fill-red (chart series), fill-icon-primary
    stroke: [...solids, ...icon, ...border], // stroke-blue, stroke-border (grid lines)
  };
}

/**
 * [tailwindVar, werewolfToken] pairs. Needed because Tailwind reads font sizes from --text-*, heights from
 * --height-*, widths from --width-* and padding from --padding-*, names that differ from the Werewolf tokens.
 */
export function bridges(names) {
  const has = (n) => names.includes(n);
  const out = [];
  for (const [ns, tokens] of Object.entries(colorNamespaces(names))) {
    for (const t of tokens) out.push([`--${ns}-${t}`, `color-${t}`]);
  }
  for (const n of names.filter((n) => n.startsWith('font-family-'))) out.push([`--font-${n.slice('font-family-'.length)}`, n]);
  for (const n of names.filter((n) => n.startsWith('font-size-'))) {
    const step = n.slice('font-size-'.length);
    out.push([`--text-${step}`, n]);
    if (has(`line-height-${step}`)) out.push([`--text-${step}--line-height`, `line-height-${step}`]);
  }
  for (const n of names.filter((n) => n.startsWith('line-height-'))) out.push([`--leading-${n.slice('line-height-'.length)}`, n]);
  for (const n of names.filter((n) => n.startsWith('letter-spacing-'))) out.push([`--tracking-${n.slice('letter-spacing-'.length)}`, n]);
  // Type roles (heading-1, body): one class sets size, leading and weight.
  for (const n of names.filter((n) => /-size$/.test(n) && !n.startsWith('font-') && has(n.replace(/-size$/, '-leading')))) {
    const role = n.replace(/-size$/, '');
    out.push([`--text-${role}`, n], [`--text-${role}--line-height`, `${role}-leading`], [`--text-${role}--font-weight`, `${role}-weight`]);
  }
  for (const n of names.filter((n) => n.startsWith('size-element-'))) {
    // h-element-md. w-element-md pairs with it: agents guess that name, so it exists with the same values and the
    // same touch raise (both point at --size-element-*, which the pointer: coarse block overrides).
    out.push([`--height-${n.slice('size-'.length)}`, n], [`--width-${n.slice('size-'.length)}`, n]);
  }
  // Inline sizes: h-inline-sm, w-inline-sm, min-h-inline-sm, min-w-inline-sm. size-inline-sm reads --size-inline-sm.
  for (const n of names.filter((n) => n.startsWith('size-inline-'))) {
    for (const ns of INLINE_NAMESPACES) out.push([`--${ns}-${n.slice('size-'.length)}`, n]);
  }
  // Icon sizes: h-icon-md, w-icon-md. size-icon-md reads --size-icon-md.
  for (const n of names.filter((n) => n.startsWith('size-icon-'))) {
    for (const ns of ICON_NAMESPACES) out.push([`--${ns}-${n.slice('size-'.length)}`, n]);
  }
  // Panel widths by role: w-panel-sidebar, max-w-panel-sm, min-w-panel-md.
  for (const n of names.filter((n) => n.startsWith('size-panel-'))) {
    for (const ns of PANEL_NAMESPACES) out.push([`--${ns}-${n.slice('size-'.length)}`, n]);
  }
  for (const n of names.filter((n) => n.startsWith('spacing-'))) {
    // Safe area insets only pad, offset and place (pb-safe-bottom, top-safe-top); a gap or space of an inset makes no sense.
    const namespaces = n.startsWith('spacing-safe-') ? SAFE_NAMESPACES : SPACING_NAMESPACES;
    for (const ns of namespaces) out.push([`--${ns}-${n.slice('spacing-'.length)}`, n]); // p-md, gap-sm
  }
  // duration-fast. duration-loop is the length of a repeating animation, not a transition, so no duration utility
  // is made for it: the pulse utility below reads it instead.
  for (const n of names.filter((n) => n.startsWith('duration-') && n !== 'duration-loop')) out.push([`--transition-duration-${n.slice('duration-'.length)}`, n]);
  if (has('border-width')) out.push(['--default-border-width', 'border-width']); // plain `border`
  if (has('duration-fast')) out.push(['--default-transition-duration', 'duration-fast']); // plain `transition-colors`
  if (has('ease-standard')) out.push(['--default-transition-timing-function', 'ease-standard']);
  if (has('font-family-sans')) out.push(['--default-font-family', 'font-family-sans']);
  if (has('font-family-mono')) out.push(['--default-mono-font-family', 'font-family-mono']);
  return out;
}

// Tokens whose names already match a Tailwind namespace: rounded-element, ease-enter, font-medium,
// backdrop-blur-lg, scale-pressed, opacity-pending, z-overlay, size-element-md (width and height in one, follows touch like
// h-element-md). Not shadow-*: a @theme shadow is copied into the utility with one value for every theme, and
// shadows differ per mode. shadow-low/med/high are written as utilities below instead.
// z-index-overlay is read by Tailwind as z-overlay.
const isNativeName = (n) => /^(radius|ease|font-weight|blur|scale|opacity|size-element|size-inline|size-icon|z-index)-/.test(n);

// Split a shadow token into its drop layers and its edge (DESIGN.md 7.1). The edge is the token's inset layers, a
// light line inside the top edge in dark; light has none. Top-level commas only: a color could hold parentheses.
const NO_SHADOW = '0 0 #0000';
function shadowParts(value) {
  const layers = [];
  let depth = 0, start = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    else if (value[i] === ')') depth--;
    else if (value[i] === ',' && depth === 0) { layers.push(value.slice(start, i).trim()); start = i + 1; }
  }
  layers.push(value.slice(start).trim());
  return layers;
}
export function splitShadow(value) {
  const layers = shadowParts(value);
  const edge = layers.filter((l) => l.startsWith('inset '));
  const drop = layers.filter((l) => !l.startsWith('inset '));
  return { drop: drop.join(', ') || NO_SHADOW, edge: edge.join(', ') || NO_SHADOW };
}

export function dropShadowFilter(value) {
  return shadowParts(value).filter(layer => !layer.startsWith('inset ')).map(layer => {
    const [x, y, blur, spread, ...color] = layer.split(/\s+/);
    if (parseFloat(spread) !== 0) throw new Error('SVG drop shadows require zero spread.');
    return `drop-shadow(${x} ${y} ${blur} ${color.join(' ')})`;
  }).join(' ') || 'none';
}

// Per mode: --werewolf-shadow-<level> (drop layers only), --werewolf-shadow-edge-<level> (per-level inset edge),
// and --werewolf-shadow-edge-default (the edge shared by the standard elevation steps low/med/high).
// shadow-inset is a recessed rail, not a drop level: it has no drop layer and never takes an edge.
const isElevationShadow = (n) => /^shadow-(low|med|high)$/.test(n);
const isDropShadow = (n) => /^shadow-[a-z][a-z-]*$/.test(n) && n !== 'shadow-inset';
export function shadowLayers(tokens) {
  const levels = Object.keys(tokens).filter(isDropShadow);
  const split = levels.map((n) => [n, splitShadow(tokens[n])]);
  const elevationSplit = split.filter(([n]) => isElevationShadow(n));
  const elevationEdges = new Set(elevationSplit.map(([, s]) => s.edge));
  if (elevationEdges.size > 1) throw new Error(`elevation shadow levels must share one edge, got ${[...elevationEdges].join(' | ')}`);
  return [
    ...split.map(([n, s]) => `--werewolf-${n}: ${s.drop};`),
    ...split.filter(([n]) => !isElevationShadow(n)).map(([n, s]) => `--werewolf-${n}-edge: ${s.edge};`),
    ...elevationSplit.map(([n]) => `--werewolf-drop-${n}: ${dropShadowFilter(tokens[n])};`),
    ...(elevationSplit.length ? [`--werewolf-shadow-edge-default: ${[...elevationEdges][0]};`] : []),
    ...('shadow-inset' in tokens ? [`--werewolf-shadow-inset: ${tokens['shadow-inset']};`] : []),
  ];
}

const block = (selector, lines) => `${selector} {\n${lines.map((l) => `  ${l}`).join('\n')}\n}`;
const decls = (tokens) => Object.entries(tokens).map(([n, v]) => `--${n}: ${v};`);

// Corner smoothing on the web is opt-in per element. An element is smoothed only when a class gives it a corner from the
// radius scale (rounded-element, rounded-t-page, rounded-[calc(var(--radius-container)-1px)]), so circles (rounded-full),
// px corners and anything with no radius keep a round corner. corner-shape is not inherited, so a child that takes its
// parent's radius (rounded-[inherit]) takes its corner shape too: an Avatar photo stays inside its circle.
const CORNER_SIDES = ['', 't-', 'b-', 'l-', 'r-', 's-', 'e-', 'tl-', 'tr-', 'bl-', 'br-', 'ss-', 'se-', 'es-', 'ee-'];
const cornerClasses = (steps) => CORNER_SIDES.flatMap((side) => steps.map((step) => `[class*='rounded-${side}${step}']`));
// No rules when the token is 0 (the sharp and pill presets): corners keep their full circular radius. A CSS squircle at
// the same radius reads about 30% smaller than a circle, so pill's corners would look like a smaller preset's.
export function cornerSmoothingRules(names, tokens) {
  if (!(Number(tokens['corner-smoothing']) > 0)) return [];
  const steps = names.filter((n) => /^radius-/.test(n)).map((n) => n.slice('radius-'.length)).filter((n) => n !== 'none' && n !== 'full');
  return [
    { selectors: [...cornerClasses(steps), `[class*='rounded-'][class*='var(--radius-']`], value: 'superellipse(calc(1 + var(--corner-smoothing)))', pseudo: true },
    { selectors: [`[class*='rounded-[inherit]']`], value: 'inherit', pseudo: false },
  ];
}

function cornerSmoothingCss(names, tokens) {
  if (!(Number(tokens['corner-smoothing']) > 0)) return '';
  const rules = cornerSmoothingRules(names, tokens).map(({ selectors, value, pseudo }) => {
    const list = selectors.join(', ');
    if (!pseudo) return `    ${list} {\n      corner-shape: ${value};\n    }`;
    return `    :where(${list}) {\n      corner-shape: ${value};\n      &::before, &::after {\n        corner-shape: ${value};\n      }\n    }`;
  });
  return `@supports (corner-shape: superellipse(1)) {\n  @layer base {\n${rules.join('\n')}\n  }\n}`;
}

/**
 * @param {{ dark: Record<string, string>, light: Record<string, string> }} modes flat token maps (from `resolveTheme` or `readBuiltTokens`)
 * @returns {string} tailwind.css
 */
export function tailwindCss({ dark, light, touch = {}, colorMode = 'dark' }) {
  assertColorMode(colorMode);
  const names = Object.keys(dark);
  const missing = names.filter((n) => !(n in light));
  if (missing.length) throw new Error(`light mode is missing ${missing.join(', ')}`);
  // Same split as werewolf.css: non-color tokens equal in both modes live once in :root, so a
  // [data-theme] block can never re-declare a size and undo the touch block that comes last.
  const shared = names.filter((n) => !n.startsWith('color-') && dark[n] === light[n]);
  const isShared = new Set(shared);
  const byMode = (tokens) => Object.fromEntries(names.filter((n) => !isShared.has(n)).map((n) => [n, tokens[n]]));
  for (const n of Object.keys(touch)) {
    if (!isShared.has(n)) throw new Error(`touch override --${n} must be a shared non-color token`);
  }

  const native = names.filter(isNativeName).map((n) => `--${n}: ${dark[n]};`);
  const bridged = bridges(names).map(([tw, token]) => `${tw}: var(--${token});`);
  // animate-pulse (Skeleton, indeterminate Progress) keeps its keyframes and takes its cycle from duration-loop.
  // Components put it behind motion-safe:, so under prefers-reduced-motion it does not run at all.
  if (names.includes('duration-loop')) bridged.push('--animate-pulse: pulse var(--duration-loop) ease-in-out infinite;');
  const layers = names.filter((n) => n.startsWith('color-') && isLayer(n.slice('color-'.length))).map((n) => n.slice('color-'.length));
  // The overlay is drawn as a gradient layer, and a gradient can't fade, so its color sits in --werewolf-overlay, a
  // registered <color> that can. It paints over --werewolf-gloss (gloss-on-*) and --werewolf-surface-gradient
  // (surface-seat, surface-heat-track), so hovering any gradient surface fades cleanly without flattening it.
  const overlayLayers = 'linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)), var(--werewolf-material-rim, none), var(--werewolf-gloss, none), var(--werewolf-surface-gradient, none)';
  const overlay = (n) => `@utility ${n} {\n  --werewolf-overlay: var(--color-${n});\n  background-image: ${overlayLayers};\n  background-origin: border-box;\n  background-repeat: no-repeat;\n}`;
  // Transparent until an overlay-* class sets it. Not inherited, so a child doesn't pick up its parent's hover.
  const overlayProperty = `@property --werewolf-overlay {\n  syntax: "<color>";\n  inherits: false;\n  initial-value: transparent;\n}`;
  const surfaceGradientProperty = `@property --werewolf-surface-gradient {\n  syntax: "*";\n  inherits: false;\n}`;
  // One class for the transition of an interactive element: its colors, its shadow, the press scale and the overlay.
  // Never outline-color, so the focus ring shows at once instead of fading in from the text color. It keeps the
  // overlay layer painted (transparent) at rest too: without it the layer would vanish in one step when the pointer
  // leaves. duration-* and ease-* classes on the same element still apply.
  const transitionControl = `@utility transition-control {
  transition-property: color, background-color, border-color, box-shadow, scale, --werewolf-overlay;
  transition-timing-function: var(--tw-ease, var(--ease-standard));
  transition-duration: var(--tw-duration, var(--duration-fast));
  background-image: ${overlayLayers};
  background-origin: border-box;
  background-repeat: no-repeat;
}`;
  // Exits. A layer that unmounts on close (dialog, sheet, popover, menu, toast, accordion panel, check mark) stays in
  // the page only while a CSS animation runs, not a transition, so things that leave use these keyframes. They
  // accelerate away with ease-exit, one step faster than they arrived. Each one drops its movement under reduced
  // motion and only fades. The height of a collapsing panel needs a browser that animates to and from auto; elsewhere
  // the panel fades and then closes in one step.
  const exitKeyframes = [
    ['fade', 'opacity: 0;'],
    ['scale', 'opacity: 0;\n    scale: 0.95;'],
    ['slide-top', 'opacity: 0;\n    translate: 0 -100%;'],
    ['slide-right', 'opacity: 0;\n    translate: 100% 0;'],
    ['slide-bottom', 'opacity: 0;\n    translate: 0 100%;'],
    ['slide-left', 'opacity: 0;\n    translate: -100% 0;'],
    ['collapse', 'opacity: 0;\n    height: 0;'],
  ];
  const exitDuration = (name) => (name.startsWith('slide-') || name === 'collapse' ? 'medium' : 'fast');
  const exit = ([name]) => {
    const lines = [`@utility animate-exit-${name} {`, `  animation: werewolf-exit-${name} var(--duration-${exitDuration(name)}) var(--ease-exit) forwards;`];
    // The height animates down from auto, which the element has to allow.
    if (name === 'collapse') lines.push('  interpolate-size: allow-keywords;');
    if (name !== 'fade') lines.push('  @media (prefers-reduced-motion: reduce) {\n    animation-name: werewolf-exit-fade;\n  }');
    if (name === 'collapse') lines.push('  @supports not (interpolate-size: allow-keywords) {\n    animation-name: werewolf-exit-fade;\n  }');
    return [...lines, '}'].join('\n');
  };
  const exitKeyframe = ([name, body]) => `@keyframes werewolf-exit-${name} {\n  to {\n    ${body}\n  }\n}`;
  const hasMotion = ['duration-fast', 'duration-medium', 'ease-standard', 'ease-exit'].every((n) => names.includes(n));
  // Tabler IconCheck is M5 12l5 5l10 -10 in a 24 viewBox, about 21.2 long. 22 covers the tip. path:last-of-type
  // skips a leading empty box path if the icon pack adds one. When data-copied leaves, the offset snaps back after
  // duration-fast so the next copy can draw again; under reduced motion the stroke is already complete.
  const ICON_CHECK_STROKE = 22;
  const checkDraw = `@utility icon-check-draw {
  & path:last-of-type {
    stroke-dasharray: ${ICON_CHECK_STROKE};
    stroke-dashoffset: ${ICON_CHECK_STROKE};
    transition-property: stroke-dashoffset;
    transition-duration: 0s;
    transition-delay: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  &[data-copied] path:last-of-type {
    stroke-dashoffset: 0;
    transition-duration: var(--duration-medium);
    transition-delay: 0s;
  }
  @media (prefers-reduced-motion: reduce) {
    & path:last-of-type,
    &[data-copied] path:last-of-type {
      stroke-dashoffset: 0;
      transition-property: none;
    }
  }
}`;
  const leaveScale = `@utility icon-leave-scale {
  scale: 0.95;
}`;
  // Spring exits of a bottom Sheet (Joey, 2026-11-18): like the iOS system sheet, the panel moves down on the spring
  // without fading, and its scrim fades on the same spring. Under reduced motion both only fade, on ease-exit.
  const springExits = [
    ['spring-bottom', 'translate: 0 100%;'],
    ['spring-fade', 'opacity: 0;'],
  ];
  const hasSpring = ['duration-spring', 'ease-spring'].every((n) => names.includes(n));
  const springExit = ([name]) => {
    const lines = [`@utility animate-exit-${name} {`, `  animation: werewolf-exit-${name} var(--duration-spring) var(--ease-spring) forwards;`];
    if (hasMotion) lines.push('  @media (prefers-reduced-motion: reduce) {\n    animation: werewolf-exit-fade var(--duration-medium) var(--ease-exit) forwards;\n  }');
    return [...lines, '}'].join('\n');
  };
  const glossy = names.map(glossSolid).filter(Boolean);
  // A glass key, as in the reference: the GLOSS_EDGE lift over the fill, and inside the edge a light rim that is
  // brightest along the top and the bottom. The solved highlight and shade layers are not drawn on web: the reference
  // face has no sheen at the top and gets lighter, not darker, toward the bottom.
  // background-origin border-box: the lift spans a transparent border too. From the padding box it would repeat into
  // the border, a light line under the bottom edge.
  const gloss = (s) => {
    const bw = 'var(--border-width)';
    return `@utility gloss-on-${s} {
  --werewolf-gloss: ${GLOSS_EDGE.lift};
  --tw-inset-shadow: inset 0 ${bw} 0 ${GLOSS_EDGE.top}, inset 0 calc(${bw} * 2) calc(${bw} * 2) calc(${bw} * -1) ${GLOSS_EDGE.fade}, inset 0 calc(${bw} * -1) 0 ${GLOSS_EDGE.bottom}, inset 0 calc(${bw} * -3) calc(${bw} * 4) calc(${bw} * -2) ${GLOSS_EDGE.glow}, inset 0 0 0 ${bw} ${GLOSS_EDGE.rim};
  --werewolf-shadow-edge: ${NO_SHADOW};
  background-image: linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)), var(--werewolf-gloss);
  background-origin: border-box;
}`;
  };
  // shadow-low/med/high: the mode's drop layers plus its edge. --werewolf-shadow-edge replaces the edge on one
  // element: gloss sets it to nothing (the gloss draws its own edges), and so can any layer with its own edge
  // (material). Not inherited, so a menu inside such a layer keeps its edge. The fallbacks keep box-shadow valid when
  // no Tailwind shadow or ring utility has registered the --tw-* properties.
  const shadowNames = names.filter(isDropShadow);
  const elevationNames = shadowNames.filter(isElevationShadow);
  const shadowProperty = `@property --werewolf-shadow-edge {\n  syntax: "*";\n  inherits: false;\n}`;
  const shadow = (n) => {
    const edgeVar = isElevationShadow(n) ? 'var(--werewolf-shadow-edge-default)' : `var(--werewolf-${n}-edge)`;
    return `@utility ${n} {
  --tw-shadow: var(--werewolf-${n}), var(--werewolf-shadow-edge, ${edgeVar});
  box-shadow: var(--werewolf-focus-gap, 0 0 #0000), var(--tw-inset-shadow, ${NO_SHADOW}), var(--tw-inset-ring-shadow, ${NO_SHADOW}), var(--tw-ring-offset-shadow, ${NO_SHADOW}), var(--tw-ring-shadow, ${NO_SHADOW}), var(--tw-shadow);
}`;
  };
  const v2Surfaces = [];
  if (names.includes('shadow-panel') && names.includes('color-background-surface')) {
    v2Surfaces.push(`@utility surface-panel {
  --ring-offset-color: var(--color-background-surface);
  background-color: var(--color-background-surface);
  border: var(--border-width) solid transparent;
  --tw-shadow: var(--werewolf-shadow-panel), var(--werewolf-shadow-edge, var(--werewolf-shadow-panel-edge));
  box-shadow: var(--werewolf-focus-gap, 0 0 #0000), var(--tw-inset-shadow, ${NO_SHADOW}), var(--tw-inset-ring-shadow, ${NO_SHADOW}), var(--tw-ring-offset-shadow, ${NO_SHADOW}), var(--tw-ring-shadow, ${NO_SHADOW}), var(--tw-shadow);
}`);
  }
  // surface-seat is a lifted key or segment, surface-picked the picked row of a panel. Same recipe, their own tokens.
  for (const n of ['seat', 'picked']) {
    if (!names.includes(`shadow-${n}`) || !names.includes(`color-background-${n}-top`) || !names.includes(`color-background-${n}-bottom`)) continue;
    v2Surfaces.push(`@utility surface-${n} {
  --werewolf-surface-gradient: linear-gradient(180deg, var(--color-background-${n}-top), var(--color-background-${n}-bottom));
  background-image: ${overlayLayers};
  background-origin: border-box;
  background-repeat: no-repeat;
  border: var(--border-width) solid transparent;
  --tw-shadow: var(--werewolf-shadow-${n}), var(--werewolf-shadow-edge, var(--werewolf-shadow-${n}-edge));
  box-shadow: var(--werewolf-focus-gap, 0 0 #0000), var(--tw-inset-shadow, ${NO_SHADOW}), var(--tw-inset-ring-shadow, ${NO_SHADOW}), var(--tw-ring-offset-shadow, ${NO_SHADOW}), var(--tw-ring-shadow, ${NO_SHADOW}), var(--tw-shadow);
}`);
  }
  if (names.includes('color-background-well')) {
    v2Surfaces.push(`@utility surface-well {
  background-color: var(--color-background-well);
}`);
  }
  if (names.includes('color-accent-deep') && names.includes('color-accent') && names.includes('color-accent-hot')) {
    v2Surfaces.push(`@utility surface-heat-track {
  --werewolf-surface-gradient: linear-gradient(90deg, var(--color-accent-deep), var(--color-accent));
  background-image: ${overlayLayers};
  background-origin: border-box;
  background-repeat: no-repeat;
}`);
    v2Surfaces.push(`@utility caret-accent-hot {
  caret-color: var(--color-accent-hot);
}`);
  }
  if (names.includes('shadow-glow-accent')) {
    v2Surfaces.push(`@utility glow-accent {
  --tw-shadow: var(--shadow-glow-accent);
  box-shadow: var(--werewolf-focus-gap, 0 0 #0000), var(--tw-inset-shadow, ${NO_SHADOW}), var(--tw-inset-ring-shadow, ${NO_SHADOW}), var(--tw-ring-offset-shadow, ${NO_SHADOW}), var(--tw-ring-shadow, ${NO_SHADOW}), var(--tw-shadow);
}`);
  }
  const maskScrollY = `@utility mask-scroll-y {
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 20px, black calc(100% - 20px), transparent);
  mask-image: linear-gradient(to bottom, transparent, black 20px, black calc(100% - 20px), transparent);
}`;
  // A raised knob, thumb or key: the solved highlight and shade as a face gradient and two inner edges, over the
  // element's own raised fill. The gradient sits in --werewolf-gloss so hover and pressed overlays still paint over it.
  const bevelRaised = `@utility bevel-raised {
  --werewolf-gloss: linear-gradient(var(--color-overlay-highlight-on-raised), transparent 25%, transparent 75%, var(--color-overlay-shade-on-raised));
  --tw-inset-shadow: inset 0 var(--border-width) 0 color-mix(in srgb, var(--color-overlay-highlight-on-raised) 35%, transparent), inset 0 calc(var(--border-width) * -1) 0 color-mix(in srgb, var(--color-overlay-shade-on-raised) 35%, transparent);
  --werewolf-shadow-edge: ${NO_SHADOW};
  background-image: linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)), var(--werewolf-gloss);
}`;
  // A recessed rail: the inset layer rides on --tw-inset-shadow like gloss does, so a ring or focus gap on the same
  // element still adds up. Never the dark edge: that is a raised element's light line.
  const insetShadow = `@utility shadow-inset {
  --tw-inset-shadow: var(--werewolf-shadow-inset);
  box-shadow: var(--werewolf-focus-gap, 0 0 #0000), var(--tw-inset-shadow, ${NO_SHADOW}), var(--tw-inset-ring-shadow, ${NO_SHADOW}), var(--tw-ring-offset-shadow, ${NO_SHADOW}), var(--tw-ring-shadow, ${NO_SHADOW}), var(--tw-shadow, ${NO_SHADOW});
}`;
  // Not inherited, so a child with an overlay doesn't pick up its glossy parent's sheen.
  const glossProperty = `@property --werewolf-gloss {\n  syntax: "*";\n  inherits: false;\n}`;
  // The material (glass) levels. The edge is a real 1px border around the element (no inner highlight), its top side
  // a little lighter, like light falling on glass. The box-shadow below repeats the stock composition so shadow and
  // ring utilities on the same element still add up.
  const boxShadow = 'box-shadow: var(--werewolf-focus-gap, 0 0 #0000), var(--tw-inset-shadow), var(--tw-inset-ring-shadow, 0 0 #0000), var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow, 0 0 #0000);';
  // The solid fallback hides the material border, so it hands the edge back to shadow-* (initial: the mode's edge).
  const solid = (level) => [`--ring-offset-color: var(--color-${MATERIAL_LEVELS[level]});`, `background-color: var(--color-${MATERIAL_LEVELS[level]});`, '--werewolf-material-rim: none;', '--werewolf-glass-rim: 0 0 #0000;', 'border-color: transparent;', 'border-top-color: transparent;', '-webkit-backdrop-filter: none;', 'backdrop-filter: none;', '--werewolf-shadow-edge: initial;'];
  const nest = (head, lines) => `  ${head} {\n${lines.map((l) => `    ${l}`).join('\n')}\n  }`;
  // Per-mode optics of material-chrome: the lit top and bottom rim (painted by material.ts), a faint outside hairline,
  // a side shade and a small brightness gain in dark.
  const glassPhysics = (mode) => (mode === 'dark'
    ? [
      '--werewolf-glass-gain: 1.1;',
      '--werewolf-glass-inner: transparent;',
      '--werewolf-glass-shade: rgb(0 0 0 / 0.2);',
      '--werewolf-glass-drop: transparent;',
      `--werewolf-glass-drop-control: rgb(0 0 0 / ${GLASS_DROP.darkControl});`,
    ]
    : [
      '--werewolf-glass-gain: 1;',
      '--werewolf-glass-inner: rgb(0 0 0 / 0.018);',
      '--werewolf-glass-shade: rgb(0 0 0 / 0.07);',
      `--werewolf-glass-drop: rgb(0 0 0 / ${GLASS_DROP.light});`,
      `--werewolf-glass-drop-control: rgb(0 0 0 / ${GLASS_DROP.light});`,
    ]);
  const material = (level) => {
    const isChrome = level === 'chrome';
    const finish = isChrome
      ? `brightness(var(--werewolf-glass-gain, 1)) saturate(var(--saturate-material-${level}))`
      : `saturate(var(--saturate-material-${level}))`;
    const filter = `blur(var(--blur-material-${level})) ${finish}`;
    const refracts = REFRACT_LEVELS.includes(level);
    const out = [
      `@utility material-${level} {`,
      `  --ring-offset-color: var(--color-${MATERIAL_LEVELS[level]});`,
      `  background-color: var(--color-background-material-${level});`,
      ...(refracts
        ? [
          `  background-image: ${overlayLayers};`,
          '  background-size: 100% 100%;',
          '  background-origin: border-box;',
          '  background-repeat: no-repeat;',
        ]
        : []),
      // chrome draws no border: a 0.5px outside hairline and side shade in box-shadow, and the lit rim that
      // material.ts paints on --werewolf-material-rim.
      ...(isChrome
        ? ['  border: 0;']
        : [
          '  border: var(--border-width) solid var(--color-border-material-edge);',
          // material-even-edge sets --werewolf-material-top-edge so a round control keeps one edge color: on a
          // circle the lighter top side is a crescent with hard ends where it meets the side borders.
          '  border-top-color: var(--werewolf-material-top-edge, var(--color-overlay-highlight-on-material));',
        ]),
      `  -webkit-backdrop-filter: ${filter};`,
      `  backdrop-filter: ${filter};`,
      ...(isChrome
        ? [
          '  --tw-inset-shadow: var(--werewolf-glass-rim, inset 0 1px 0 var(--color-overlay-highlight-on-material), inset 0 -1px 0 color-mix(in srgb, var(--color-overlay-highlight-on-material) 70%, transparent)), inset 0 4px 10px var(--werewolf-glass-inner, transparent);',
          `  --tw-shadow: 0 0 0 0.5px var(--color-border-material-edge), 1.5px 0 0 -0.5px var(--werewolf-glass-shade, transparent), -1.5px 0 0 -0.5px var(--werewolf-glass-shade, transparent), 0 ${GLASS_DROP.y}px ${GLASS_DROP.blur}px var(--werewolf-glass-drop, transparent);`,
          '  &[data-material-rim] {',
          '    --werewolf-glass-rim: 0 0 #0000;',
          '  }',
        ]
        : [
          '  --tw-inset-shadow: 0 0 #0000;',
        ]),
      // The level draws its own edge, so a shadow-* class on it drops the dark shadow edge instead of adding a second.
      `  --werewolf-shadow-edge: ${NO_SHADOW};`,
      `  ${boxShadow}`,
    ];
    if (refracts) {
      // The displacement filter (an SVG filter sized to the element, set on --werewolf-refract-filter) is added only
      // when the runtime check has marked the root, the browser blurs backdrops, and no solid fallback applies.
      out.push(nest('@media (forced-colors: none) and (prefers-reduced-transparency: no-preference) and (prefers-contrast: no-preference)', [
        '@supports (backdrop-filter: blur(1px)) {',
        '  :root[data-material-refract] & {',
        `    backdrop-filter: blur(var(--blur-material-${level})) var(--werewolf-refract-filter) ${finish};`,
        '  }',
        '}',
      ]));
    }
    out.push(
      nest('@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))', solid(level)),
      nest('@media (prefers-reduced-transparency: reduce)', solid(level)),
      nest('@media (prefers-contrast: more)', solid(level)),
      nest('@media (forced-colors: active)', ['background-color: Canvas;', '--werewolf-material-rim: none;', '-webkit-backdrop-filter: none;', 'backdrop-filter: none;', 'border: var(--border-width) solid CanvasText;', 'border-color: CanvasText;', 'border-top-color: CanvasText;', 'box-shadow: none;']),
      '}',
    );
    return out.join('\n');
  };
  // For round glass controls (a circle or a pill): the top side takes the same edge color as the rest of the border.
  // A border side ends on a diagonal where it meets the next side, which on a curve reads as a lighter crescent with
  // hard ends. Only with material-thin, -thick, -refract or -clear; the solid fallbacks and forced colors still win.
  const materialEvenEdge = '@utility material-even-edge {\n  --werewolf-material-top-edge: var(--color-border-material-edge);\n}';
  // Neutral until a component sets url(#its-filter), so material-refract never loses its blur when no map is present.
  const materialProperty = `@property --werewolf-refract-filter {\n  syntax: "*";\n  inherits: false;\n  initial-value: blur(0px);\n}\n@property --werewolf-material-rim {\n  syntax: "*";\n  inherits: false;\n}\n@property --werewolf-glass-rim {\n  syntax: "*";\n  inherits: false;\n}\n@property --werewolf-material-top-edge {\n  syntax: "*";\n  inherits: false;\n}`;

  // One class for the whole focus ring, so nobody has to remember style + width + offset + color.
  const focusGapProperty = `@property --werewolf-focus-gap {\n  syntax: "*";\n  inherits: false;\n}`;
  const focusRing = `@utility focus-ring {
  --tw-outline-style: solid;
  outline: var(--outline-width-focus-ring) solid var(--color-focus-ring);
  outline-offset: var(--outline-offset-focus-ring);
  --werewolf-focus-gap: 0 0 0 var(--outline-offset-focus-ring) var(--ring-offset-color, var(--color-background-page));
  box-shadow: var(--werewolf-focus-gap), var(--tw-inset-shadow, 0 0 #0000), var(--tw-inset-ring-shadow, 0 0 #0000), var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow, 0 0 #0000);
  @media (forced-colors: active) {
    box-shadow: none;
  }
}`;

  // Inline code inside sans text: mono reads larger than sans at the same size, so 0.9em of the sentence around it.
  const codeInline = `@utility code-inline {
  font-family: var(--font-family-mono);
  font-size: 0.9em;
}`;

  const cornerSmoothing = cornerSmoothingCss(names, dark);

  const materials = Object.keys(MATERIAL_LEVELS).filter((l) => names.includes(`color-background-material-${l}`));

  return [
    '/* Do not edit. Generated from @werewolf-ui/tokens. */',
    `/* Use: @import "tailwindcss"; then @import this file. ${colorModeNote(colorMode)} */`,
    '',
    block('@theme', [...RESETS.map((ns) => `--${ns}-*: initial;`), ...native]),
    '',
    block('@theme inline', bridged),
    '',
    block(':root', decls(Object.fromEntries(shared.map((n) => [n, dark[n]])))),
    '',
    ...modeBlocks(colorMode, (selector, mode, indent) => {
      const tokens = mode === 'dark' ? dark : light;
      return block(selector, [`color-scheme: ${mode};`, ...decls(byMode(tokens)), ...shadowLayers(tokens), ...glassPhysics(mode)]).replace(/^/gm, indent);
    }).flatMap((css) => [css, '']),
    '/* Touch: bigger controls and input text for fingers, in every theme. */',
    `@media (pointer: coarse) {\n${block(':root', decls(touch)).replace(/^/gm, '  ')}\n}`,
    '',
    ...(Number(dark['corner-smoothing']) > 0 ? [
      '/* Corner smoothing: a CSS corner is as long as its radius, so superellipse(1 + smoothing) eases the corner into the edge without',
      '   changing any radius (0 is a circular arc, 1 is squircle). Only corners from the radius scale are smoothed; circles keep round',
      '   corners, and the sharp and pill presets are not smoothed. SwiftUI and Compose draw the exact curve. */',
      cornerSmoothing,
      '',
    ] : []),
    '/* Hover and pressed: layer the overlay on the element\'s own fill. On accent and status solids use the -on-<solid> one. */',
    ...(layers.length ? [overlayProperty, surfaceGradientProperty] : []),
    ...layers.map(overlay),
    '',
    ...(hasMotion ? [
      '/* Interactive elements: transition-control fades colors, shadow, press scale and the hover/pressed overlay. */',
      transitionControl,
      '',
      '/* Exits: data-[state=closed]:animate-exit-<motion>. Fade under reduced motion. */',
      ...exitKeyframes.map(exitKeyframe),
      ...exitKeyframes.map(exit),
      '',
      '/* Check confirmation: icon-check-draw on a Tabler check (add data-copied to draw it); icon-leave-scale shrinks the outgoing mark. */',
      checkDraw,
      leaveScale,
      '',
    ] : []),
    ...(hasSpring ? [
      '/* Spring exits of a bottom Sheet: data-[state=closed]:animate-exit-spring-bottom on the panel, -spring-fade on its scrim. */',
      ...springExits.map(exitKeyframe),
      ...springExits.map(springExit),
      '',
    ] : []),
    '/* Shadows: drop layers per mode plus the dark edge. Set --werewolf-shadow-edge on an element to replace its edge. */',
    shadowProperty,
    ...shadowNames.map(shadow),
    ...elevationNames.map(n => `@utility drop-${n} {\n  filter: var(--werewolf-drop-${n});\n}`),
    ...(names.includes('shadow-inset') ? [insetShadow] : []),
    '',
    ...(v2Surfaces.length ? [
      '/* Tactile surfaces, glow and scroll mask (v2). */',
      ...v2Surfaces,
      maskScrollY,
      '',
    ] : []),
    '/* Hatch: the one drawing for remaining, empty and no data. 1px lines at 135 degrees every 6px; pair with border border-border on an empty track. */',
    '@utility hatch {\n  background-image: repeating-linear-gradient(135deg, var(--color-border) 0px, var(--color-border) 1px, transparent 1px, transparent 6px);\n}',
    '',
    '/* Gloss: a lit-from-above sheen and inner edges on a solid (glossy Button). Pair with bg-<solid> and a shadow-* class. */',
    glossProperty,
    ...glossy.map(gloss),
    ...(names.includes('color-overlay-highlight-on-raised') ? [bevelRaised] : []),
    '',
    ...(materials.length ? [
      '/* Glass, the material levels: material-thin (bars), material-thick (sheets, popovers, dialogs, menus), material-refract (fixed-size',
      '   elements only), material-clear (see-through showcase glass over Werewolf colors, primary text only). Solid fill without backdrop blur, under reduced transparency and in forced colors. Refraction only',
      '   under [data-material-refract] on the root, set by a runtime check, never by @supports. */',
      materialProperty,
      ...materials.map(material),
      materialEvenEdge,
      '',
    ] : []),
    '/* Keyboard focus: focus-visible:focus-ring */',
    focusGapProperty,
    focusRing,
    '',
    '/* Inline code in running text: <code class="code-inline"> */',
    codeInline,
    '',
    `@layer base {
  *, ::before, ::after, ::backdrop {
    border-color: var(--color-border);
  }
  body, [data-theme] {
    --ring-offset-color: var(--color-background-page);
    background-color: var(--color-background-page);
    color: var(--color-text-primary);
  }
  body {
    font-family: var(--font-family-sans);
    font-size: var(--body-size);
    font-weight: var(--body-weight);
    line-height: var(--body-leading);
  }
}`,
    '',
  ].join('\n');
}
