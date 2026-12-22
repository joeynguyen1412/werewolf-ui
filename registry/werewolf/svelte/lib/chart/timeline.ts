// Written by packages/svelte/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import { createElement } from "./h"
import { timelineStatus } from "./model"
import { domainMidpoint, timelinePosition } from "./geometry"
import {
  ACCENT,
  HatchDefs,
  STRONG,
  ValuePill,
  hatchFill,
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
// State reads from the fill, never from a hue: done is gray, in progress is accent up to the marker and hatched after
// it, planned is hatched with a dashed edge. Without a marker nothing has a "now", so every range reads as done.
type RangeState = "done" | "progress" | "planned"
function rangeState(props: TimelinePlotProps, start: number, end: number): RangeState {
  const now = props.chart.marker?.value
  if (now === undefined) return "done"
  if (end <= now) return "done"
  if (start >= now) return "planned"
  return "progress"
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
  const focused = isKeyboardActive(props, row, 0)
  const state = rangeState(props, entry.start, entry.end)
  const now = props.chart.marker ? timelinePosition(props.chart.marker.value, props.chart.range, [start, end]) : null
  const focus = focused ? { stroke: FOCUS, strokeWidth: 2 } : undefined
  const mark = () => {
    if (from === to) return createElement("path", {
      d: `M ${from} ${y - 6} L ${from + 5} ${y} L ${from} ${y + 6} L ${from - 5} ${y} Z`,
      fill: state === "planned" ? hatchFill(props.uid) : state === "progress" ? ACCENT : STRONG,
      stroke: focused ? FOCUS : state === "done" ? "none" : state === "progress" ? ACCENT : STRONG,
      strokeWidth: focused ? 2 : 1,
      strokeDasharray: state === "planned" && !focused ? "3 3" : undefined
    })
    const rect = { x: from, y: y - 8, width: to - from, height: 16, rx: 8, ry: 8 }
    if (state === "done") return createElement("rect", { ...rect, fill: STRONG, ...focus })
    if (state === "planned") return createElement("rect", { ...rect, fill: hatchFill(props.uid), stroke: focused ? FOCUS : STRONG, strokeWidth: focused ? 2 : 1, strokeDasharray: focused ? undefined : "3 3" })
    const split = Math.min(to, Math.max(from, now ?? from))
    return createElement(
      "g",
      null,
      createElement("clipPath", { id: `${props.uid}-tl-${row}` }, createElement("rect", { x: from, y: y - 9, width: Math.max(0, split - from), height: 18 })),
      createElement("rect", { ...rect, fill: hatchFill(props.uid), stroke: focused ? FOCUS : ACCENT, strokeWidth: focused ? 2 : 1 }),
      createElement("rect", { ...rect, fill: ACCENT, clipPath: `url(#${props.uid}-tl-${row})`, "data-slot": "chart-timeline-progress" })
    )
  }
  return createElement(
    "g",
    { ...inspectMark(props, row, 0), "data-state": state },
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
    mark(),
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
      createElement(HatchDefs, { uid: props.uid }),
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
            stroke: ACCENT,
            strokeWidth: 1.5
          }),
          createElement(ValuePill, {
            x: marker,
            y: 10,
            anchor: marker > width / 2 ? "end" : "start",
            text: shortLabel(chart.marker.label, width / 2),
            selected: true
          })
        )
    )
  )
}
