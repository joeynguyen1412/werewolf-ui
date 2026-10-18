import { createElement } from "react"
import { timelineStatus } from "./model"
import { domainMidpoint, timelinePosition } from "./geometry"
import {
  BOUNDARY,
  MARK_STYLE,
  TEXT,
  LABEL_STYLE,
  FOCUS,
  GRID,
  PlotSvg,
  SECONDARY,
  TICK_STYLE,
  inspectMark,
  isKeyboardActive,
  shortLabel,
  LABEL_CHARACTER
} from "./plot-shared"
import type { ChartPlotProps, ChartRange, ChartTimelineProps } from "./types"
type TimelinePlotProps = ChartPlotProps & {
  chart: ChartTimelineProps
}
const RANGE_COLORS = {
  neutral: "var(--color-background-gray)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)"
}
const RANGE_DASHES = { neutral: "2 3", success: undefined, warning: "5 3", danger: "1 3" }
function StatusCue({ status, x, y }: { status: ChartRange["status"]; x: number; y: number }) {
  if (status === "danger")
    return createElement("path", {
      d: `M ${x - 3} ${y - 3} L ${x + 3} ${y + 3} M ${x + 3} ${y - 3} L ${x - 3} ${y + 3}`,
      stroke: BOUNDARY,
      strokeWidth: 2
    })
  if (status === "warning")
    return createElement("path", {
      d: `M ${x} ${y - 4} L ${x + 4} ${y + 3} H ${x - 4} Z`,
      fill: "none",
      stroke: BOUNDARY
    })
  return createElement("circle", {
    cx: x,
    cy: y,
    r: 3,
    fill: "none",
    stroke: BOUNDARY,
    strokeDasharray: status === "neutral" ? "1 2" : undefined
  })
}
function TimelineRow({
  props,
  row,
  y,
  start,
  end
}: {
  props: TimelinePlotProps
  row: number
  y: number
  start: number
  end: number
}) {
  const entry = props.chart.data[row]
  const from = timelinePosition(entry.start, props.chart.range, [start, end]) ?? start
  const to = timelinePosition(entry.end, props.chart.range, [start, end]) ?? end
  const status = timelineStatus(props.chart, row, props.labels)
  const stroke = isKeyboardActive(props, row, 0) ? FOCUS : BOUNDARY
  return createElement(
    "g",
    { ...inspectMark(props, row, 0) },
    createElement(
      "text",
      { x: 0, y: y - 2, fill: TEXT, style: LABEL_STYLE },
      createElement("title", null, entry.label),
      shortLabel(entry.label, start - 18, LABEL_CHARACTER)
    ),
    createElement(
      "text",
      { x: 0, y: y + 15, fill: SECONDARY, style: TICK_STYLE },
      shortLabel(status, start - 18)
    ),
    createElement("line", { x1: start, y1: y, x2: end, y2: y, stroke: GRID }),
    from === to
      ? createElement("path", {
          d: `M ${from} ${y - 6} L ${from + 5} ${y} L ${from} ${y + 6} L ${from - 5} ${y} Z`,
          fill: entry.status ? RANGE_COLORS[entry.status] : "var(--color-chart-1)",
          stroke: stroke,
          strokeWidth: 2
        })
      : createElement("rect", {
          x: from,
          y: y - 10,
          width: to - from,
          height: 20,
          style: MARK_STYLE,
          fill: entry.status ? RANGE_COLORS[entry.status] : "var(--color-chart-1)",
          stroke: stroke,
          strokeWidth: isKeyboardActive(props, row, 0) ? 3 : 1,
          strokeDasharray: entry.status ? RANGE_DASHES[entry.status] : undefined
        }),
    createElement(StatusCue, { status: entry.status, x: start - 12, y: y + 10 }),
    createElement("rect", {
      x: start,
      y: y - 27,
      width: end - start,
      height: 36,
      fill: "none",
      pointerEvents: "all"
    })
  )
}
export function TimelinePlot(props: TimelinePlotProps) {
  const { chart, width, height } = props
  const start = Math.min(136, Math.floor(width * 0.32))
  const end = Math.max(start + 1, width - 12)
  const rowHeight = 48
  // Rows set the height unless the caller fixes one; then extra rows scroll inside it.
  const rows = chart.data.length * rowHeight + 60
  const contentHeight = chart.height === undefined ? rows : Math.max(height, rows)
  const marker = chart.marker ? timelinePosition(chart.marker.value, chart.range, [start, end]) : null
  const tickLabel = (value: number) => chart.formatX?.(value) ?? props.format(value, "range")
  return createElement(
    "div",
    { className: "overflow-auto", style: chart.height === undefined ? undefined : { height } },
    createElement(
      PlotSvg,
      { width: width, height: contentHeight },
      [chart.range[0], domainMidpoint(chart.range), chart.range[1]].map((value, index) => {
        const x = timelinePosition(value, chart.range, [start, end]) ?? start
        return createElement(
          "g",
          { key: value },
          createElement("line", { x1: x, x2: x, y1: 22, y2: contentHeight - 26, stroke: GRID }),
          createElement(
            "text",
            {
              x: x,
              y: contentHeight - 8,
              fill: SECONDARY,
              style: TICK_STYLE,
              textAnchor: index === 0 ? "start" : index === 2 ? "end" : "middle"
            },
            shortLabel(tickLabel(value), (end - start) / 3)
          )
        )
      }),
      chart.data.map((entry, row) =>
        createElement(TimelineRow, {
          key: entry.id,
          props: props,
          row: row,
          y: row * rowHeight + 52,
          start: start,
          end: end
        })
      ),
      marker !== null &&
        chart.marker &&
        createElement(
          "g",
          { pointerEvents: "none" },
          createElement("line", {
            "data-slot": "chart-timeline-marker",
            x1: marker,
            x2: marker,
            y1: 22,
            y2: contentHeight - 26,
            stroke: BOUNDARY,
            strokeDasharray: "4 3",
            strokeWidth: 2
          }),
          createElement(
            "text",
            {
              x: marker,
              y: 14,
              textAnchor: marker > width / 2 ? "end" : "start",
              style: TICK_STYLE,
              fill: SECONDARY
            },
            shortLabel(chart.marker.label, width / 2)
          )
        )
    )
  )
}
