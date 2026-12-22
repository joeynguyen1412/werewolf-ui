// Written by packages/svelte/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import { createElement } from "./h"
import { activityLevel, CALENDAR_CELL, CALENDAR_GAP, cohortBucket, placeActivity, uptimeSummary } from "./geometry"
import {
  ACTIVITY_RAMP,
  CELL_RADIUS,
  HATCH_CELL,
  bandFill,
  bandText,
  EDGE,
  HatchDefs,
  hatchFill,
  MARK_STYLE,
  UNOBSERVED_MARK,
  formatChartPercentage,
  CHART_COLORS,
  FOCUS,
  PlotSvg,
  SECONDARY,
  TICK_STYLE,
  pointerPosition,
  UPTIME_FILLS,
  uptimeCoverage,
  uptimeSampleTitle,
  inspectMark,
  isKeyboardActive
} from "./plot-shared"
import type { PointerEvent } from "./h"
import type { ChartActivityProps, ChartCohortProps, ChartPlotProps, ChartUptimeProps } from "./types"

type CohortPlotProps = ChartPlotProps & { chart: ChartCohortProps }
type UptimePlotProps = ChartPlotProps & { chart: ChartUptimeProps }
type ActivityPlotProps = ChartPlotProps & { chart: ChartActivityProps }
const STEP = CALENDAR_CELL + CALENDAR_GAP
const DEFAULT_THRESHOLDS = [20, 40, 60, 80]

// Five bands of series 1, light to dark: four tints and then the solid itself. Text on the first four is primary
// text; on the solid it is the series' own on-color. Unobserved cells are hatched with a border, like any empty track.
function DensityGlyph({ bucket, tile = false }: { bucket: number | null; levels?: number; uid?: string; tile?: boolean }) {
  return createElement(
    "svg",
    {
      "data-slot": "chart-density",
      "data-bucket": bucket ?? "missing",
      "aria-hidden": "true",
      width: tile ? "100%" : 16,
      height: tile ? "100%" : 12,
      className: tile ? "absolute inset-0" : "shrink-0",
      style: bucket === null ? { background: HATCH_CELL, border: `1px solid ${EDGE}`, borderRadius: CELL_RADIUS } : undefined
    },
    createElement(
      "rect",
      { width: "100%", height: "100%", style: MARK_STYLE, fill: bucket === null ? "none" : bandFill(bucket) }
    )
  )
}

function DensityLegend({ props }: { props: CohortPlotProps }) {
  const bounds = [0, ...(props.chart.thresholds ?? DEFAULT_THRESHOLDS), 100]
  const levels = bounds.length - 1
  return (
    createElement(
      "ul",
      {
        "data-slot": "chart-density-legend",
        className: "m-0 flex list-none flex-wrap gap-x-md gap-y-sm p-0 text-xs text-text-secondary tabular-nums"
      },
      bounds.slice(0, -1).map((bound, bucket) => (
        createElement(
          "li",
          { key: bucket, className: "flex items-center gap-xs" },
          createElement(DensityGlyph, { bucket, levels, uid: `${props.uid}legend${bucket}` }),
          createElement(
            "span",
            null,
            formatChartPercentage(props, bound),
            "–",
            formatChartPercentage(props, bounds[bucket + 1])
          )
        )
      )),
      createElement(
        "li",
        { className: "flex items-center gap-xs" },
        createElement(DensityGlyph, { bucket: null, levels, uid: `${props.uid}missing` }),
        createElement("span", null, props.labels.unobserved)
      )
    )
  )
}

// Matrix forms size to their rows; an explicit height caps them and scrolls.
const fitted = (props: ChartPlotProps) => props.chart.height === undefined ? undefined : { maxHeight: props.height }

