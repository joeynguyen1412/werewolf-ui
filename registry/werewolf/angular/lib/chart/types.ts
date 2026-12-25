// Written by packages/angular/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import type { ChartNode } from "./h"

export type ChartSeries = { id: string; label: string; comparison?: boolean }
export type ChartRow = { id: string; label: string; x?: number; values: Record<string, number | null> }
export type ChartItem = { id: string; label: string; value: number; role?: "series" | "other" }
export type ChartRange = { id: string; label: string; start: number; end: number; status?: "neutral" | "success" | "warning" | "danger"; statusLabel?: string }
export type ChartCohortRow = { id: string; label: string; size: number; values: Array<number | null> }
export type ChartUptimeSample = { id: string; label: string; status: "success" | "warning" | "danger" | "unknown"; availability: number | null }
export type ChartUptimeRow = { id: string; label: string; samples: ChartUptimeSample[] }
export type ChartActivityDay = { id: string; label: string; date: string; value: number | null }
export type ChartActive = { row: number; series: number }
export type ChartLabels = {
  viewData: string; hideData: string; loading: string; empty: string; missing: string; unobserved: string
  invalid: string; noSeries: string; zeroTotal: string; value: string; total: string; cohortSize: string
  conversion: string; share: string; coverage: string; success: string; warning: string; danger: string; unknown: string; neutral: string
  start: string; end: string; status: string; point: string; less: string; more: string
}
export type ChartFormatter = (value: number, id: string) => string
export type ChartBase = { "aria-describedby"?: string;
  label: string; description?: string; height?: number; legend?: boolean; interactive?: boolean; pending?: boolean
  table?: "toggle" | "visible" | "hidden"; emptyAction?: ChartNode; locale?: string; labels?: Partial<ChartLabels>; formatValue?: ChartFormatter
}
export type ChartCartesianBase = ChartBase & {
  data: ChartRow[]; series: ChartSeries[]; xScale?: "category" | "linear" | "time"
  formatX?: (value: number) => string; domain?: [number, number]; axes?: boolean; grid?: boolean
  benchmark?: { value: number; label?: string }
  hiddenSeries?: string[]; defaultHiddenSeries?: string[]; onHiddenSeriesChange?: (ids: string[]) => void
}
export type ChartCartesianProps = ChartCartesianBase & (
  { type: "line" } | { type: "area"; stack?: "none" | "normal" } |
  { type: "bar"; orientation?: "vertical" | "horizontal"; layout?: "grouped" | "stacked" | "percentage"; compact?: boolean } |
  { type: "sparkline"; markers?: "end" | "extremes" }
)
export type ChartPartsProps = ChartBase & { type: "composition" | "donut" | "funnel"; data: ChartItem[]; orientation?: "vertical" | "horizontal" }
export type ChartTimelineProps = ChartBase & { type: "timeline"; data: ChartRange[]; range: [number, number]; marker?: { value: number; label: string }; formatX?: (value: number) => string }
export type ChartCohortProps = ChartBase & { type: "cohort"; data: ChartCohortRow[]; columns: Array<{ id: string; label: string }>; thresholds?: [number, number, number, number] }
export type ChartUptimeProps = ChartBase & { type: "uptime"; data: ChartUptimeRow[] }
export type ChartActivityProps = ChartBase & { type: "activity"; data: ChartActivityDay[]; weekStartsOn?: 0 | 1 }
export type ChartProps = ChartCartesianProps | ChartPartsProps | ChartTimelineProps | ChartCohortProps | ChartUptimeProps | ChartActivityProps
export type ChartPlotProps = {
  chart: ChartProps; width: number; height: number; uid: string; hidden: ReadonlySet<string>
  active: ChartActive | null; keyboard?: boolean; onInspect: (active: ChartActive | null) => void; format: ChartFormatter; labels: ChartLabels
}
