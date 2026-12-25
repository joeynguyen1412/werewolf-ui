// Written by packages/angular/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import { createElement } from "./h"
import type { PointerEvent } from "./h"
import type { CSSProperties, ChartNode } from "./h"
import type { ChartPlotProps, ChartUptimeSample } from "./types"
export const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--color-chart-6)",
  "var(--color-chart-7)",
  "var(--color-chart-8)"
]
// SVG geometry properties keep live theme changes in CSS, including custom radius seeds.
export const MARK_STYLE = { rx: "var(--radius-inner)", ry: "var(--radius-inner)" } as CSSProperties
export const TOTAL_STYLE: CSSProperties = { fontFamily: "var(--font-family-sans)", fontSize: "var(--heading-3-size)", fontWeight: "var(--heading-3-weight)", fontVariantNumeric: "tabular-nums" }
export const BOUNDARY = "var(--color-border-control)"
export const SURFACE = "var(--color-background-surface)"
export const TEXT = "var(--color-text-primary)"
export const SECONDARY = "var(--color-text-secondary)"
export const GRID = "var(--color-border)"
export const EDGE = "var(--color-border)"
export const STRONG = "var(--color-border-strong)"
export const ACCENT = "var(--color-accent)"
export const ON_ACCENT = "var(--color-text-on-accent)"
export const RAISED = "var(--color-background-raised)"
export const SUNKEN = "var(--color-background-sunken)"
export const INVERSE = "var(--color-background-inverse)"
export const ON_INVERSE = "var(--color-text-inverse)"
export const MONO_STYLE: CSSProperties = {
  fontFamily: "var(--font-family-mono)",
  fontSize: "var(--font-size-xs)",
  fontVariantNumeric: "tabular-nums"
}
export const PILL_HEIGHT = 20
export const ON_SERIES = Array.from({ length: 8 }, (_, index) => `var(--color-text-on-chart-${index + 1})`)
export const FOCUS = "var(--color-focus-ring)"
export const TICK_STYLE: CSSProperties = {
  fontSize: "var(--font-size-xs)",
  fontFamily: "var(--font-family-sans)",
  fontVariantNumeric: "tabular-nums"
}
export const LABEL_STYLE: CSSProperties = {
  fontSize: "var(--font-size-sm)",
  fontFamily: "var(--font-family-sans)"
}
const DASHES = [undefined, "7 4", "2 4", "10 3 2 3", "12 4", "3 3 9 3", "1 3", "8 3 1 3 1 3"]
const COMPARISON_DASHES = ["5 4", "6 4", ...DASHES.slice(2)]
export function seriesDash(index: number, comparison = false, distinguish = false): string | undefined {
  if (!comparison && !distinguish) return undefined
  return (comparison ? COMPARISON_DASHES : DASHES)[index % DASHES.length]
}
export function inspectMark(props: ChartPlotProps, row: number, series: number) {
  const inspect = () => props.onInspect({ row, series })
  const interactive = props.chart.interactive ?? props.chart.type !== "sparkline"
  return {
    "data-slot": "chart-mark",
    "data-row": row,
    "data-series": series,
    onPointerMove: !interactive ? undefined : inspect,
    onPointerDown: !interactive ? undefined : inspect
  }
}
export function isActive(props: ChartPlotProps, row: number, series: number): boolean {
  return props.active?.row === row && props.active.series === series
}
export function isKeyboardActive(props: ChartPlotProps, row: number, series: number): boolean {
  return props.keyboard === true && isActive(props, row, series)
}
export function PatternDefs({ uid }: { uid: string }) {
  return createElement(
    "defs",
    null,
    CHART_COLORS.map((color, index) =>
      createElement(
        "pattern",
        {
          id: `${uid}-pattern-${index}`,
          key: color,
          width: 6 + index * 2,
          height: 6 + index * 2,
          patternUnits: "userSpaceOnUse",
          patternTransform: `rotate(${index % 2 ? -45 : 45})`
        },
        createElement("path", { d: `M 0 0 V ${6 + index * 2}`, stroke: color, strokeWidth: 2 }),
        index > 3 &&
          createElement("path", { d: `M 0 ${3 + index} H ${6 + index * 2}`, stroke: color, strokeWidth: 1 })
      )
    )
  )
}
export function seriesFill(uid: string, index: number, patterned: boolean): string {
  return patterned ? `url(#${uid}-pattern-${index})` : CHART_COLORS[index]
}
export function PlotSvg({
  width,
  height,
  children
}: {
  width: number
  height: number
  children?: ChartNode
}) {
  return createElement(
    "svg",
    {
      "data-slot": "chart-svg",
      width: width,
      height: height,
      viewBox: `0 0 ${width} ${height}`,
      "aria-hidden": "true",
      className: "block shrink-0 overflow-visible"
    },
    children
  )
}
/** Approximate advance per character: 7px at font-size-xs, 8px at font-size-sm. */
export const LABEL_CHARACTER = 8
export function shortLabel(label: string, available: number, character = 7): string {
  const max = Math.max(2, Math.floor(available / character))
  return label.length <= max ? label : `${label.slice(0, max - 1)}…`
}
export function pointerPosition(event: PointerEvent<SVGRectElement>, width: number, height: number) {
  const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect()
  return {
    x: bounds?.width ? ((event.clientX - bounds.left) * width) / bounds.width : event.clientX,
    y: bounds?.height ? ((event.clientY - bounds.top) * height) / bounds.height : event.clientY
  }
}