export function CohortPlot(props: CohortPlotProps) {
  const levels = (props.chart.thresholds ?? DEFAULT_THRESHOLDS).length + 1
  return (
    createElement(
      "div",
      { className: "flex flex-col gap-md overflow-auto", style: fitted(props) },
      createElement(
        "div",
        { className: "min-h-0 shrink-0 overflow-x-auto" },
        createElement(
          "table",
          {
            "data-slot": "chart-cohort",
            className: "w-full table-fixed border-separate [border-spacing:var(--spacing-xs)] text-xs",
            style: { minWidth: 112 + props.chart.columns.length * 72 }
          },
          createElement("caption", { className: "sr-only" }, props.chart.label),
          createElement(
            "thead",
            null,
            createElement(
              "tr",
              null,
              createElement(
                "th",
                { scope: "col", className: "w-28 p-sm text-left font-medium text-text-secondary" },
                props.labels.cohortSize
              ),
              props.chart.columns.map((column) => (
                createElement(
                  "th",
                  { key: column.id, scope: "col", className: "p-sm text-left font-medium text-text-secondary" },
                  column.label
                )
              ))
            )
          ),
          createElement(
            "tbody",
            null,
            props.chart.data.map((row, rowIndex) => (
              createElement(
                "tr",
                { key: row.id },
                createElement(
                  "th",
                  { scope: "row", className: "p-sm text-left font-medium text-text-primary" },
                  createElement("span", { className: "block truncate", title: row.label }, row.label),
                  createElement(
                    "span",
                    { className: "font-mono font-regular text-text-secondary tabular-nums" },
                    props.format(row.size, row.id)
                  )
                ),
                row.values.map((value, column) => (
                  createElement(
                    "td",
                    {
                      key: props.chart.columns[column].id,
                      "aria-label": value === null ? props.labels.unobserved : undefined,
                      ...inspectMark(props, rowIndex, column),
                      className: "min-w-18 p-0",
                      style: {
                      outline: isKeyboardActive(props, rowIndex, column) ? `2px solid ${FOCUS}` : undefined,
                      outlineOffset: -2
                    }
                    },
                    createElement(
                      "span",
                      { className: "relative flex min-h-10 items-center justify-center whitespace-nowrap p-sm" },
                      createElement(
                        DensityGlyph,
                        {
                          bucket: cohortBucket(value, props.chart.thresholds),
                          levels,
                          uid: `${props.uid}cell${rowIndex}x${column}`,
                          tile: true
                        }
                      ),
                      createElement(
                        "span",
                        {
                          className: "relative font-mono tabular-nums",
                          style: { color: bandText(cohortBucket(value, props.chart.thresholds)) }
                        },
                        value === null
                          ? UNOBSERVED_MARK
                          : formatChartPercentage(props, value)
                      )
                    )
                  )
                ))
              )
            ))
          )
        )
      ),
      createElement(DensityLegend, { props })
    )
  )
}

function UptimeRow({ props, index, strip }: { props: UptimePlotProps; index: number; strip: number }) {
  const row = props.chart.data[index]
  const summary = uptimeSummary(row.samples.map((sample) => sample.availability))
  const availability =
    summary.availability === null ? props.labels.missing : formatChartPercentage(props, summary.availability)
  const coverage = uptimeCoverage(props, summary)
  const interactive = props.chart.interactive ?? true
  // One row-wide target, 44px tall, picks the sample under the pointer; single cells are too small to touch.
  const inspect = (event: PointerEvent<SVGRectElement>) => {
    const point = pointerPosition(event, strip, CALENDAR_CELL)
    props.onInspect({ row: index, series: Math.max(0, Math.min(row.samples.length - 1, Math.floor(point.x / STEP))) })
  }
  return (
    createElement(
      "li",
      { className: "flex flex-col gap-sm" },
      createElement(
        "div",
        { className: "sticky left-0 flex flex-col gap-sm", style: { width: props.width } },
        createElement(
          "div",
          { className: "flex flex-wrap items-baseline justify-between gap-xs text-sm" },
          createElement("span", { className: "text-text-primary" }, row.label),
          createElement("span", { className: "font-mono text-text-primary tabular-nums" }, availability)
        ),
        createElement("div", { className: "font-mono text-xs text-text-secondary tabular-nums" }, coverage)
      ),
      createElement(
        PlotSvg,
        { width: strip, height: CALENDAR_CELL },
        index === 0 && createElement(HatchDefs, { uid: props.uid }),
        row.samples.map((sample, column) => (
          createElement(
            "rect",
            {
              key: sample.id,
              ...inspectMark(props, index, column),
              x: column * STEP,
              y: 0,
              width: CALENDAR_CELL,
              height: CALENDAR_CELL,
              style: MARK_STYLE,
              fill: sample.status === "unknown" ? hatchFill(props.uid) : UPTIME_FILLS[sample.status],
              stroke: isKeyboardActive(props, index, column) ? FOCUS : sample.status === "unknown" ? EDGE : "none",
              strokeWidth: isKeyboardActive(props, index, column) ? 2 : 1
            },
            createElement("title", null, uptimeSampleTitle(props, sample))
          )
        )),
        interactive && createElement(
          "rect",
          {
            "data-slot": "chart-interaction",
            x: 0,
            y: (CALENDAR_CELL - 44) / 2,
            width: strip,
            height: 44,
            fill: "none",
            pointerEvents: "all",
            onPointerMove: inspect,
            onPointerDown: inspect
          }
        )
      )
    )
  )
}

/** All rows share one horizontal scroller, so the same period lines up in every row. */
export function UptimePlot(props: UptimePlotProps) {
  const samples = Math.max(0, ...props.chart.data.map((row) => row.samples.length))
  const strip = Math.max(STEP, samples * STEP)
  const content = Math.max(props.width, strip)
  return (
    createElement(
      "div",
      { "data-slot": "chart-uptime-scroll", className: "overflow-auto", style: fitted(props) },
      createElement(
        "ul",
        { "data-slot": "chart-uptime", className: "m-0 flex list-none flex-col gap-lg p-0", style: { width: content } },
        props.chart.data.map((row, index) => (
          createElement(UptimeRow, { key: row.id, props, index, strip })
        ))
      )
    )
  )
}

const MONTH_ROW = 18
const WEEKDAY_LABEL = 36
const DAY_MS = 86_400_000

function utcFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat(locale ?? "en", { ...options, timeZone: "UTC" })
  } catch {
    return new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" })
  }
}

