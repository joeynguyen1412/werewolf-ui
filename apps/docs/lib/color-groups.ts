// Groups every color-* token for the Colors page. Rules run in order and the first match wins,
// so a token lands in exactly one group. Same split as docs/foundations/color.md: overlays (including the
// on-solid ones) stay in Overlay, chart roles stay separate, then hue, status, accent and property prefix.
export const HUES = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const
export const STATUSES = ["danger", "success", "warning", "info"] as const

export const COLOR_GROUPS = ["Background", "Text", "Icon", "Border", "Overlay", "Accent", "Charts", "Hues", "Status"] as const
export type ColorGroup = (typeof COLOR_GROUPS)[number]

const segments = (token: string) => token.replace(/^color-/, "").split("-")

export function colorGroup(token: string): ColorGroup {
  const s = segments(token)
  if (s[0] === "overlay") return "Overlay"
  if (s[0] === "chart" && /^\d+$/.test(s[1] ?? "")) return "Charts"
  if (s.some((x) => (HUES as readonly string[]).includes(x))) return "Hues"
  if (s.some((x) => (STATUSES as readonly string[]).includes(x))) return "Status"
  if (s.includes("accent") || token === "color-text-on-muted") return "Accent"
  if (s[0] === "background") return "Background"
  if (s[0] === "text") return "Text"
  if (s[0] === "icon") return "Icon"
  return "Border" // color-border-*, color-focus-ring
}

/** Groups in page order. Chart roles, Hues and Status sort by their declared order so each set stays together. */
export function groupColorTokens(names: string[]): { group: ColorGroup; tokens: string[] }[] {
  const colors = names.filter((n) => n.startsWith("color-"))
  const rank = (t: string) => {
    const order: readonly string[] = [...HUES, ...STATUSES]
    const i = segments(t).findIndex((x) => order.includes(x))
    return i === -1 ? 0 : order.indexOf(segments(t)[i])
  }
  return COLOR_GROUPS.map((group) => {
    const tokens = colors.filter((t) => colorGroup(t) === group)
    if (group === "Charts") tokens.sort((a, b) => Number(segments(a)[1]) - Number(segments(b)[1]))
    if (group === "Hues" || group === "Status") tokens.sort((a, b) => rank(a) - rank(b))
    return { group, tokens }
  })
}

/** How a swatch is drawn, so each color shows on the surface it is used on. */
export type SwatchKind =
  | { kind: "fill" } // plain fill over the mode's page background
  | { kind: "glass" } // over a checkerboard, so the alpha shows (the material colors)
  | { kind: "layer"; base: string } // overlay drawn on the fill it sits on
  | { kind: "text"; base: string } // "Aa" in this color on its solid
  | { kind: "icon"; base: string } // an icon in this color on its solid

const solidFor = (rest: string) => (rest === "muted" ? "color-accent-muted" : `color-${rest}`)

export function swatchKind(token: string): SwatchKind {
  const name = token.replace(/^color-/, "")
  if (/(^|-)material(-|$)/.test(name)) return { kind: "glass" }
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
export function hueRows(chartHues: string[]): string[] {
  return [...chartHues, ...HUES.filter((h) => !chartHues.includes(h))]
}

export const cellToken = (column: string, x: string) => column.replace("<x>", x)

// docs/foundations/color.md is the source for this copy ("Use for" column, hue and status sections); edit both together.
export const COLOR_NOTES: Record<ColorGroup, string> = {
  Background:
    "App canvas, cards, popovers and menus, inputs and wells, inverted blocks. Disabled and material are pending review: disabled controls, and the see-through fills of the material levels, used only through the material-* utilities.",
  Text: "Body and headings, supporting text, hints, disabled labels, text on inverse.",
  Icon: "Icons next to primary or secondary text, icons in disabled controls.",
  Border: "Dividers and outlines, emphasized outlines, form control edges (3:1), the material edge highlight, keyboard focus.",
  Overlay:
    "Hover and pressed states on neutral fills, dimming behind dialogs. The on-solid layers are pending review: hover and pressed on accent, danger, success, warning and info, and the material top highlight.",
  Accent: "Primary actions, selected states, links.",
  Charts: "Eight role aliases for chart series. Each follows the hue at the same position in chartPalette; series 1 reaches 3:1 on page and surface in both modes. Gray remains for Other and No data.",
  Hues: "Nine hues, five tokens each: the solid for status dots and avatars, a soft background and a border for badges, banners and tags, text on the soft background, and text on the solid.",
  Status:
    "Danger, success, warning and info come from red, green, yellow and blue. Success and warning are aliases of their hue. The danger and info solids are their hue darkened just enough for white text; their soft fill, text and border are aliases of the hue. They are the only solids that take text and icons, and only with their own on-* tokens.",
}
