// Tailwind v4 output, imported after `@import "tailwindcss"`. Tokens keep their public names as CSS variables
// because werewolf.css, components and agents all use those names; @theme only maps utilities onto them.

const SOLIDS = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'danger', 'success', 'warning', 'info'];
// Hover and pressed are layers on top of a fill, never a fill: color-overlay-hover, color-overlay-pressed and the
// per-solid ones (color-overlay-hover-on-accent, ...). They get overlay-* utilities and no bg-* utility, so
// `hover:bg-overlay-hover` (which would replace the fill) does not exist.
const isLayer = (n) => /^overlay-(hover|pressed)(-on-[a-z]+)?$/.test(n);
// Gloss layers (color-overlay-highlight-on-accent, color-overlay-shade-on-accent, ...) are never used alone: one
// gloss-on-<solid> utility draws both as a sheen and as inner edges. The edges ride on --tw-inset-shadow, so they
// show through any shadow-* class on the same element (glossy Button uses shadow-med).
const glossSolid = (n) => n.match(/^color-overlay-highlight-on-([a-z]+)$/)?.[1];
// Tailwind namespaces that take the spacing tokens: p-md, m-sm, gap-lg, space-y-xs, top-md. Not --spacing-*:
// Tailwind reads that one for widths too, and `max-w-md` would turn into 12px.
const SPACING_NAMESPACES = ['padding', 'margin', 'gap', 'space', 'inset'];

// Namespaces Tailwind ships defaults for that Werewolf replaces. Cleared so only Werewolf values exist:
// no `bg-red-500`, `text-white`, `rounded-lg`, `shadow-md`, `font-bold`, `blur-xl`.
const RESETS = ['color', 'font', 'font-weight', 'text', 'radius', 'shadow', 'inset-shadow', 'drop-shadow', 'text-shadow', 'ease', 'blur'];

/**
 * Which color tokens (name without `color-`) each Tailwind color namespace may use.
 * Each utility only sees the tokens made for its property: `bg-text-primary` and `text-background-page` do not exist.
 */
export function colorNamespaces(names) {
  const color = names.filter((n) => n.startsWith('color-')).map((n) => n.slice('color-'.length));
  const solids = color.filter((n) => n === 'accent' || SOLIDS.includes(n));
  const fill = color.filter((n) => n.startsWith('background-') || n === 'accent-muted' || n === 'overlay-scrim' || solids.includes(n));
  const text = color.filter((n) => n.startsWith('text-'));
  const icon = color.filter((n) => n.startsWith('icon-'));
  const border = color.filter((n) => n === 'border' || n.startsWith('border-'));
  return {
    'background-color': fill, // bg-background-surface, bg-accent, bg-red (solid), bg-overlay-scrim
    'text-color': [...text, ...icon], // text-text-primary, text-icon-on-accent (icons use currentColor)
    'border-color': [...border, 'focus-ring'], // border-border, border-border-strong; divide-* falls back to it
    'outline-color': ['focus-ring'], // outline-focus-ring
    'ring-color': [...border, 'focus-ring'], // ring-border, ring-border-glass (shadowed layers, DESIGN.md 15 rule 9), ring-focus-ring
    'placeholder-color': text, // placeholder-text-tertiary
    fill: [...solids, ...icon], // fill-red (chart series), fill-icon-primary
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
  for (const n of names.filter((n) => n.startsWith('font-size-'))) out.push([`--text-${n.slice('font-size-'.length)}`, n]);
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
  for (const n of names.filter((n) => n.startsWith('spacing-'))) {
    for (const ns of SPACING_NAMESPACES) out.push([`--${ns}-${n.slice('spacing-'.length)}`, n]); // p-md, gap-sm
  }
  // duration-fast. duration-loop is the length of a repeating animation, not a transition, so it gets no duration-*
  // class; animate-pulse reads it instead (see pulse below).
  for (const n of names.filter((n) => n.startsWith('duration-') && n !== 'duration-loop')) out.push([`--transition-duration-${n.slice('duration-'.length)}`, n]);
  if (has('border-width')) out.push(['--default-border-width', 'border-width']); // plain `border`
  if (has('duration-fast')) out.push(['--default-transition-duration', 'duration-fast']); // plain `transition-colors`
  if (has('ease-standard')) out.push(['--default-transition-timing-function', 'ease-standard']);
  if (has('font-family-sans')) out.push(['--default-font-family', 'font-family-sans']);
  if (has('font-family-mono')) out.push(['--default-mono-font-family', 'font-family-mono']);
  return out;
}

// Tokens whose names already match a Tailwind namespace: rounded-element, ease-enter, font-medium,
// backdrop-blur-lg, scale-pressed, size-element-md (width and height in one, follows touch like h-element-md).
// Not shadow-*: a @theme shadow is copied into the utility with one value for every theme, and shadows differ per
// mode. shadow-low/med/high are written as utilities below instead.
const isNativeName = (n) => /^(radius|ease|font-weight|blur|scale|size-element)-/.test(n);

// Split a shadow token into its drop layers and its edge (DESIGN.md 7.1). The edge is the token's inset layers, a
// light line inside the top edge in dark; light has none. Top-level commas only: a color could hold parentheses.
const NO_SHADOW = '0 0 #0000';
export function splitShadow(value) {
  const layers = [];
  let depth = 0, start = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    else if (value[i] === ')') depth--;
    else if (value[i] === ',' && depth === 0) { layers.push(value.slice(start, i).trim()); start = i + 1; }
  }
  layers.push(value.slice(start).trim());
  const edge = layers.filter((l) => l.startsWith('inset '));
  const drop = layers.filter((l) => !l.startsWith('inset '));
  return { drop: drop.join(', ') || NO_SHADOW, edge: edge.join(', ') || NO_SHADOW };
}