export function ActivityPlot(props: ActivityPlotProps) {
  const weekStartsOn = props.chart.weekStartsOn === 1 ? 1 : 0
  const placed = placeActivity(props.chart.data, weekStartsOn)
  const months = utcFormat(props.chart.locale, { month: "short" })
  const weekdays = utcFormat(props.chart.locale, { weekday: "short" })
  const monthMarks: { week: number; text: string }[] = []
  let previousMonth = ""
  for (let week = 0; week < placed.weeks; week++) {
    const time = placed.origin + week * 7 * DAY_MS
    const date = new Date(time)
    const key = String(date.getUTCFullYear()) + String(date.getUTCMonth())
    if (key === previousMonth) continue
    monthMarks.push({ week, text: months.format(time) })
    previousMonth = key
  }
  const visibleMonths = monthMarks.filter((mark, index) => {
    const next = monthMarks[index + 1]
    return !next || next.week - mark.week >= 2
  })
  const gridWidth = Math.max(STEP, placed.weeks * STEP)
  const height = MONTH_ROW + 7 * STEP
  const interactive = props.chart.interactive ?? true
  const inspect = (event: PointerEvent<SVGRectElement>) => {
    const point = pointerPosition(event, gridWidth, height)
    const week = Math.floor(point.x / STEP)
    const weekday = Math.floor((point.y - MONTH_ROW) / STEP)
    props.onInspect(placed.cells[weekday]?.[week] ? { row: weekday, series: week } : null)
  }
  return (
    createElement(
      "div",
      {
        "data-slot": "chart-activity",
        className: "flex min-w-0 flex-col gap-sm rounded-container border border-border p-md"
      },
      createElement(
        "div",
        { className: "flex min-w-0 items-start" },
        createElement(
          PlotSvg,
          { width: WEEKDAY_LABEL, height },
          placed.cells.map((_, weekday) => {
            const time = placed.origin + weekday * DAY_MS
            if (![1, 3, 5].includes(new Date(time).getUTCDay())) return null
            return createElement(
              "text",
              {
                key: weekday,
                x: WEEKDAY_LABEL - 8,
                y: MONTH_ROW + weekday * STEP + CALENDAR_CELL / 2,
                textAnchor: "end",
                dominantBaseline: "central",
                fill: SECONDARY,
                style: TICK_STYLE
              },
              weekdays.format(time)
            )
          })
        ),
        createElement(
          "div",
          { "data-slot": "chart-activity-scroll", className: "min-w-0 flex-1 overflow-auto", style: fitted(props) },
          createElement(
            PlotSvg,
            { width: gridWidth, height },
            createElement(HatchDefs, { uid: props.uid }),
            visibleMonths.map((mark) => (
              createElement(
                "text",
                { key: mark.week, x: mark.week * STEP, y: 12, fill: SECONDARY, style: TICK_STYLE },
                mark.text
              )
            )),
            placed.cells.map((row, weekday) => (
              createElement(
                "g",
                { key: weekday },
                row.map((cell, week) => {
                  const level = cell ? activityLevel(cell.value, placed.maximum) : null
                  const x = week * STEP
                  const y = MONTH_ROW + weekday * STEP
                  if (!cell) return createElement(
                    "rect",
                    {
                      key: week,
                      x,
                      y,
                      width: CALENDAR_CELL,
                      height: CALENDAR_CELL,
                      style: MARK_STYLE,
                      fill: ACTIVITY_RAMP[0]
                    }
                  )
                  return (
                    createElement(
                      "rect",
                      {
                        key: cell.id,
                        ...inspectMark(props, weekday, week),
                        "data-level": level ?? "missing",
                        x,
                        y,
                        width: CALENDAR_CELL,
                        height: CALENDAR_CELL,
                        style: MARK_STYLE,
                        fill: level === null ? hatchFill(props.uid) : ACTIVITY_RAMP[level],
                        stroke: isKeyboardActive(props, weekday, week) ? FOCUS : level === null ? EDGE : "none",
                        strokeWidth: isKeyboardActive(props, weekday, week) ? 2 : 1
                      },
                      createElement("title", null, cell.label)
                    )
                  )
                })
              )
            )),
            interactive && createElement(
              "rect",
              {
                "data-slot": "chart-interaction",
                x: 0,
                y: MONTH_ROW,
                width: gridWidth,
                height: 7 * STEP,
                fill: "none",
                pointerEvents: "all",
                onPointerMove: inspect,
                onPointerDown: inspect
              }
            )
          )
        )
      ),
      createElement(
        "div",
        {
          "data-slot": "chart-activity-legend",
          className: "flex items-center justify-end gap-xs text-xs text-text-secondary"
        },
        createElement("span", null, props.labels.less),
        [0, 1, 2, 3, 4].map((level) => (
          createElement(
            "svg",
            { key: level, width: CALENDAR_CELL, height: CALENDAR_CELL, "aria-hidden": "true" },
            createElement(
              "rect",
              { width: CALENDAR_CELL, height: CALENDAR_CELL, style: MARK_STYLE, fill: ACTIVITY_RAMP[level] }
            )
          )
        )),
        createElement("span", null, props.labels.more)
      )
    )
  )
}
