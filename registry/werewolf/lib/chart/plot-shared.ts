import { createElement } from "react"
import type { CSSProperties, PointerEvent, ReactNode } from "react"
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
export const CHART_SOFT_COLORS = CHART_COLORS.map((_, index) => `var(--color-background-chart-${index + 1})`)
// SVG geometry properties keep live theme changes in CSS, including custom radius seeds.
export const MARK_STYLE = { rx: "var(--radius-inner)", ry: "var(--radius-inner)" } as CSSProperties
export const TOTAL_STYLE: CSSProperties = { fontFamily: "var(--font-family-sans)", fontSize: "var(--heading-3-size)", fontWeight: "var(--font-weight-semibold)", fontVariantNumeric: "tabular-nums" }
export const BOUNDARY = "var(--color-border-control)"
export const SURFACE = "var(--color-background-surface)"
export const TEXT = "var(--color-text-primary)"
export const SECONDARY = "var(--color-text-secondary)"
export const GRID = "var(--color-border)"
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
        createElement("rect", { width: "100%", height: "100%", fill: SURFACE }),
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
  children?: ReactNode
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
export function shortLabel(label: string, available: number): string {
  const max = Math.max(2, Math.floor(available / 7))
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
  unknown: SURFACE
}
export const UPTIME_INK = {
  success: "var(--color-icon-on-success)",
  warning: "var(--color-icon-on-warning)",
  danger: "var(--color-icon-on-danger)",
  unknown: BOUNDARY
}
export function uptimePatternId(uid: string, status: string): string {
  return `${uid}-uptime-${status}`
}
export function uptimeRowId(uid: string, index: number): string {
  return `${uid}-${index}`
}
export function uptimePatternFill(uid: string, status: string): string {
  return `url(#${uptimePatternId(uid, status)})`
}
export function uptimeCoverage(props: ChartPlotProps, summary: { known: number; total: number }): string {
  return `${props.labels.coverage}: ${formatChartCount(props, summary.known)} / ${formatChartCount(props, summary.total)}`
}

export function formatChartPercentage(props: ChartPlotProps, value: number): string {
  return new Intl.NumberFormat(props.chart.locale ?? "en", { style: "percent", maximumFractionDigits: 2 }).format(value / 100)
}
export function formatChartCount(props: ChartPlotProps, value: number): string {
  return new Intl.NumberFormat(props.chart.locale ?? "en", { maximumFractionDigits: 0 }).format(value)
}

export function uptimeSampleTitle(props: ChartPlotProps, sample: ChartUptimeSample): string {
  const value = sample.availability === null ? props.labels.missing : formatChartPercentage(props, sample.availability)
  return `${sample.label}: ${props.labels[sample.status]}, ${value}`
}

export function SoftFillDefs({ uid }: { uid: string }) {
  return createElement("defs", null, CHART_SOFT_COLORS.map((color, index) =>
    createElement("linearGradient", { key: color, id: `${uid}-soft-${index}`, x1: "0", y1: "0", x2: "0", y2: "1" },
      createElement("stop", { offset: "0%", stopColor: color }),
      createElement("stop", { offset: "100%", stopColor: SURFACE }))))
}
export function compositionClipId(uid: string): string { return `${uid}-composition` }
export function chartSoftFill(uid: string, index: number): string { return `url(#${uid}-soft-${index})` }

export function densityPatternId(uid: string, bucket: number): string { return `${uid}-density-${bucket}` }
export function densityFill(uid: string, bucket: number): string { return `url(#${densityPatternId(uid, bucket)})` }

export const UNOBSERVED_MARK = "-"
