import type { HTMLAttributes } from "vue"

import { HATCH_AREA_STYLE } from "@/registry/werewolf/vue/lib/chart/plot-shared"
import type {
  ChartActivityDay,
  ChartCohortRow,
  ChartFormatter,
  ChartItem,
  ChartLabels,
  ChartProps as ChartConfig,
  ChartRange,
  ChartRow,
  ChartSeries,
  ChartUptimeRow,
  ChartUptimeSample,
} from "@/registry/werewolf/vue/lib/chart/types"

export { default as Chart } from "./Chart.vue"
export type {
  ChartConfig,
  ChartSeries,
  ChartRow,
  ChartItem,
  ChartRange,
  ChartCohortRow,
  ChartUptimeRow,
  ChartUptimeSample,
  ChartActivityDay,
  ChartLabels,
}

export const DEFAULT_WIDTH = 320
const DEFAULT_HEIGHT = 256
const SPARKLINE_HEIGHT = 48
const COMPACT_HEIGHT = 32

// An empty plot is the same hatch as an empty track, over the whole plot area, with its message and action on top.
export const hatchedAreaClassName = "flex items-center justify-center rounded-container border border-border bg-background-raised"
export const hatchedAreaStyle = HATCH_AREA_STYLE
export const rootClassName = "flex w-full min-w-0 flex-col gap-md font-sans text-sm text-text-primary"
export const plotClassName = "relative min-w-0 transition-opacity duration-medium ease-standard motion-reduce:transition-none data-pending:opacity-pending"
export const surfaceClassName = "relative min-w-0 rounded-inner outline-hidden focus-visible:focus-ring"
export const tooltipClassName = "pointer-events-none absolute left-0 top-0 z-tooltip w-max max-w-full wrap-anywhere rounded-container border border-transparent bg-background-inverse px-md py-sm text-sm text-text-inverse shadow-med starting:opacity-0 transition-opacity duration-fast ease-enter"

/**
 * The props of every chart form in one list: `type` picks the form, and each form reads the props it documents. The
 * React Chart takes the same names; `hiddenSeries` is `v-model:hiddenSeries`, and `emptyAction` is a slot.
 */
export type ChartProps = {
  type: ChartConfig["type"]
  label: string
  data: ChartRow[] | ChartItem[] | ChartRange[] | ChartCohortRow[] | ChartUptimeRow[] | ChartActivityDay[]
  series?: ChartSeries[]
  description?: string
  height?: number
  legend?: boolean
  interactive?: boolean
  pending?: boolean
  table?: "toggle" | "visible" | "hidden"
  locale?: string
  labels?: Partial<ChartLabels>
  formatValue?: ChartFormatter
  xScale?: "category" | "linear" | "time"
  formatX?: (value: number) => string
  domain?: [number, number]
  axes?: boolean
  grid?: boolean
  benchmark?: { value: number; label?: string }
  defaultHiddenSeries?: string[]
  stack?: "none" | "normal"
  orientation?: "vertical" | "horizontal"
  layout?: "grouped" | "stacked" | "percentage"
  compact?: boolean
  markers?: "end" | "extremes"
  range?: [number, number]
  marker?: { value: number; label: string }
  columns?: Array<{ id: string; label: string }>
  thresholds?: [number, number, number, number]
  weekStartsOn?: 0 | 1
  class?: HTMLAttributes["class"]
}

export function chartHeight(chart: ChartConfig) {
  if (chart.height !== undefined) return chart.height
  if (chart.type === "sparkline") return SPARKLINE_HEIGHT
  if (chart.type === "bar" && chart.compact) return COMPACT_HEIGHT
  return DEFAULT_HEIGHT
}
