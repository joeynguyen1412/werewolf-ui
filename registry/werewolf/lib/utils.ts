import { createCn } from "cn/config"

// Every class Werewolf generates from its tokens (dist/tokens/web/tailwind.css), declared per Tailwind property.
// Without this, cn guesses: anything after `text-` that is not xs..xl counts as a color, so `text-heading-1` is
// dropped next to `text-text-primary`, and `text-sm` vs `text-text-on-accent` only survives because the guess
// happens to be right. Token classes like `rounded-element` or `h-element-md` would never dedupe.
// apps/docs/test/utils.test.ts keeps these lists equal to the token build.

const hues = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"]
const charts = Array.from({ length: 8 }, (_, i) => `chart-${i + 1}`)
// Stronger series tints for area fades, and the four cohort bands between the page and chart-1.
const chartStrong = charts.map((n) => `chart-strong-${n.slice("chart-".length)}`)
const chartBands = [1, 2, 3, 4].map((n) => `chart-band-${n}`)
const statuses = ["danger", "success", "warning", "info"]
const solids = ["accent", "accent-hot", "accent-deep", ...hues, ...charts, ...statuses]
const fills = [
  ...["page", "surface", "raised", "sunken", "inverse", "disabled", "seat-top", "seat-bottom", "picked-top", "picked-bottom", "well", "track", "knob", ...hues, ...charts, ...chartStrong, ...statuses].map((n) => `background-${n}`),
  ...chartBands,
  "accent-muted",
  "overlay-scrim",
  "overlay-scrim-sheet",
  ...solids,
]
const texts = [
  ...["primary", "secondary", "tertiary", "disabled", "inverse", "accent", "on-accent", "on-muted"].map((n) => `text-${n}`),
  ...[...hues, ...statuses].map((n) => `text-${n}`),
  ...[...hues, ...statuses, ...charts].map((s) => `text-on-${s}`),
]
const icons = [...["primary", "secondary", "disabled", "accent", "on-accent"], ...statuses.map((s) => `on-${s}`)].map((n) => `icon-${n}`)
const borders = ["border", "border-strong", "border-control", "border-chart-marker", ...[...hues, ...statuses].map((n) => `border-${n}`)]
// Hover and pressed layers: the generic pair for neutral fills, and one pair per solid that carries content.
const overlays = ["hover", "pressed"].flatMap((s) => [`overlay-${s}`, ...["accent", ...statuses].map((x) => `overlay-${s}-on-${x}`)])
// Sheen and inner edges on a solid with a glossy Button, and the bevel of a raised knob, thumb or key.
const glosses = [...["accent", "danger"].map((s) => `gloss-on-${s}`), "bevel-raised"]
// Glass layers: fill, backdrop blur and saturation, the 1px border, and the solid fallbacks in one class.
const materials = ["thin", "thick", "refract", "clear", "chrome"].map((l) => `material-${l}`)
// Tactile surfaces and utility treatments (v2).
const surfaces = ["surface-panel", "surface-seat", "surface-picked"]
const heights = ["element-sm", "element-md", "element-lg", "element-xl"]
// Inline sizes for badges, keys, tokens and counts: h-inline-sm, min-w-inline-md, size-inline-xs. The same on touch.
const inlines = ["inline-xs", "inline-sm", "inline-md"]
// Icon sizes: size-icon-md, h-icon-md, w-icon-md. The same on touch.
const iconSizes = ["icon-sm", "icon-md", "icon-lg"]
// Panel widths by role: w-panel-sidebar, max-w-panel-sm, min-w-panel-md.
const panels = ["sidebar", "popover", "sm", "md", "lg", "xl"].map((n) => `panel-${n}`)
// Stacking order, six steps: z-sticky, z-overlay, z-popover, z-toast, z-tooltip.
const layers = ["base", "sticky", "overlay", "popover", "toast", "tooltip"]
// Exits for layers that unmount on close: data-[state=closed]:animate-exit-scale. Fade only under reduced motion.
const exits = ["fade", "scale", "slide-top", "slide-right", "slide-bottom", "slide-left", "collapse", "spring-bottom", "spring-fade"].map((m) => `exit-${m}`)

