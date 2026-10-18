import { donutSector, normalizedShares } from "./geometry"
import {
  MARK_STYLE,
  TOTAL_STYLE,
  TEXT,
  LABEL_STYLE,
  shortLabel,
  LABEL_CHARACTER,
  formatChartPercentage,
  CHART_COLORS,
  FOCUS,
  OTHER_FILL,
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
    ? OTHER_FILL
    : seriesFill(props.uid, part.palette, props.chart.data.filter((item) => item.role !== "other").length > 4)
}

function PartLabels({ props, parts }: { props: PartsPlotProps; parts: Part[] }) {
  return (
    <ul
      data-slot="chart-part-labels"
      className={props.chart.type === "composition"
        ? "m-0 grid min-w-0 list-none grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-x-xl gap-y-sm p-0 text-sm"
        : "m-0 flex min-w-0 flex-1 list-none flex-col gap-sm overflow-auto p-0 text-sm"}
    >
      {parts.map((part, row) => (
        <li key={part.id} {...inspectMark(props, row, 0)} className="flex min-w-0 items-center gap-sm">
          <svg aria-hidden="true" width={8} height={8} className="shrink-0">
            <circle cx={4} cy={4} r={4} fill={partFill(props, part)} />
          </svg>
          <span className="min-w-0 flex-1 truncate text-text-primary" title={part.label}>{part.label}</span>
          <span className="shrink-0 text-text-secondary tabular-nums">{props.format(part.value, part.id)}</span>
          <span className="w-12 shrink-0 text-right text-text-secondary tabular-nums">{formatChartPercentage(props, part.share)}</span>
        </li>
      ))}
    </ul>
  )
}

// The inspected part grows by this much on each side, inside the margin the plot keeps for it.
const ACTIVE_GROWTH = 4
const BAR_TOP = ACTIVE_GROWTH
const BAR_HEIGHT = 12
// Parts are separated by a gap instead of an outline.
const PART_GAP = 2

