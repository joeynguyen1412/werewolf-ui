// Written by packages/angular/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import type { ChartActive, ChartProps } from "@/registry/werewolf/angular/lib/chart/types"
import { chartFormatter } from "@/registry/werewolf/angular/lib/chart/model"

const NAVIGATION_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"])
export const isChartNavigationKey = (key: string) => NAVIGATION_KEYS.has(key)
export function chartContext(chart: ChartProps): string | undefined {
  const format = chartFormatter(chart)
  if (chart.type === "timeline" && chart.marker) return `${chart.marker.label}: ${chart.formatX?.(chart.marker.value) ?? format(chart.marker.value, "marker")}`
  if (chart.type === "bar" && chart.compact && chart.domain) return `${format(chart.domain[0], "domain")} – ${format(chart.domain[1], "domain")}`
  return undefined
}

export function chartDescriptionIds(chart: ChartProps, uid: string, context?: string): string | undefined {
  return [chart["aria-describedby"], chart.description ? `${uid}description` : undefined, context ? `${uid}context` : undefined].filter(Boolean).join(" ") || undefined
}

export function revealChartInspection(surface: HTMLElement | null, active: ChartActive) {
  const marks = surface?.querySelectorAll<HTMLElement | SVGElement>("[data-row][data-series]")
  const mark = marks && [...marks].find(element => element.getAttribute("data-row") === String(active.row) && element.getAttribute("data-series") === String(active.series))
  mark?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
}
const clamp = (value: number, count: number) => Math.max(0, Math.min(value, Math.max(0, count - 1)))

type MoveOptions = { chart: ChartProps; current: ChartActive; key: string; rows: number; columns: number; visible: number[] }
export function moveChartInspection({ chart, current, key, rows, columns, visible }: MoveOptions): ChartActive {
  const matrix = chart.type === "cohort" || chart.type === "uptime" || chart.type === "activity"
  let { row, series } = current
  if (key === "Home") return { row: 0, series: matrix ? 0 : (visible[0] ?? 0) }
  if (key === "End") return { row: Math.max(0, rows - 1), series: matrix ? Math.max(0, columns - 1) : series }
  if (matrix) {
    if (key === "ArrowLeft") series--
    if (key === "ArrowRight") series++
    if (key === "ArrowUp") row--
    if (key === "ArrowDown") row++
  } else if (visible.length > 0) {
    // Arrows follow the screen: rows run down the page in horizontal bars, so Up and Down move between them.
    const horizontal = chart.type === "bar" && chart.orientation === "horizontal"
    const previousRow = horizontal ? "ArrowUp" : "ArrowLeft"
    const nextRow = horizontal ? "ArrowDown" : "ArrowRight"
    const previousSeries = horizontal ? "ArrowLeft" : "ArrowUp"
    const nextSeries = horizontal ? "ArrowRight" : "ArrowDown"
    if (key === previousRow) row--
    if (key === nextRow) row++
    if (key === previousSeries) series = visible[clamp(visible.indexOf(series) - 1, visible.length)]
    if (key === nextSeries) series = visible[clamp(visible.indexOf(series) + 1, visible.length)]
  } else {
    if (key === "ArrowLeft" || key === "ArrowUp") row--
    if (key === "ArrowRight" || key === "ArrowDown") row++
  }
  return { row: clamp(row, rows), series: clamp(series, columns) }
}

/** Position inspection beside the mark and keep the floating card inside its surface. */
export function chartTooltipPosition(surface: HTMLElement | null, tooltip: HTMLElement | null, active: ChartActive | null, pointer?: { x: number; y: number } | null) {
  if (!surface || !tooltip || !active) return { left: 12, top: 12 }
  const mark = surface.querySelector<SVGGraphicsElement>(`[data-slot="chart-mark"][data-row="${active.row}"][data-series="${active.series}"]`)
  if (!mark && !pointer) return { left: 12, top: 12 }
  const bounds = surface.getBoundingClientRect()
  const point = mark?.getBoundingClientRect()
  const card = tooltip.getBoundingClientRect()
  const x = pointer?.x ?? (point ? point.left - bounds.left + point.width / 2 : 0)
  const y = pointer?.y ?? (point ? point.top - bounds.top + point.height / 2 : 0)
  const desiredLeft = x + 16 + card.width <= bounds.width ? x + 16 : x - card.width - 16
  return {
    left: Math.max(0, Math.min(desiredLeft, bounds.width - card.width)),
    top: Math.max(0, Math.min(y - card.height / 2, bounds.height - card.height))
  }
}

export function isChartInspectionTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[data-slot="chart-mark"], [data-slot="chart-interaction"]') !== null
}
