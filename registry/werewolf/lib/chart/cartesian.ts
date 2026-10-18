import { createElement, Fragment } from "react"
import type { PointerEvent } from "react"
import {
  smoothPath,
  chartTicks,
  niceDomain,
  tickIntervals,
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
  formatChartPercentage,
  CHART_COLORS,
  GRID,
  PatternDefs,
  PlotSvg,
  SECONDARY,
  TICK_STYLE,
  inspectMark,
  isActive,
  pointerPosition,
  seriesDash,
  seriesFill,
  shortLabel
} from "./plot-shared"
import { chartAxisFormatter, chartXFormatter } from "./model"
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
  ticks: number[]
  tickLabels: string[]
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
  const top = axes ? 14 : 5
  const bottom = Math.max(top + 1, height - (axes ? 30 : 5))
  const series = chart.series.flatMap((item, index) => (hidden.has(item.id) ? [] : [{ ...item, index }]))
  const stacks = rowStacks(chart, series)
  const values = stacks.flatMap((row) => row.flatMap((segment) => (segment ? [segment.end] : [])))
  const percentage = chart.type === "bar" && chart.layout === "percentage"
  const categoryGutter = Math.min(88, width * 0.3)
  // Horizontal value labels sit side by side and need more room than stacked vertical ones.
  const intervals = horizontal
    ? tickIntervals(width - (axes ? 20 : 5) - (axes ? categoryGutter : 5), 80)
    : tickIntervals(bottom - top, 48)
  const derived = valueDomain(values, chart.type === "bar" || chart.type === "area")
  const domain = chart.domain ?? (percentage ? [0, 100] as ChartDomain : axes ? niceDomain(derived, intervals) : derived)
  const ticks = chartTicks(domain, intervals)
  const tickFormat = chart.formatValue ? props.format : chartAxisFormatter(chart)
  const tickLabels = ticks.map((tick) =>
    percentage ? formatChartPercentage(props, tick) : tickFormat(tick, series[0]?.id ?? "")
  )
  const valueGutter = Math.max(32, ...tickLabels.map((label) => label.length * 7 + 12))
  const left = axes ? (horizontal ? categoryGutter : Math.min(valueGutter, width * 0.3)) : 5
  const right = Math.max(left + 1, width - (axes ? 20 : 5))
  return {
    left,
    right,
    top,
    bottom,
    axes,
    horizontal,
    grid: !compact && (chart.grid ?? axes),
    domain,
    ticks,
    tickLabels,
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
    ? chartXFormatter(props.chart, props.format)(datum.x)
    : datum.label
}
function CartesianAxes({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  const { left, right, top, bottom, domain, horizontal, axes, grid, ticks, tickLabels } = layout
  // A category label needs one text line when rows stack, and a short word when columns sit side by side.
  const maximumLabels = Math.max(
    2,
    Math.floor((horizontal ? bottom - top : right - left) / (horizontal ? 20 : 80))
  )
  const count = props.chart.data.length
  const step = Math.max(1, Math.ceil((count - 1) / Math.max(1, maximumLabels - 1)))
  const shown = (index: number) => index === count - 1 || (index % step === 0 && index <= count - 1 - step)
  const bar = props.chart.type === "bar"
  const baseline = valuePosition(Math.min(Math.max(0, domain[0]), domain[1]), layout)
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
            stroke: GRID,
            strokeDasharray: tick === 0 ? undefined : "2 4"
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
            tickLabels[index]
          )
      )
    }),
    axes &&
      props.chart.data.map((row, index) => {
        if (!shown(index)) return null
        const position = layout.positions[index]
        const label = categoryLabel(props, index)
        return createElement(
          "text",
          {
            key: row.id,
            x: horizontal ? left - 6 : position,
            y: horizontal ? position + 4 : bottom + 20,
            textAnchor: horizontal || bar
              ? horizontal ? "end" : "middle"
              : index === 0
                ? "start"
                : index === count - 1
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
        x1: horizontal ? baseline : left,
        x2: horizontal ? baseline : right,
        y1: horizontal ? top : baseline,
        y2: horizontal ? bottom : baseline,
        // A signed domain needs a firm zero line; otherwise the baseline stays as quiet as the grid.
        stroke: domain[0] < 0 && domain[1] > 0 ? BOUNDARY : GRID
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
    paths.push(`${smoothPath(upper)} ${smoothPath(lower).replace(/^M/, "L")} Z`)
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
        fill: props.chart.series.length > 4 ? seriesFill(props.uid, layout.series[index].index, true) : `url(#${props.uid}-area-${layout.series[index].index})`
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
        { key: part, clipPath: `url(#${props.uid}-plot-clip)` },
        createElement("path", {
          d: smoothPath(segment),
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
        point && point.y >= layout.top && point.y <= layout.bottom &&
        createElement("circle", {
          key: row,
          ...inspectMark(props, row, series.index),
          cx: point.x,
          cy: point.y,
          r: (props.keyboard ? isActive(props, row, series.index) : props.active?.row === row) || (!points[row - 1] && !points[row + 1]) ? MARKER_RADIUS + 1 : 0,
          fill: CHART_COLORS[series.index],
          stroke: "var(--color-border-chart-marker)",
          strokeWidth: 2,
          className: "drop-shadow-low"
        })
    )
  )
}
// Bars stay slim: a group fills part of its category and never exceeds a readable maximum per bar.
const BAR_SHARE = 0.62
const BAR_MAX = 28
const STACK_MAX = 44
const BAR_GAP = 2
// Bars run this far past zero and the half-plane clip cuts them flat, so only the value end shows the theme radius.
const BASE_EXTENSION = 8
function barBand(props: CartesianPlotProps, layout: CartesianLayout): number {
  const grouped = props.chart.type === "bar" && (props.chart.layout ?? "grouped") === "grouped"
  const count = Math.max(1, layout.series.length)
  const limit = grouped ? count * BAR_MAX + (count - 1) * BAR_GAP : STACK_MAX
  return Math.min(barStep(props, layout) * BAR_SHARE, limit)
}
function zeroPosition(layout: CartesianLayout): number {
  return valuePosition(Math.min(Math.max(0, layout.domain[0]), layout.domain[1]), layout)
}
function sideClip(props: CartesianPlotProps, negative: boolean): string {
  return `url(#${props.uid}-${negative ? "below" : "above"}-zero)`
}
function ZeroSideClips({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  if (props.chart.type !== "bar") return null
  const zero = zeroPosition(layout)
  const far = Math.max(props.width, props.height) * 2
  const side = (negative: boolean) => {
    // Positive values grow up (vertical) or right (horizontal); negative values the other way.
    const before = layout.horizontal ? negative : !negative
    return createElement("clipPath", { key: String(negative), id: `${props.uid}-${negative ? "below" : "above"}-zero` },
      createElement("rect", layout.horizontal
        ? { x: before ? zero - far : zero, y: -far, width: far, height: far * 2 }
        : { x: -far, y: before ? zero - far : zero, width: far * 2, height: far }))
  }
  return createElement("defs", null, side(false), side(true))
}
function AreaGradients({ props }: { props: CartesianPlotProps }) {
  if (props.chart.type !== "area") return null
  return createElement("defs", null, CHART_COLORS.map((color, index) =>
    createElement("linearGradient", { key: index, id: `${props.uid}-area-${index}`, x1: 0, y1: 0, x2: 0, y2: 1 },
      createElement("stop", { offset: "0%", stopColor: color, style: { stopOpacity: "var(--opacity-subtle)" } }),
      createElement("stop", { offset: "100%", stopColor: color, stopOpacity: 0 }))))
}
function barStep(props: CartesianPlotProps, layout: CartesianLayout): number {
  let step = (layout.horizontal ? layout.bottom - layout.top : layout.right - layout.left) / Math.max(1, props.chart.data.length)
  if (props.chart.xScale && props.chart.xScale !== "category" && layout.positions.length > 1) {
    for (let row = 1; row < layout.positions.length; row++) step = Math.min(step, Math.abs(layout.positions[row] - layout.positions[row - 1]))
  }
  return step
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
  const band = barBand(props, layout)
  const breadth = band / (grouped ? layout.series.length : 1)
  const gutter = grouped && layout.series.length > 1 ? Math.min(BAR_GAP, breadth * 0.25) : 0
  const zero = zeroPosition(layout)
  return createElement(
    "g",
    { "data-chart-series": series.id },
    layout.stacks.map((row, rowIndex) => {
      const segment = row[index]
      if (!segment || segment.start === segment.end) return null
      let start = valuePosition(segment.start, layout)
      const end = valuePosition(segment.end, layout)
      const negative = segment.end < segment.start
      // A grouped bar starts at zero, so its zero end extends under the clip and only the value end is rounded.
      if (grouped && start === zero) start += (end > start ? -1 : 1) * BASE_EXTENSION
      const cross = layout.positions[rowIndex] - band / 2 + (grouped ? index * breadth + gutter / 2 : 0)
      const rect = createElement("rect", {
        ...inspectMark(props, rowIndex, series.index),
        x: layout.horizontal ? Math.min(start, end) : cross,
        y: layout.horizontal ? cross : Math.min(start, end),
        width: layout.horizontal ? Math.abs(end - start) : Math.max(0, breadth - gutter),
        height: layout.horizontal ? Math.max(0, breadth - gutter) : Math.abs(end - start),
        fill: seriesFill(props.uid, series.index, props.chart.series.length > 4),
        style: grouped ? MARK_STYLE : undefined,
        clipPath: grouped ? undefined : `url(#${props.uid}-bar-${rowIndex})`,
        stroke: "none"
      })
      const ends = row.flatMap((item) => (item ? [item.end] : []))
      const oneSided = ends.every((value) => value >= 0) || ends.every((value) => value <= 0)
      return grouped || oneSided
        ? createElement("g", { key: rowIndex, clipPath: sideClip(props, negative) }, rect)
        : createElement(Fragment, { key: rowIndex }, rect)
    })
  )
}
function StackedBarClips({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  if (props.chart.type !== "bar" || (props.chart.layout ?? "grouped") === "grouped") return null
  const band = barBand(props, layout)
  return createElement("defs", null, layout.stacks.map((row, index) => {
    const values = row.flatMap(segment => segment ? [segment.start, segment.end] : [])
    const low = Math.min(0, ...values)
    const high = Math.max(0, ...values)
    let first = valuePosition(low, layout)
    let last = valuePosition(high, layout)
    // A one-sided stack runs past zero and its side clip flattens that end, so only the outer end is rounded.
    if (low === 0 && high > 0) first += Math.sign(first - last) * BASE_EXTENSION
    else if (high === 0 && low < 0) last += Math.sign(last - first) * BASE_EXTENSION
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
/**
 * One hit band per bar group across the whole value axis, so short and grouped bars stay easy to hit on touch.
 * The band is wider than the slim bars; the narrower gaps between groups keep the background, which dismisses inspection.
 */
function BarBands({ props, layout }: { props: CartesianPlotProps; layout: CartesianLayout }) {
  if (props.chart.type !== "bar" || !(props.chart.interactive ?? true)) return null
  const grouped = (props.chart.layout ?? "grouped") === "grouped"
  const band = barBand(props, layout)
  const target = Math.max(band, barStep(props, layout) * 0.8)
  const inspect = (row: number) => (event: PointerEvent<SVGRectElement>) => {
    const point = pointerPosition(event, props.width, props.height)
    const cross = layout.horizontal ? point.y : point.x
    const value = layout.horizontal ? point.x : point.y
    const present = layout.series.flatMap((series, index) => layout.stacks[row]?.[index] ? [{ series: series.index, index }] : [])
    if (!present.length) { props.onInspect(null); return }
    if (grouped) {
      const slot = Math.floor((cross - (layout.positions[row] - band / 2)) / (band / Math.max(1, layout.series.length)))
      const index = Math.max(0, Math.min(layout.series.length - 1, slot))
      const hit = present.find((item) => item.index === index) ?? present[nearestIndex(present.map((item) => item.index), index)]
      props.onInspect({ row, series: hit.series })
      return
    }
    const ends = present.map(({ index }) => {
      const segment = layout.stacks[row][index]!
      const from = valuePosition(segment.start, layout)
      const to = valuePosition(segment.end, layout)
      return { inside: value >= Math.min(from, to) && value <= Math.max(from, to), edge: (from + to) / 2 }
    })
    const inside = ends.findIndex((end) => end.inside)
    const hit = present[inside >= 0 ? inside : nearestIndex(ends.map((end) => end.edge), value)]
    props.onInspect({ row, series: hit.series })
  }
  return createElement(
    Fragment,
    null,
    layout.positions.map((position, row) =>
      createElement("rect", {
        key: row,
        "data-slot": "chart-interaction",
        "data-band": row,
        x: layout.horizontal ? layout.left : position - target / 2,
        y: layout.horizontal ? position - target / 2 : layout.top,
        width: layout.horizontal ? layout.right - layout.left : target,
        height: layout.horizontal ? target : layout.bottom - layout.top,
        fill: "none",
        pointerEvents: "all",
        onPointerMove: inspect(row),
        onPointerDown: inspect(row)
      })
    )
  )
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
    createElement(StackedBarClips, { props, layout }),
    createElement(ZeroSideClips, { props, layout }),
    createElement(AreaGradients, { props }),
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
      props.chart.type === "bar" && layout.series.map((series, index) =>
        createElement(BarSeries, { key: series.id, props, layout, index })
      )
    ),
    props.chart.type !== "bar" && layout.series.map((series, index) =>
      createElement(LineSeries, { key: series.id, props, layout, index })
    ),
    createElement(PercentageZeroLabels, { props: props, layout: layout }),
    createElement(BarBands, { props, layout }),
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
