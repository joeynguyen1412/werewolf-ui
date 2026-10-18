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
import type { ChartPlotProps, ChartTimelineProps } from "./types"
type TimelinePlotProps = ChartPlotProps & {
  chart: ChartTimelineProps
}
const RANGE_COLORS = {
  neutral: "var(--color-background-gray)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)"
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
  // Solid ranges with no outline; status reads from the text under each label, the legend and the data table.
  const focused = isKeyboardActive(props, row, 0)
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
    createElement("line", { x1: start, y1: y, x2: end, y2: y, stroke: GRID, strokeDasharray: "2 4" }),
    from === to
      ? createElement("path", {
          d: `M ${from} ${y - 6} L ${from + 5} ${y} L ${from} ${y + 6} L ${from - 5} ${y} Z`,
          fill: entry.status ? RANGE_COLORS[entry.status] : "var(--color-chart-1)",
          stroke: focused ? FOCUS : "none",
          strokeWidth: 2
        })
      : createElement("rect", {
          x: from,
          y: y - 8,
          width: to - from,
          height: 16,
          style: MARK_STYLE,
          fill: entry.status ? RANGE_COLORS[entry.status] : "var(--color-chart-1)",
          stroke: focused ? FOCUS : "none",
          strokeWidth: focused ? 2 : undefined
        }),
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
          createElement("line", { x1: x, x2: x, y1: 22, y2: contentHeight - 26, stroke: GRID, strokeDasharray: index === 0 ? undefined : "2 4" }),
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
            strokeWidth: 1.5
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
