// Written by packages/svelte/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import { createElement } from "./h"
import { compositionSegments, donutAngles, donutLayout, donutSector, normalizedShares } from "./geometry"
import {
  MARK_STYLE,
  TOTAL_STYLE,
  TEXT,
  LABEL_STYLE,
  shortLabel,
  LABEL_CHARACTER,
  formatChartPercentage,
  CHART_COLORS,
  ACCENT,
  EDGE,
  FUNNEL_CONVERSION_SLOT,
  funnelClip,
  FOCUS,
  HatchDefs,
  HatchedTrack,
  MONO_STYLE,
  STRONG,
  ValuePill,
  hatchDataFill,
  PatternDefs,
  PlotSvg,
  SECONDARY,
  TICK_STYLE,
  inspectMark,
  isActive,
  isKeyboardActive,
  seriesFill
} from "./plot-shared"
import type { ChartItem, ChartPartsProps, ChartPlotProps } from "./types"

type PartsPlotProps = ChartPlotProps & { chart: ChartPartsProps }
type Part = ChartItem & { palette: number; share: number }

function itemParts(chart: ChartPartsProps): Part[] {
  let palette = 0
  const shares = normalizedShares(chart.data.map((item) => item.value))
  return chart.data.map((item, index) => ({
    ...item,
    palette: item.role === "other" ? -1 : palette++,
    share: shares[index] ?? 0
  }))
}

function partFill(props: PartsPlotProps, part: Part): string {
  return part.palette === -1
    ? hatchDataFill(props.uid)
    : seriesFill(props.uid, part.palette, props.chart.data.filter((item) => item.role !== "other").length > 4)
}

// "Other" is the hatch, so it carries the 1px edge every hatched shape has; keyboard focus replaces it.
function partStroke(props: PartsPlotProps, part: Part, row: number): string {
  if (isKeyboardActive(props, row, 0)) return FOCUS
  return part.palette === -1 ? EDGE : "none"
}

function PartLabels({ props, parts }: { props: PartsPlotProps; parts: Part[] }) {
  return (
    createElement(
      "ul",
      {
        "data-slot": "chart-part-labels",
        className: props.chart.type === "composition"
        ? "m-0 grid min-w-0 list-none grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-x-xl gap-y-sm p-0 text-sm"
        : "m-0 flex min-w-0 flex-1 list-none flex-col gap-sm overflow-auto p-0 text-sm"
      },
      parts.map((part, row) => (
        createElement(
          "li",
          { key: part.id, ...inspectMark(props, row, 0), className: "flex min-w-0 items-center gap-sm" },
          createElement(
            "svg",
            { "aria-hidden": "true", width: 8, height: 8, className: "shrink-0" },
            createElement(
              "circle",
              {
                cx: 4,
                cy: 4,
                r: part.palette === -1 ? 3.5 : 4,
                fill: partFill(props, part),
                stroke: part.palette === -1 ? EDGE : "none"
              }
            )
          ),
          createElement(
            "span",
            { className: "min-w-0 flex-1 truncate text-text-primary", title: part.label },
            part.label
          ),
          createElement(
            "span",
            { className: "shrink-0 text-text-secondary tabular-nums" },
            props.format(part.value, part.id)
          ),
          createElement(
            "span",
            { className: "w-12 shrink-0 text-right text-text-secondary tabular-nums" },
            formatChartPercentage(props, part.share)
          )
        )
      ))
    )
  )
}

// Inspected parts grow this far outward; the plot keeps the same margin for them.
const GROWTH = 6
const BAR_HEIGHT = 14
const BAR_GAP = 4
const LEADER_SHARE = 12
const LEADER_TOP = 30