function CompositionPlot(props: PartsPlotProps) {
  const parts = itemParts(props.chart)
  const inset = 2
  const width = Math.max(1, props.width - inset * 2)
  const visible = parts.filter(part => part.share > 0).length
  const room = Math.max(1, width - PART_GAP * Math.max(0, visible - 1))
  let x = inset
  const segments = parts.flatMap((part, row) => {
    if (part.share <= 0) return []
    const segment = { part, row, x, width: (part.share / 100) * room }
    x += segment.width + PART_GAP
    return [segment]
  })
  // Each part is its own rounded piece; the inspected part stands taller than its neighbors.
  const segment = ({ part, row, x, width }: (typeof segments)[number], active: boolean) => (
    <rect
      key={part.id}
      {...inspectMark(props, row, 0)}
      data-active={active || undefined}
      x={x}
      y={active ? BAR_TOP - ACTIVE_GROWTH : BAR_TOP}
      width={width}
      height={active ? BAR_HEIGHT + ACTIVE_GROWTH * 2 : BAR_HEIGHT}
      style={MARK_STYLE}
      fill={partFill(props, part)}
      stroke={isKeyboardActive(props, row, 0) ? FOCUS : "none"}
      strokeWidth={isKeyboardActive(props, row, 0) ? 2 : undefined}
    />
  )
  const active = segments.find(({ row }) => isActive(props, row, 0))
  return (
    <div className="flex flex-col gap-lg">
      <PlotSvg width={props.width} height={BAR_HEIGHT + ACTIVE_GROWTH * 2}>
        {parts.filter(part => part.palette >= 0).length > 4 && <PatternDefs uid={props.uid} />}
        {segments.filter(item => item !== active).map(item => segment(item, false))}
        {active && segment(active, true)}
      </PlotSvg>
      <PartLabels props={props} parts={parts} />
    </div>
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
  const diameter = Math.max(32, Math.min(220, props.height, props.width * 0.52))
  const radius = diameter / 2 - ACTIVE_GROWTH
  const inner = radius * 0.68
  // Sectors are separated by a fixed gap along the outer edge instead of an outline.
  const pad = parts.filter(part => part.share > 0).length > 1 ? PART_GAP / radius : 0
  let angle = 0
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  const sectors = parts.flatMap((part, row) => {
    const start = angle
    angle += (part.share / 100) * Math.PI * 2
    return part.share > 0 ? [{ part, row, start, end: angle, active: isActive(props, row, 0) }] : []
  })
  const sector = ({ part, row, start, end, active }: (typeof sectors)[number]) => (
    <path
      key={part.id}
      {...inspectMark(props, row, 0)}
      data-active={active || undefined}
      d={donutSector({ cx: diameter / 2, cy: diameter / 2, inner, outer: active ? radius + ACTIVE_GROWTH : radius,
        start: end - start > pad * 2 ? start + pad / 2 : start, end: end - start > pad * 2 ? end - pad / 2 : end })}
      fill={partFill(props, part)}
      stroke={isKeyboardActive(props, row, 0) ? FOCUS : "none"}
      strokeWidth={isKeyboardActive(props, row, 0) ? 2 : undefined}
    />
  )
  return (
    <div className="flex items-center gap-xl" style={{ height: props.height }}>
      <PlotSvg width={diameter} height={diameter}>
        {parts.filter(part => part.palette >= 0).length > 4 && <PatternDefs uid={props.uid} />}
        {sectors.filter(sector => !sector.active).map(sector)}
        {/* Drawn last so the larger inspected sector sits above its neighbors. */}
        {sectors.filter(sector => sector.active).map(sector)}
        <text x={diameter / 2} y={diameter / 2 + 2} textAnchor="middle" fill={TEXT} style={TOTAL_STYLE}>
          {donutTotal(props, total, inner)}
        </text>
        <text x={diameter / 2} y={diameter / 2 + 20} textAnchor="middle" fill={SECONDARY} style={TICK_STYLE}>
          {props.labels.total}
        </text>
      </PlotSvg>
      <PartLabels props={props} parts={parts} />
    </div>
  )
}

const FUNNEL_ROW = 48
const FUNNEL_BAR = 16
const FUNNEL_VALUES = 104

// One row per stage: name and conversion from the previous stage, a bar on a quiet track scaled to the first
// stage, then the amount and its share of the first stage. The whole row is the inspection target.
function FunnelPlot(props: PartsPlotProps) {
  const first = props.chart.data[0]?.value ?? 0
  const left = Math.min(144, props.width * 0.32)
  const right = Math.max(left + 1, props.width - FUNNEL_VALUES - 12)
  const height = props.chart.data.length * FUNNEL_ROW
  const percentage = (value: number, denominator: number) =>
    denominator === 0 ? props.labels.missing : formatChartPercentage(props, (value / denominator) * 100)
  return <div data-slot="chart-funnel">
    <PlotSvg width={props.width} height={height}>
      {props.chart.data.map((stage, row) => {
        const top = row * FUNNEL_ROW
        const barTop = top + (FUNNEL_ROW - FUNNEL_BAR) / 2
        const middle = top + FUNNEL_ROW / 2
        return <g key={stage.id}>
          <rect x={left} y={barTop} width={right - left} height={FUNNEL_BAR} style={MARK_STYLE} fill={OTHER_FILL} />
          <g {...inspectMark(props, row, 0)}>
            <rect x={0} y={top} width={props.width} height={FUNNEL_ROW} fill="none" pointerEvents="all" />
            <text x={0} y={row > 0 ? middle - 3 : middle + 5} fill={TEXT} style={LABEL_STYLE}><title>{stage.label}</title>{shortLabel(stage.label, left - 12, LABEL_CHARACTER)}</text>
            {row > 0 && <text x={0} y={middle + 13} fill={SECONDARY} style={TICK_STYLE}>
              {shortLabel(`${props.labels.conversion} ${percentage(stage.value, props.chart.data[row - 1].value)}`, left - 12)}
            </text>}
            {stage.value > 0 && <rect data-slot="chart-funnel-bar" x={left} y={barTop} width={first === 0 ? 0 : stage.value / first * (right - left)} height={FUNNEL_BAR}
              style={MARK_STYLE} fill={CHART_COLORS[0]} stroke={isKeyboardActive(props, row, 0) ? FOCUS : "none"} strokeWidth={isKeyboardActive(props, row, 0) ? 2 : undefined} />}
            <text x={props.width} y={middle - 3} textAnchor="end" fill={TEXT} style={{ ...LABEL_STYLE, fontVariantNumeric: "tabular-nums" }}>{props.format(stage.value, stage.id)}</text>
            <text x={props.width} y={middle + 13} textAnchor="end" fill={SECONDARY} style={TICK_STYLE}>{percentage(stage.value, first)}</text>
          </g>
        </g>
      })}
    </PlotSvg>
  </div>
}

export function PartsPlot(props: PartsPlotProps) {
  const total = props.chart.data.reduce((sum, part) => sum + part.value, 0)
  if (total === 0)
    return (
      <div
        data-slot="chart-zero-total"
        className="flex items-center justify-center text-sm text-text-secondary"
        style={{ height: props.height }}
      >
        {props.labels.zeroTotal}
      </div>
    )
  if (props.chart.type === "composition") return <CompositionPlot {...props} />
  if (props.chart.type === "donut") return <DonutPlot {...props} />
  return <FunnelPlot {...props} />
}
