// Tailwind v4 output, imported after `@import "tailwindcss"`. Tokens keep their public names as CSS variables
// because werewolf.css, components and agents all use those names; @theme only maps utilities onto them.

const SOLIDS = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'danger', 'success', 'warning'];
// Hover and pressed are layers on top of a fill, never a fill: color-overlay-hover, color-overlay-pressed and the
// per-solid ones (color-overlay-hover-on-accent, ...). They get overlay-* utilities and no bg-* utility, so
// `hover:bg-overlay-hover` (which would replace the fill) does not exist.
const isLayer = (n) => /^overlay-(hover|pressed)(-on-[a-z]+)?$/.test(n);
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
 * --height-* and padding from --padding-*, names that differ from the Werewolf tokens.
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
  for (const n of names.filter((n) => n.startsWith('size-element-'))) out.push([`--height-${n.slice('size-'.length)}`, n]); // h-element-md
  for (const n of names.filter((n) => n.startsWith('spacing-'))) {
    for (const ns of SPACING_NAMESPACES) out.push([`--${ns}-${n.slice('spacing-'.length)}`, n]); // p-md, gap-sm
  }
  for (const n of names.filter((n) => n.startsWith('duration-'))) out.push([`--transition-duration-${n.slice('duration-'.length)}`, n]); // duration-fast
  if (has('border-width')) out.push(['--default-border-width', 'border-width']); // plain `border`
  if (has('duration-fast')) out.push(['--default-transition-duration', 'duration-fast']); // plain `transition-colors`
  if (has('ease-standard')) out.push(['--default-transition-timing-function', 'ease-standard']);
  if (has('font-family-sans')) out.push(['--default-font-family', 'font-family-sans']);
  if (has('font-family-mono')) out.push(['--default-mono-font-family', 'font-family-mono']);
  return out;
}

// Tokens whose names already match a Tailwind namespace: rounded-element, shadow-med, ease-enter, font-medium,
// backdrop-blur-lg, scale-pressed.
const isNativeName = (n) => /^(radius|shadow|ease|font-weight|blur|scale)-/.test(n);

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
  const layers = names.filter((n) => n.startsWith('color-') && isLayer(n.slice('color-'.length))).map((n) => n.slice('color-'.length));
  const overlay = (n) => `@utility ${n} {\n  background-image: linear-gradient(var(--color-${n}), var(--color-${n}));\n}`;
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
    block(':root, [data-theme="dark"]', ['color-scheme: dark;', ...decls(byMode(dark))]),
    '',
    block('[data-theme="light"]', ['color-scheme: light;', ...decls(byMode(light))]),
    '',
    '/* Touch: bigger controls and input text for fingers, in every theme and density. */',
    `@media (pointer: coarse) {\n${block(':root', decls(touch)).replace(/^/gm, '  ')}\n}`,
    '',
    '/* Hover and pressed: layer the overlay on the element\'s own fill. On accent and status solids use the -on-<solid> one. */',
    ...layers.map(overlay),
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