// Split bar: one 14px pill per part, 4px apart. Parts big enough to read get their share on a hairline leader.
function CompositionPlot(props: PartsPlotProps) {
  const parts = itemParts(props.chart)
  const placed = compositionSegments(parts.map(part => part.share), props.width, 0, BAR_GAP)
  const segments = placed.map(({ row, x, width }) => ({ part: parts[row], row, x, width }))
  const barTop = LEADER_TOP + GROWTH
  const segment = ({ part, row, x, width }: (typeof segments)[number], active: boolean) => (
    createElement(
      "rect",
      {
        key: part.id,
        ...inspectMark(props, row, 0),
        "data-active": active || undefined,
        x,
        y: active ? barTop - GROWTH / 2 : barTop,
        width,
        height: active ? BAR_HEIGHT + GROWTH : BAR_HEIGHT,
        rx: (active ? BAR_HEIGHT + GROWTH : BAR_HEIGHT) / 2,
        fill: partFill(props, part),
        stroke: partStroke(props, part, row),
        strokeWidth: isKeyboardActive(props, row, 0) ? 2 : 1
      }
    )
  )
  const active = segments.find(({ row }) => isActive(props, row, 0))
  const big = segments.filter(({ part, width }) => part.palette >= 0 && part.share >= LEADER_SHARE && width > 40)
  return (
    createElement(
      "div",
      { className: "flex flex-col gap-lg" },
      createElement(
        PlotSvg,
        { width: props.width, height: barTop + BAR_HEIGHT + GROWTH },
        createElement(HatchDefs, { uid: props.uid }),
        parts.filter(part => part.palette >= 0).length > 4 && createElement(PatternDefs, { uid: props.uid }),
        createElement(
          "g",
          { "data-slot": "chart-leaders", pointerEvents: "none" },
          big.map(({ part, x }) => createElement(
            "g",
            { key: part.id },
            createElement(
              "text",
              {
                x,
                y: 16,
                fill: TEXT,
                style: { ...MONO_STYLE, fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-medium)" }
              },
              formatChartPercentage(props, part.share)
            ),
            createElement("line", { x1: x, x2: x, y1: LEADER_TOP - 8, y2: barTop, stroke: STRONG })
          ))
        ),
        segments.filter(item => item !== active).map(item => segment(item, false)),
        active && segment(active, true)
      ),
      createElement(PartLabels, { props, parts })
    )
  )
}

// The total uses heading-3 text, about 12px per character; it must fit inside the hole.
function donutTotal(props: PartsPlotProps, total: number, inner: number): string {
  const room = inner * 1.6
  const full = props.format(total, "total")
  if (full.length * 12 <= room) return full
  const compact = new Intl.NumberFormat(props.chart.locale ?? "en", { notation: "compact", maximumFractionDigits: 1 }).format(total)
  return compact.length * 12 <= room ? compact : ""
}

function DonutPlot(props: PartsPlotProps) {
  const parts = itemParts(props.chart)
  const { diameter } = donutLayout(props.width, props.height)
  const radius = diameter / 2 - GROWTH
  const inner = radius * 0.68
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  const sectors = donutAngles(parts.map(part => part.share), radius).map(({ row, start, end, drawStart, drawEnd }) =>
    ({ part: parts[row], row, start, end, drawStart, drawEnd, active: isActive(props, row, 0) }))
  const sector = ({ part, row, drawStart, drawEnd, active }: (typeof sectors)[number]) => (
    createElement(
      "path",
      {
        key: part.id,
        ...inspectMark(props, row, 0),
        "data-active": active || undefined,
        d: donutSector({ cx: diameter / 2, cy: diameter / 2, inner, outer: active ? radius + GROWTH : radius,
        start: drawStart, end: drawEnd }),
        fill: partFill(props, part),
        stroke: partStroke(props, part, row),
        strokeWidth: isKeyboardActive(props, row, 0) ? 2 : 1
      }
    )
  )
  return (
    createElement(
      "div",
      { className: "flex items-center gap-xl", style: { height: props.height } },
      createElement(
        PlotSvg,
        { width: diameter, height: diameter },
        createElement(HatchDefs, { uid: props.uid }),
        parts.filter(part => part.palette >= 0).length > 4 && createElement(PatternDefs, { uid: props.uid }),
        sectors.filter(sector => !sector.active).map(sector),
        sectors.filter(sector => sector.active).map(sector),
        createElement(
          "text",
          { x: diameter / 2, y: diameter / 2 + 2, textAnchor: "middle", fill: TEXT, style: TOTAL_STYLE },
          donutTotal(props, total, inner)
        ),
        createElement(
          "text",
          { x: diameter / 2, y: diameter / 2 + 20, textAnchor: "middle", fill: SECONDARY, style: TICK_STYLE },
          props.labels.total
        )
      ),
      createElement(PartLabels, { props, parts })
    )
  )
}

