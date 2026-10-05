// Groups every color-* token for the Colors page. Rules run in order and the first match wins,
// so a token lands in exactly one group. Same split as docs/foundations/color.md: overlays (including the
// on-solid ones) stay in Overlay, text-on-muted belongs to Accent, then hue, status, accent, role prefix.
export const HUES = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const
export const STATUSES = ["danger", "success", "warning"] as const

export const COLOR_GROUPS = ["Background", "Text", "Icon", "Border", "Overlay", "Accent", "Hues", "Status"] as const
export type ColorGroup = (typeof COLOR_GROUPS)[number]

const segments = (token: string) => token.replace(/^color-/, "").split("-")

export function colorGroup(token: string): ColorGroup {
  const s = segments(token)
  if (s[0] === "overlay") return "Overlay"
  if (s.some((x) => (HUES as readonly string[]).includes(x))) return "Hues"
  if (s.some((x) => (STATUSES as readonly string[]).includes(x))) return "Status"
  if (s.includes("accent") || token === "color-text-on-muted") return "Accent"
  if (s[0] === "background") return "Background"
  if (s[0] === "text") return "Text"
  if (s[0] === "icon") return "Icon"
  return "Border" // color-border-*, color-focus-ring
}

/** Groups in page order. Hues and Status sort by hue so each hue's set sits together; the rest keep build order. */
export function groupColorTokens(names: string[]): { group: ColorGroup; tokens: string[] }[] {
  const colors = names.filter((n) => n.startsWith("color-"))
  const rank = (t: string) => {
    const order: readonly string[] = [...HUES, ...STATUSES]
    const i = segments(t).findIndex((x) => order.includes(x))
    return i === -1 ? 0 : order.indexOf(segments(t)[i])
  }
  return COLOR_GROUPS.map((group) => {
    const tokens = colors.filter((t) => colorGroup(t) === group)
    if (group === "Hues" || group === "Status") tokens.sort((a, b) => rank(a) - rank(b))
    return { group, tokens }
  })
}

/** How a swatch is drawn, so each color shows on the surface it is used on. */
export type SwatchKind =
  | { kind: "fill" } // plain fill over the mode's page background
  | { kind: "glass" } // over a checkerboard, so the alpha shows
  | { kind: "layer"; base: string } // overlay drawn on the fill it sits on
  | { kind: "text"; base: string } // "Aa" in this color on its solid
  | { kind: "icon"; base: string } // an icon in this color on its solid

const solidFor = (rest: string) => (rest === "muted" ? "color-accent-muted" : `color-${rest}`)

export function swatchKind(token: string): SwatchKind {
  const name = token.replace(/^color-/, "")
  if (name === "background-glass") return { kind: "glass" }
  const onLayer = name.match(/^overlay-(?:hover|pressed)-on-(.+)$/)
  if (onLayer) return { kind: "layer", base: `color-${onLayer[1]}` }
  if (name.startsWith("overlay-")) return { kind: "layer", base: "color-background-page" }
  const text = name.match(/^text-on-(.+)$/)
  if (text) return { kind: "text", base: solidFor(text[1]) }
  const icon = name.match(/^icon-on-(.+)$/)
  if (icon) return { kind: "icon", base: solidFor(icon[1]) }
  return { kind: "fill" }
}

/** Matrix columns for Hues and Status. `<x>` is the hue or status name. */
export const HUE_COLUMNS = ["color-<x>", "color-background-<x>", "color-text-<x>", "color-border-<x>", "color-text-on-<x>"] as const
export const STATUS_COLUMNS = [...HUE_COLUMNS, "color-icon-on-<x>"] as const

/** Hue rows in chart order, then any hue the chart skips (gray) at the end. */
export function hueRows(chartPalette: string[]): string[] {
  const chart = chartPalette.map((t) => t.replace(/^color-/, ""))
  return [...chart, ...HUES.filter((h) => !chart.includes(h))]
}

export const cellToken = (column: string, x: string) => column.replace("<x>", x)