export const werewolfClasses = {
  theme: {
    text: ["xs", "sm", "md", "lg", "xl", "input", "display", "heading-1", "heading-2", "heading-3", "body"],
    font: ["sans", "mono"],
    leading: ["xs", "sm", "md", "lg", "xl", "input"],
    tracking: ["display", "heading", "body", "normal", "wide"],
    "font-weight": ["light", "regular", "medium", "semibold"],
    radius: ["none", "inner", "item", "element", "container", "page", "shell", "full"],
    shadow: ["low", "med", "high", "panel", "seat", "picked", "glow-accent", "inset"],
    "drop-shadow": ["low", "med", "high"],
    ease: ["standard", "enter", "exit", "tactile", "seat", "spring"],
    spacing: ["2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "safe-top", "safe-right", "safe-bottom", "safe-left"], // p-md, gap-sm, m-lg, space-y-xs, top-md, pb-safe-bottom
    blur: ["sm", "md", "lg", "material-thin", "material-thick", "material-refract", "material-clear", "material-chrome"], // blur-md, backdrop-blur-lg
    animate: exits, // animate-exit-fade, next to animate-pulse
  },
  classGroups: {
    "bg-color": [{ bg: fills }],
    "text-color": [{ text: [...texts, ...icons] }],
    "border-color": [{ border: [...borders, "focus-ring"] }],
    "divide-color": [{ divide: [...borders, "focus-ring"] }],
    "outline-color": [{ outline: ["focus-ring"] }],
    "ring-color": [{ ring: [...borders, "focus-ring", "accent"] }],
    "placeholder-color": [{ placeholder: texts }],
    fill: [{ fill: [...solids, ...icons, ...charts.map(n => `background-${n}`)] }],
    stroke: [{ stroke: [...solids, ...icons, ...borders] }],
    h: [{ h: [...heights, ...inlines, ...iconSizes] }],
    w: [{ w: [...heights, ...inlines, ...iconSizes, ...panels] }], // w-element-md, same steps as h-element-*; w-inline-sm; w-panel-sidebar
    "min-w": [{ "min-w": [...inlines, ...panels] }],
    "max-w": [{ "max-w": panels }],
    z: [{ z: layers }],
    size: [{ size: [...heights, ...inlines, ...iconSizes] }], // size-element-md, size-inline-sm
    "min-h": [{ "min-h": [...heights, ...inlines] }],
    duration: [{ duration: ["fast", "medium", "slow", "tactile", "seat", "spring"] }],
    // transition-control: colors, shadow, press scale and the hover/pressed overlay of an interactive element.
    transition: [{ transition: ["control"] }],
    scale: [{ scale: ["pressed"] }],
    // Three role steps, no free scale: opacity-disabled, opacity-pending, opacity-subtle.
    opacity: [{ opacity: ["disabled", "pending", "subtle"] }],
    overlay: overlays,
    gloss: glosses,
    material: materials,
    surface: surfaces,
    "surface-fill": ["surface-well"],
    "surface-track": ["surface-heat-track"],
    glow: ["glow-accent"],
    "mask-scroll": ["mask-scroll-y"],
    "caret-accent": ["caret-accent-hot"],
    "focus-ring": ["focus-ring"],
    "code-inline": ["code-inline"],
  },
  // surface-*, material-* and glow-accent set a fill, an edge or a shadow in one class, so a later one replaces those
  // classes: a Card variant="glass" must drop the Card's own bg-background-surface, or the glass turns solid.
  conflictingClassGroups: {
    surface: ["bg-color", "bg-image", "border-color", "shadow"],
    "surface-fill": ["bg-color"],
    "surface-track": ["bg-image"],
    material: ["bg-color", "border-color", "border-w"],
    glow: ["shadow"],
  },
}

export const cn = createCn({ extend: werewolfClasses })