// Per mode: --werewolf-shadow-<level> (drop layers only) and --werewolf-shadow-edge-default (the edge every level
// shares). Internal variables of the Tailwind output, not tokens.
export function shadowLayers(tokens) {
  const levels = Object.keys(tokens).filter((n) => /^shadow-[a-z]+$/.test(n));
  const split = levels.map((n) => [n, splitShadow(tokens[n])]);
  const edges = new Set(split.map(([, s]) => s.edge));
  if (edges.size > 1) throw new Error(`shadow levels must share one edge, got ${[...edges].join(' | ')}`);
  return [
    ...split.map(([n, s]) => `--werewolf-${n}: ${s.drop};`),
    ...(levels.length ? [`--werewolf-shadow-edge-default: ${[...edges][0]};`] : []),
  ];
}

const block = (selector, lines) => `${selector} {\n${lines.map((l) => `  ${l}`).join('\n')}\n}`;
const decls = (tokens) => Object.entries(tokens).map(([n, v]) => `--${n}: ${v};`);

/**
 * @param {{ dark: Record<string, string>, light: Record<string, string> }} modes flat token maps (json/<mode>.json `tokens`)
 * @returns {string} tailwind.css
 */
export function tailwindCss({ dark, light, touch = {} }) {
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
  // An overlay paints over the gloss when there is one (--werewolf-gloss, set by gloss-on-*), so hovering a glossy
  // fill doesn't flatten it. Everywhere else the variable is unset and the second layer is none.
  const overlay = (n) => `@utility ${n} {\n  background-image: linear-gradient(var(--color-${n}), var(--color-${n})), var(--werewolf-gloss, none);\n}`;
  const glossy = names.map(glossSolid).filter(Boolean);
  // background-origin border-box: the sheen spans a transparent border too. From the padding box it would repeat into
  // the border, a dark line above the top edge and a light one under the bottom.
  const gloss = (s) => {
    const [hl, sh] = [`--color-overlay-highlight-on-${s}`, `--color-overlay-shade-on-${s}`];
    return `@utility gloss-on-${s} {
  --werewolf-gloss: linear-gradient(var(${hl}), var(${sh}));
  --tw-inset-shadow: inset 0 var(--border-width) 0 var(${hl}), inset 0 calc(var(--border-width) * -1) 0 var(${sh});
  --werewolf-shadow-edge: ${NO_SHADOW};
  background-image: var(--werewolf-gloss);
  background-origin: border-box;
}`;
  };
  // shadow-low/med/high: the mode's drop layers plus its edge. --werewolf-shadow-edge replaces the edge on one
  // element: gloss sets it to nothing (the gloss draws its own edges), and so can any layer with its own edge
  // (material). Not inherited, so a menu inside such a layer keeps its edge. The fallbacks keep box-shadow valid when
  // no Tailwind shadow or ring utility has registered the --tw-* properties.
  const shadowNames = names.filter((n) => /^shadow-[a-z]+$/.test(n));
  const shadowProperty = `@property --werewolf-shadow-edge {\n  syntax: "*";\n  inherits: false;\n}`;
  const shadow = (n) => `@utility ${n} {
  --tw-shadow: var(--werewolf-${n}), var(--werewolf-shadow-edge, var(--werewolf-shadow-edge-default));
  box-shadow: var(--tw-inset-shadow, ${NO_SHADOW}), var(--tw-inset-ring-shadow, ${NO_SHADOW}), var(--tw-ring-offset-shadow, ${NO_SHADOW}), var(--tw-ring-shadow, ${NO_SHADOW}), var(--tw-shadow);
}`;
  // Not inherited, so a child with an overlay doesn't pick up its glossy parent's sheen.
  const glossProperty = `@property --werewolf-gloss {\n  syntax: "*";\n  inherits: false;\n}`;
  // One class for the whole focus ring, so nobody has to remember style + width + offset + color.
  const focusRing = `@utility focus-ring {
  --tw-outline-style: solid;
  outline: var(--outline-width-focus-ring) solid var(--color-focus-ring);
  outline-offset: var(--outline-offset-focus-ring);
}`;

  // Inline code inside sans text: mono reads larger than sans at the same size, so 0.9em of the sentence around it.
  const codeInline = `@utility code-inline {
  font-family: var(--font-family-mono);
  font-size: 0.9em;
}`;

  return [
    '/* Generated by @werewolf-ui/tokens. Do not edit. */',
    '/* Use: @import "tailwindcss"; then @import this file. Dark is the default; set data-theme="light" on any element to switch that subtree. */',
    '',
    block('@theme', [...RESETS.map((ns) => `--${ns}-*: initial;`), ...native]),
    '',
    block('@theme inline', bridged),
    '',
    block(':root', decls(Object.fromEntries(shared.map((n) => [n, dark[n]])))),
    '',
    block(':root, [data-theme="dark"]', ['color-scheme: dark;', ...decls(byMode(dark)), ...shadowLayers(dark)]),
    '',
    block('[data-theme="light"]', ['color-scheme: light;', ...decls(byMode(light)), ...shadowLayers(light)]),
    '',
    '/* Touch: bigger controls and input text for fingers, in every theme and density. */',
    `@media (pointer: coarse) {\n${block(':root', decls(touch)).replace(/^/gm, '  ')}\n}`,
    '',
    '/* Hover and pressed: layer the overlay on the element\'s own fill. On accent and status solids use the -on-<solid> one. */',
    ...layers.map(overlay),
    '',
    '/* Shadows: drop layers per mode plus the dark edge. Set --werewolf-shadow-edge on an element to replace its edge. */',
    shadowProperty,
    ...shadowNames.map(shadow),
    '',
    '/* Gloss: a lit-from-above sheen and inner edges on a solid (glossy Button). Pair with bg-<solid> and a shadow-* class. */',
    glossProperty,
    ...glossy.map(gloss),
    '',
    '/* Keyboard focus: focus-visible:focus-ring */',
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