export const OTHER_FILL = "var(--color-background-gray)"
export const UPTIME_FILLS = {
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
  unknown: "none"
}
// Five ink steps, no hue and no alpha: empty, then three grays, then accent for the busiest days.
export const ACTIVITY_RAMP = [
  "var(--color-border)",
  "var(--color-border-strong)",
  "var(--color-text-tertiary)",
  "var(--color-text-secondary)",
  "var(--color-accent)"
]
export const UPTIME_INK = {
  success: "var(--color-icon-on-success)",
  warning: "var(--color-icon-on-warning)",
  danger: "var(--color-icon-on-danger)",
  unknown: BOUNDARY
}
export function uptimeCoverage(props: ChartPlotProps, summary: { known: number; total: number }): string {
  return `${props.labels.coverage}: ${formatChartCount(props, summary.known)} / ${formatChartCount(props, summary.total)}`
}

export function formatChartPercentage(props: ChartPlotProps, value: number): string {
  return new Intl.NumberFormat(props.chart.locale ?? "en", { style: "percent", maximumFractionDigits: props.chart.type === "uptime" ? 2 : 1 }).format(value / 100)
}
export function formatChartCount(props: ChartPlotProps, value: number): string {
  return new Intl.NumberFormat(props.chart.locale ?? "en", { maximumFractionDigits: 0 }).format(value)
}

export function uptimeSampleTitle(props: ChartPlotProps, sample: ChartUptimeSample): string {
  const value = sample.availability === null ? props.labels.missing : formatChartPercentage(props, sample.availability)
  return `${sample.label}: ${props.labels[sample.status]}, ${value}`
}



export const UNOBSERVED_MARK = "-"

/**
 * The hatch is one drawing for "remaining, empty, no data": 1px lines at 135 degrees every 6px.
 * The inspection hatch is lighter and wider, so series colors show through it.
 */
export function HatchDefs({ uid }: { uid: string }) {
  const hatch = (id: string, step: number, stroke: string, width = 1) =>
    createElement(
      "pattern",
      { id: `${uid}-${id}`, width: step, height: step, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
      createElement("path", { d: `M 0 0 V ${step}`, stroke, strokeWidth: width })
    )
  return createElement(
    "defs",
    null,
    hatch("hatch", 6, GRID),
    hatch("hatch-inspect", 7, STRONG),
    hatch("hatch-data", 5, STRONG, 1.5)
  )
}
export const hatchFill = (uid: string) => `url(#${uid}-hatch)`
export const hatchDataFill = (uid: string) => `url(#${uid}-hatch-data)`

/** An empty track: the full domain behind a mark, hatched and edged with one pixel of border. */
export function HatchedTrack({
  uid,
  x,
  y,
  width,
  height,
  radius,
  slot = "chart-track"
}: {
  uid: string
  x: number
  y: number
  width: number
  height: number
  radius: number
  slot?: string
}) {
  const shared = { x, y, width, height, rx: radius, ry: radius }
  return createElement(
    "g",
    { "data-slot": slot, pointerEvents: "none" },
    createElement("rect", { ...shared, fill: RAISED }),
    createElement("rect", { ...shared, fill: hatchFill(uid), stroke: EDGE, strokeWidth: 1 })
  )
}

/** Width of a pill that holds `text` in mono 12px: about 7px per character plus its padding. */
export const pillWidth = (text: string) => Math.ceil(text.length * 7 + 14)

/** A value pill: mono tabular text on a raised capsule with a border; the selected mark's pill is filled with accent. */
export function ValuePill({
  x,
  y,
  text,
  selected,
  fill,
  color,
  anchor = "middle",
  slot = "chart-pill"
}: {
  x: number
  y: number
  text: string
  selected?: boolean
  fill?: string
  color?: string
  anchor?: "start" | "middle" | "end"
  slot?: string
}) {
  const width = pillWidth(text)
  const left = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x
  const background = fill ?? (selected ? ACCENT : RAISED)
  return createElement(
    "g",
    { "data-slot": slot, pointerEvents: "none" },
    createElement("rect", {
      x: left,
      y: y - PILL_HEIGHT / 2,
      width,
      height: PILL_HEIGHT,
      rx: PILL_HEIGHT / 2,
      ry: PILL_HEIGHT / 2,
      fill: background,
      stroke: fill || selected ? "none" : EDGE
    }),
    createElement(
      "text",
      { x: left + width / 2, y: y + 4, textAnchor: "middle", fill: color ?? (selected ? ON_ACCENT : TEXT), style: MONO_STYLE },
      text
    )
  )
}

// Strings the class scanner in the registry test would read as Tailwind classes live here, with the other drawing constants.
export const HATCH_CELL = "repeating-linear-gradient(135deg, var(--color-border) 0px, var(--color-border) 1px, transparent 1px, transparent 6px)"
export const HATCH_AREA_STYLE: CSSProperties = { backgroundImage: HATCH_CELL }
export const CELL_RADIUS = "var(--radius-inner)"
export const bandFill = (bucket: number) => (bucket >= 4 ? CHART_COLORS[0] : `var(--color-chart-band-${bucket + 1})`)
export const bandText = (bucket: number | null) => (bucket !== null && bucket >= 4 ? "var(--color-text-on-chart-1)" : TEXT)
export const FUNNEL_CONVERSION_SLOT = "chart-funnel-conversion"
export const funnelClip = (uid: string) => `${uid}-funnel-round`
