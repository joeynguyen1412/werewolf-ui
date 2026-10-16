import { createElement, Fragment } from "react"
import type { PointerEvent } from "react"
import {
  linePath,
  chartTicks,
  lineSegments,
  normalizedShares,
  scaleLinear,
  stackValues,
  valueDomain,
  type ChartDomain,
  type ChartPoint,
  type ChartStack
} from "./geometry"
import {
  BOUNDARY,
  MARK_STYLE,
  SoftFillDefs,
  chartSoftFill,
  formatChartPercentage,
  CHART_COLORS,
  FOCUS,
  GRID,
  PatternDefs,
  PlotSvg,
  SECONDARY,
  TICK_STYLE,
  inspectMark,
  isActive,
  isKeyboardActive,
  pointerPosition,
  seriesDash,
  seriesFill,
  shortLabel
} from "./plot-shared"
import type { ChartCartesianProps, ChartPlotProps } from "./types"
type CartesianPlotProps = ChartPlotProps & {
  chart: ChartCartesianProps
}
type VisibleSeries = {
  id: string
  label: string
  comparison?: boolean
  index: number
}
type CartesianLayout = {
  left: number
  right: number
  top: number
  bottom: number
  axes: boolean
  grid: boolean
  horizontal: boolean
  domain: ChartDomain
  positions: number[]
  series: VisibleSeries[]
  stacks: Array<Array<ChartStack | null>>
}
const MARKER_RADIUS = 3
function rowStacks(chart: ChartCartesianProps, series: VisibleSeries[]) {
  return chart.data.map((row) => {
    const values = series.map((item) =>
      Object.hasOwn(row.values, item.id) ? (row.values[item.id] ?? null) : null
    )
    if (chart.type === "area" && chart.stack === "normal" && values.includes(null))
      return values.map(() => null)
    const normalized =
      chart.type === "bar" && chart.layout === "percentage" ? normalizedShares(values) : values
    if (
      (chart.type === "bar" && chart.layout !== "grouped" && chart.layout !== undefined) ||
      (chart.type === "area" && chart.stack === "normal")
    )
      return stackValues(normalized)
    return normalized.map((value) => (value === null ? null : { start: 0, end: value }))
  })
}
function categoryPositions(chart: ChartCartesianProps, start: number, end: number): number[] {
  const count = chart.data.length
  if (chart.xScale && chart.xScale !== "category") {
    const first = chart.data[0]?.x ?? 0
    const last = chart.data[count - 1]?.x ?? first
    const inset = chart.type === "bar" ? (end - start) / Math.max(1, count) / 2 : 0
    return chart.data.map((row) => scaleLinear(row.x ?? first, [first, last], [start + inset, end - inset]))
  }
  if (chart.type === "bar")
    return chart.data.map((_, index) => start + ((index + 0.5) * (end - start)) / Math.max(1, count))
  return chart.data.map((_, index) =>
    count <= 1 ? (start + end) / 2 : scaleLinear(index, [0, count - 1], [start, end])
  )
}
function layoutCartesian(props: CartesianPlotProps): CartesianLayout {
  const { chart, width, height, hidden } = props
  const compact = chart.type === "sparkline" || (chart.type === "bar" && chart.compact === true)
  const axes = !compact && chart.axes !== false && width >= 160 && height >= 100
  const horizontal = chart.type === "bar" && chart.orientation === "horizontal"
  const left = axes ? Math.min(horizontal ? 88 : 56, width * 0.3) : 5
  const right = Math.max(left + 1, width - (axes ? 20 : 5))
  const top = axes ? 14 : 5
  const bottom = Math.max(top + 1, height - (axes ? 30 : 5))
  const series = chart.series.flatMap((item, index) => (hidden.has(item.id) ? [] : [{ ...item, index }]))
  const stacks = rowStacks(chart, series)
  const values = stacks.flatMap((row) => row.flatMap((segment) => (segment ? [segment.end] : [])))
  const domain =
    chart.domain ??
    (chart.type === "bar" && chart.layout === "percentage"
      ? [0, 100]
      : valueDomain(values, chart.type === "bar" || chart.type === "area"))
  return {
    left,
    right,
    top,
    bottom,
    axes,
    horizontal,
    grid: !compact && (chart.grid ?? axes),
    domain,
    positions: categoryPositions(chart, horizontal ? top : left, horizontal ? bottom : right),
    series,
    stacks
  }
}
function valuePosition(value: number, layout: CartesianLayout): number {
  return scaleLinear(
    value,
    layout.domain,
    layout.horizontal ? [layout.left, layout.right] : [layout.bottom, layout.top]
  )
}
function categoryLabel(props: CartesianPlotProps, row: number): string {
  const datum = props.chart.data[row]
  return props.chart.xScale && props.chart.xScale !== "category" && datum.x !== undefined
    ? (props.chart.formatX?.(datum.x) ?? String(datum.x))
    : datum.label
}
function CartesianAxes({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  const { left, right, top, bottom, domain, horizontal, axes, grid } = layout
  const ticks = chartTicks(domain)
  const maximumLabels = Math.max(
    2,
    Math.floor((horizontal ? bottom - top : right - left) / (horizontal ? 32 : 80))
  )
  const step = Math.max(1, Math.ceil((props.chart.data.length - 1) / Math.max(1, maximumLabels - 1)))
  return createElement(
    "g",
    null,
    ticks.map((tick, index) => {
      const position = valuePosition(tick, layout)
      return createElement(
        "g",
        { key: index },
        grid &&
          createElement("line", {
            x1: horizontal ? position : left,
            x2: horizontal ? position : right,
            y1: horizontal ? top : position,
            y2: horizontal ? bottom : position,
            stroke: GRID
          }),
        axes &&
          createElement(
            "text",
            {
              x: horizontal ? position : left - 6,
              y: horizontal ? bottom + 20 : position + 4,
              fill: SECONDARY,
              style: TICK_STYLE,
              textAnchor: horizontal
                ? index === 0
                  ? "start"
                  : index === ticks.length - 1
                    ? "end"
                    : "middle"
                : "end"
            },
            shortLabel(
              props.chart.type === "bar" && props.chart.layout === "percentage" ? formatChartPercentage(props, tick) : props.format(tick, layout.series[0]?.id ?? ""),
              horizontal ? (right - left) / 3 : left - 8
            )
          )
      )
    }),
    axes &&
      props.chart.data.map((row, index) => {
        if (index !== props.chart.data.length - 1 && index % step !== 0) return null
        const position = layout.positions[index]
        const label = categoryLabel(props, index)
        return createElement(
          "text",
          {
            key: row.id,
            x: horizontal ? left - 6 : position,
            y: horizontal ? position + 4 : bottom + 20,
            textAnchor: horizontal
              ? "end"
              : index === 0
                ? "start"
                : index === props.chart.data.length - 1
                  ? "end"
                  : "middle",
            style: TICK_STYLE,
            fill: SECONDARY
          },
          createElement("title", null, label),
          shortLabel(label, horizontal ? left - 8 : (right - left) / maximumLabels)
        )
      }),
    axes &&
      createElement("line", {
        x1: horizontal ? valuePosition(0, layout) : left,
        x2: horizontal ? valuePosition(0, layout) : right,
        y1: horizontal ? top : bottom,
        y2: bottom,
        stroke: BOUNDARY
      })
  )
}
function seriesPoints(
  layout: CartesianLayout,
  index: number,
  edge: "start" | "end"
): Array<ChartPoint | null> {
  return layout.stacks.map((row, rowIndex) => {
    const segment = row[index]
    return segment ? { x: layout.positions[rowIndex], y: valuePosition(segment[edge], layout) } : null
  })
}
function AreaFill({
  props,
  layout,
  index
}: {
  props: CartesianPlotProps
  layout: CartesianLayout
  index: number
}) {
  const top = seriesPoints(layout, index, "end")
  const bottom = seriesPoints(layout, index, "start")
  const paths: string[] = []
  let run: number[] = []
  const close = () => {
    if (!run.length) return
    const upper = run.flatMap((row) => (top[row] ? [top[row]] : []))
    const lower = [...run].reverse().flatMap((row) => (bottom[row] ? [bottom[row]] : []))
    paths.push(`${linePath([...upper, ...lower])} Z`)
    run = []
  }
  top.forEach((point, row) => {
    if (point) run.push(row)
    else close()
  })
  close()
  return createElement(
    Fragment,
    null,
    paths.map((path, part) =>
      createElement("path", {
        key: part,
        d: path,
        fill: props.chart.series.length > 4 ? seriesFill(props.uid, layout.series[index].index, true) : chartSoftFill(props.uid, layout.series[index].index)
      })
    )
  )
}
function LineSeries({
  props,
  layout,
  index
}: {
  props: CartesianPlotProps
  layout: CartesianLayout
  index: number
}) {
  const series = layout.series[index]
  const points = seriesPoints(layout, index, "end")
  const segments = lineSegments(points)
  const dash = seriesDash(series.index, series.comparison, props.chart.series.length > 4)
  return createElement(
    "g",
    { "data-chart-series": series.id },
    segments.map((segment, part) =>
      createElement(
        "g",
        { key: part },
        createElement("path", {
          d: linePath(segment), fill: "none", stroke: BOUNDARY, strokeWidth: 3,
          strokeLinejoin: "round", strokeLinecap: "round", strokeDasharray: dash
        }),
        createElement("path", {
          d: linePath(segment),
          fill: "none",
          stroke: CHART_COLORS[series.index],
          strokeWidth: 2,
          strokeLinejoin: "round",
          strokeLinecap: "round",
          strokeDasharray: dash
        })
      )
    ),
    points.map(
      (point, row) =>
        point &&
        createElement("circle", {
          key: row,
          ...inspectMark(props, row, series.index),
          cx: point.x,
          cy: point.y,
          r: (props.keyboard ? isActive(props, row, series.index) : props.active?.row === row) || (!points[row - 1] && !points[row + 1]) ? MARKER_RADIUS + 1 : 0,
          fill: CHART_COLORS[series.index],
          stroke: BOUNDARY,
          strokeWidth: 1
        })
    )
  )
}
function BarSeries({
  props,
  layout,
  index
}: {
  props: CartesianPlotProps
  layout: CartesianLayout
  index: number
}) {
  const series = layout.series[index]
  const grouped = props.chart.type === "bar" && (props.chart.layout ?? "grouped") === "grouped"
  let step = (layout.horizontal ? layout.bottom - layout.top : layout.right - layout.left) / Math.max(1, props.chart.data.length)
  if (props.chart.xScale && props.chart.xScale !== "category" && layout.positions.length > 1) {
    for (let row = 1; row < layout.positions.length; row++) step = Math.min(step, Math.abs(layout.positions[row] - layout.positions[row - 1]))
  }
  const band = step * 0.72
  const breadth = band / (grouped ? layout.series.length : 1)
  const gutter = grouped ? Math.min(1, breadth * 0.2) : 0
  return createElement(
    "g",
    { "data-chart-series": series.id },
    layout.stacks.map((row, rowIndex) => {
      const segment = row[index]
      if (!segment || segment.start === segment.end) return null
      const start = valuePosition(segment.start, layout)
      const end = valuePosition(segment.end, layout)
      const cross = layout.positions[rowIndex] - band / 2 + (grouped ? index * breadth : 0)
      return createElement("rect", {
        key: rowIndex,
        ...inspectMark(props, rowIndex, series.index),
        x: layout.horizontal ? Math.min(start, end) : cross,
        y: layout.horizontal ? cross : Math.min(start, end),
        width: layout.horizontal ? Math.abs(end - start) : Math.max(0, breadth - gutter),
        height: layout.horizontal ? Math.max(0, breadth - gutter) : Math.abs(end - start),
        fill: seriesFill(props.uid, series.index, props.chart.series.length > 4),
        style: grouped ? MARK_STYLE : undefined,
        clipPath: grouped ? undefined : `url(#${props.uid}-bar-${rowIndex})`,
        stroke: isKeyboardActive(props, rowIndex, series.index) ? FOCUS : BOUNDARY,
        strokeWidth: isKeyboardActive(props, rowIndex, series.index) ? 2 : 1
      })
    })
  )
}
function StackedBarClips({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  if (props.chart.type !== "bar" || (props.chart.layout ?? "grouped") === "grouped") return null
  let step = (layout.horizontal ? layout.bottom - layout.top : layout.right - layout.left) / Math.max(1, props.chart.data.length)
  if (props.chart.xScale && props.chart.xScale !== "category")
    for (let row = 1; row < layout.positions.length; row++) step = Math.min(step, Math.abs(layout.positions[row] - layout.positions[row - 1]))
  const band = step * 0.72
  return createElement("defs", null, layout.stacks.map((row, index) => {
    const values = row.flatMap(segment => segment ? [segment.start, segment.end] : [])
    const first = valuePosition(Math.min(0, ...values), layout)
    const last = valuePosition(Math.max(0, ...values), layout)
    return createElement("clipPath", { key: index, id: `${props.uid}-bar-${index}` },
      createElement("rect", { x: layout.horizontal ? Math.min(first, last) : layout.positions[index] - band / 2,
        y: layout.horizontal ? layout.positions[index] - band / 2 : Math.min(first, last),
        width: layout.horizontal ? Math.abs(last - first) : band,
        height: layout.horizontal ? band : Math.abs(last - first), style: MARK_STYLE }))
  }))
}
function nearestIndex(values: number[], position: number): number {
  return values.reduce(
    (best, value, index) => (Math.abs(value - position) < Math.abs(values[best] - position) ? index : best),
    0
  )
}
function CartesianInspection({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  const inspect = (event: PointerEvent<SVGRectElement>) => {
    if (props.chart.type === "bar") { props.onInspect(null); return }
    const point = pointerPosition(event, props.width, props.height)
    const row = nearestIndex(layout.positions, layout.horizontal ? point.y : point.x)
    const candidates = layout.series.flatMap((series, index) =>
      layout.stacks[row]?.[index]
        ? [{ series: series.index, position: valuePosition(layout.stacks[row][index]?.end ?? 0, layout) }]
        : []
    )
    const nearest = nearestIndex(
      candidates.map((candidate) => candidate.position),
      layout.horizontal ? point.x : point.y
    )
    props.onInspect({ row, series: candidates[nearest]?.series ?? layout.series[0]?.index ?? 0 })
  }
  if (!(props.chart.interactive ?? props.chart.type !== "sparkline")) return null
  return createElement("rect", {
    "data-slot": "chart-interaction",
    x: layout.left,
    y: layout.top,
    width: layout.right - layout.left,
    height: layout.bottom - layout.top,
    fill: "none",
    pointerEvents: "all",
    onPointerMove: inspect,
    onPointerDown: inspect
  })
}
function PercentageZeroLabels({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  if (props.chart.type !== "bar" || props.chart.layout !== "percentage") return null
  return createElement(
    Fragment,
    null,
    layout.stacks.map(
      (row, index) =>
        row.every((segment) => !segment || segment.start === segment.end) &&
        createElement(
          "text",
          {
            key: index,
            x: layout.horizontal ? layout.left + 4 : layout.positions[index],
            y: layout.horizontal ? layout.positions[index] + 4 : layout.bottom - 6,
            textAnchor: layout.horizontal ? "start" : "middle",
            style: TICK_STYLE,
            fill: SECONDARY
          },
          shortLabel(
            props.labels.zeroTotal,
            layout.horizontal
              ? layout.right - layout.left
              : (layout.right - layout.left) / props.chart.data.length
          )
        )
    )
  )
}
export function CartesianPlot(props: CartesianPlotProps) {
  const layout = layoutCartesian(props)
  return createElement(
    PlotSvg,
    { width: props.width, height: props.height },
    props.chart.series.length > 4 && createElement(PatternDefs, { uid: props.uid }),
    props.chart.type === "area" && createElement(SoftFillDefs, { uid: props.uid }),
    createElement(StackedBarClips, { props, layout }),
    createElement(
      "defs",
      null,
      createElement(
        "clipPath",
        { id: `${props.uid}-plot-clip` },
        createElement("rect", {
          x: layout.left - 4,
          y: layout.top - 4,
          width: layout.right - layout.left + 8,
          height: layout.bottom - layout.top + 8
        })
      )
    ),
    createElement(CartesianAxes, { props: props, layout: layout }),
    props.chart.type === "bar" && createElement(CartesianInspection, { props, layout }),
    createElement(
      "g",
      { clipPath: `url(#${props.uid}-plot-clip)` },
      props.chart.type === "area" && layout.series.map((series, index) => !series.comparison && createElement(AreaFill, { key: series.id, props, layout, index })),
      layout.series.map((series, index) =>
        props.chart.type === "bar"
          ? createElement(BarSeries, { key: series.id, props: props, layout: layout, index: index })
          : createElement(LineSeries, { key: series.id, props: props, layout: layout, index: index })
      )
    ),
    createElement(PercentageZeroLabels, { props: props, layout: layout }),
    props.active &&
      createElement("line", {
        x1: layout.horizontal ? layout.left : layout.positions[props.active.row],
        x2: layout.horizontal ? layout.right : layout.positions[props.active.row],
        y1: layout.horizontal ? layout.positions[props.active.row] : layout.top,
        y2: layout.horizontal ? layout.positions[props.active.row] : layout.bottom,
        stroke: BOUNDARY,
        strokeDasharray: "2 4",
        pointerEvents: "none"
      }),
    props.chart.type !== "bar" && createElement(CartesianInspection, { props: props, layout: layout })
  )
}