const FUNNEL_ROW = 48
const FUNNEL_BAR = 16
const FUNNEL_VALUES = 104

const percentOf = (props: PartsPlotProps, value: number, denominator: number) =>
  denominator === 0 ? props.labels.missing : formatChartPercentage(props, (value / denominator) * 100)
const FUNNEL_TOP = 28
const FUNNEL_LABEL = 36
const FUNNEL_COLUMN = 56

// Vertical columns on a shared scale. Each shows what was kept at the bottom, the hatched amount lost to the previous
// stage right above it, and a conversion chip between columns. The last stage is the one in accent.
function FunnelColumns(props: PartsPlotProps) {
  const data = props.chart.data
  const first = data[0]?.value ?? 0
  const plotHeight = Math.max(80, props.height - FUNNEL_TOP - FUNNEL_LABEL)
  const pitch = props.width / Math.max(1, data.length)
  const column = Math.min(FUNNEL_COLUMN, pitch * 0.7)
  const bottom = FUNNEL_TOP + plotHeight
  const radius = Math.min(6, column / 2)
  const scale = (value: number) => (first === 0 ? 0 : (value / first) * plotHeight)
  return createElement(
    "div",
    { "data-slot": "chart-funnel" },
    createElement(
      PlotSvg,
      { width: props.width, height: FUNNEL_TOP + plotHeight + FUNNEL_LABEL },
      createElement(HatchDefs, { uid: props.uid }),
      createElement(
        "defs",
        null,
        createElement(
          "clipPath",
          { id: funnelClip(props.uid) },
          data.map((stage, row) => createElement(
            "rect",
            {
              key: stage.id,
              x: row * pitch + (pitch - column) / 2,
              y: FUNNEL_TOP,
              width: column,
              height: plotHeight,
              rx: radius,
              ry: radius
            }
          ))
        )
      ),
      data.map((stage, row) => {
        const x = row * pitch + (pitch - column) / 2
        const kept = scale(stage.value)
        const lost = row === 0 ? 0 : Math.max(0, scale(data[row - 1].value) - kept)
        const last = row === data.length - 1 && data.length > 1
        const loss = row === 0 ? 0 : data[row - 1].value - stage.value
        const focused = isKeyboardActive(props, row, 0)
        const pillText = props.format(stage.value, stage.id)
        const inside = kept >= 34
        return createElement(
          "g",
          { key: stage.id, ...inspectMark(props, row, 0) },
          createElement(
            "rect",
            { x: row * pitch, y: 0, width: pitch, height: bottom + FUNNEL_LABEL, fill: "none", pointerEvents: "all" }
          ),
          createElement(HatchedTrack, { uid: props.uid, x, y: FUNNEL_TOP, width: column, height: plotHeight, radius }),
          createElement(
            "g",
            { clipPath: `url(#${funnelClip(props.uid)})` },
            lost > 0 && createElement(
              "rect",
              {
                x,
                y: bottom - kept - lost,
                width: column,
                height: lost,
                fill: hatchDataFill(props.uid),
                "data-slot": "chart-funnel-lost"
              }
            ),
            stage.value > 0 && createElement(
              "rect",
              {
                "data-slot": "chart-funnel-bar",
                x,
                y: bottom - kept,
                width: column,
                height: kept,
                fill: last ? ACCENT : EDGE
              }
            )
          ),
          focused && createElement(
            "rect",
            {
              x,
              y: FUNNEL_TOP,
              width: column,
              height: plotHeight,
              rx: radius,
              ry: radius,
              fill: "none",
              stroke: FOCUS,
              strokeWidth: 2
            }
          ),
          lost >= 18 && createElement(
            "text",
            {
              x: x + column / 2,
              y: bottom - kept - lost / 2 + 4,
              textAnchor: "middle",
              fill: TEXT,
              style: MONO_STYLE,
              pointerEvents: "none"
            },
            `−${props.format(loss, stage.id)}`
          ),
          createElement(
            ValuePill,
            { x: x + column / 2, y: inside ? bottom - kept + 16 : bottom - kept - 14, text: pillText, selected: last }
          ),
          createElement(
            "text",
            {
              x: row * pitch + pitch / 2,
              y: bottom + 18,
              textAnchor: "middle",
              fill: SECONDARY,
              style: TICK_STYLE,
              pointerEvents: "none"
            },
            createElement("title", null, stage.label),
            shortLabel(stage.label, pitch - 4)
          ),
          row > 0 && createElement(
            ValuePill,
            {
              x: row * pitch,
              y: FUNNEL_TOP - 14,
              text: percentOf(props, stage.value, data[row - 1].value),
              slot: FUNNEL_CONVERSION_SLOT
            }
          )
        )
      })
    )
  )
}

