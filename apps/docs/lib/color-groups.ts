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