// Horizontal variant: one row per stage with its name and conversion, a bar on a hatched track, then the amount.
function FunnelRows(props: PartsPlotProps) {
  const first = props.chart.data[0]?.value ?? 0
  const left = Math.min(144, props.width * 0.32)
  const right = Math.max(left + 1, props.width - FUNNEL_VALUES - 12)
  const height = props.chart.data.length * FUNNEL_ROW
  const percentage = (value: number, denominator: number) => percentOf(props, value, denominator)
  return createElement(
    "div",
    { "data-slot": "chart-funnel" },
    createElement(
      PlotSvg,
      { width: props.width, height },
      createElement(HatchDefs, { uid: props.uid }),
      props.chart.data.map((stage, row) => {
        const top = row * FUNNEL_ROW
        const barTop = top + (FUNNEL_ROW - FUNNEL_BAR) / 2
        const middle = top + FUNNEL_ROW / 2
        const last = row === props.chart.data.length - 1 && props.chart.data.length > 1
        return createElement(
          "g",
          { key: stage.id },
          createElement(
            HatchedTrack,
            { uid: props.uid, x: left, y: barTop, width: right - left, height: FUNNEL_BAR, radius: FUNNEL_BAR / 2 }
          ),
          createElement(
            "g",
            { ...inspectMark(props, row, 0) },
            createElement(
              "rect",
              { x: 0, y: top, width: props.width, height: FUNNEL_ROW, fill: "none", pointerEvents: "all" }
            ),
            createElement(
              "text",
              { x: 0, y: row > 0 ? middle - 3 : middle + 5, fill: TEXT, style: LABEL_STYLE },
              createElement("title", null, stage.label),
              shortLabel(stage.label, left - 12, LABEL_CHARACTER)
            ),
            row > 0 && createElement(
              "text",
              { x: 0, y: middle + 13, fill: SECONDARY, style: TICK_STYLE },
              shortLabel(`${props.labels.conversion} ${percentage(stage.value, props.chart.data[row - 1].value)}`, left - 12)
            ),
            stage.value > 0 && createElement(
              "rect",
              {
                "data-slot": "chart-funnel-bar",
                x: left,
                y: barTop,
                width: first === 0 ? 0 : stage.value / first * (right - left),
                height: FUNNEL_BAR,
                rx: FUNNEL_BAR / 2,
                fill: last ? ACCENT : EDGE,
                stroke: isKeyboardActive(props, row, 0) ? FOCUS : "none",
                strokeWidth: isKeyboardActive(props, row, 0) ? 2 : undefined
              }
            ),
            createElement(
              "text",
              {
                x: props.width,
                y: middle - 3,
                textAnchor: "end",
                fill: TEXT,
                style: { ...LABEL_STYLE, fontFamily: "var(--font-family-mono)", fontVariantNumeric: "tabular-nums" }
              },
              props.format(stage.value, stage.id)
            ),
            createElement(
              "text",
              {
                x: props.width,
                y: middle + 13,
                textAnchor: "end",
                fill: SECONDARY,
                style: { ...TICK_STYLE, fontFamily: "var(--font-family-mono)" }
              },
              percentage(stage.value, first)
            )
          )
        )
      })
    )
  )
}

export function PartsPlot(props: PartsPlotProps) {
  const total = props.chart.data.reduce((sum, part) => sum + part.value, 0)
  if (total === 0)
    return (
      createElement(
        "div",
        {
          "data-slot": "chart-zero-total",
          className: "flex items-center justify-center text-sm text-text-secondary",
          style: { height: props.height }
        },
        props.labels.zeroTotal
      )
    )
  if (props.chart.type === "composition") return createElement(CompositionPlot, { ...props })
  if (props.chart.type === "donut") return createElement(DonutPlot, { ...props })
  return props.chart.orientation === "horizontal" ? createElement(FunnelRows, { ...props }) : createElement(FunnelColumns, { ...props })
}
