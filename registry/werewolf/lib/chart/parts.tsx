import { donutSector, normalizedShares } from "./geometry"
import {
  BOUNDARY,
  MARK_STYLE,
  TOTAL_STYLE,
  TEXT,
  LABEL_STYLE,
  GRID,
  shortLabel,
  LABEL_CHARACTER,
  compositionClipId,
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
      className={props.chart.type === "composition" ? "m-0 grid min-w-0 list-none grid-cols-2 gap-x-lg gap-y-md p-0 text-xs text-text-secondary sm:grid-cols-4" : "m-0 flex min-w-0 flex-1 list-none flex-col gap-md overflow-auto p-0 text-xs text-text-secondary"}
    >
      {parts.map((part, row) => (
        <li key={part.id} {...inspectMark(props, row, 0)} className="flex min-w-0 items-start gap-sm">
          <svg aria-hidden="true" width={12} height={12} className="mt-xs shrink-0">
            <rect x={1} y={1} width={10} height={10} fill={partFill(props, part)} style={MARK_STYLE} />
          </svg>
          <span className="min-w-0 wrap-anywhere">
            <span className="text-text-primary">{part.label}</span>
            <span className="mt-xs block tabular-nums">
              {props.format(part.value, part.id)} ({formatChartPercentage(props, part.share)})
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

// The inspected part grows by this much on each side, inside the margin the plot keeps for it.
const ACTIVE_GROWTH = 4
const BAR_TOP = ACTIVE_GROWTH
const BAR_HEIGHT = 28

function CompositionPlot(props: PartsPlotProps) {
  const parts = itemParts(props.chart)
  const inset = 2
  const width = Math.max(1, props.width - inset * 2)
  let start = 0
  const segments = parts.map((part, row) => {
    const x = inset + (start / 100) * width
    start += part.share
    return { part, row, x, width: (part.share / 100) * width }
  }).filter(segment => segment.part.share > 0)
  // Resting parts share the rounded track; the inspected part leaves the clip so it can stand taller than its neighbors.
  const segment = ({ part, row, x, width }: (typeof segments)[number], active: boolean) => (
    <rect
      key={part.id}
      {...inspectMark(props, row, 0)}
      data-active={active || undefined}
      x={x}
      y={active ? BAR_TOP - ACTIVE_GROWTH : BAR_TOP}
      width={width}
      height={active ? BAR_HEIGHT + ACTIVE_GROWTH * 2 : BAR_HEIGHT}
      style={active ? MARK_STYLE : undefined}
      fill={partFill(props, part)}
      stroke={isKeyboardActive(props, row, 0) ? FOCUS : BOUNDARY}
      strokeWidth={isKeyboardActive(props, row, 0) ? 3 : 1}
    />
  )
  const active = segments.find(({ row }) => isActive(props, row, 0))
  return (
    <div className="flex flex-col gap-md" style={{ minHeight: Math.min(props.height, 120) }}>
      <PlotSvg width={props.width} height={BAR_HEIGHT + ACTIVE_GROWTH * 2}>
        {parts.filter(part => part.palette >= 0).length > 4 && <PatternDefs uid={props.uid} />}
        <defs><clipPath id={compositionClipId(props.uid)}><rect x={inset} y={BAR_TOP} width={width} height={BAR_HEIGHT} style={MARK_STYLE} /></clipPath></defs>
        <g clipPath={`url(#${compositionClipId(props.uid)})`}>
          {segments.filter(item => item !== active).map(item => segment(item, false))}
        </g>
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
  const inner = radius * 0.76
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
      d={donutSector({ cx: diameter / 2, cy: diameter / 2, inner, outer: active ? radius + ACTIVE_GROWTH : radius, start, end })}
      fill={partFill(props, part)}
      stroke={isKeyboardActive(props, row, 0) ? FOCUS : BOUNDARY}
      strokeWidth={isKeyboardActive(props, row, 0) ? 3 : 1}
    />
  )
  return (
    <div className="flex items-center gap-md" style={{ height: props.height }}>
      <PlotSvg width={diameter} height={diameter}>
        {parts.filter(part => part.palette >= 0).length > 4 && <PatternDefs uid={props.uid} />}
        {sectors.filter(sector => !sector.active).map(sector)}
        {/* Drawn last so the larger inspected sector sits above its neighbors. */}
        {sectors.filter(sector => sector.active).map(sector)}
        <text x={diameter / 2} y={diameter / 2 + 4} textAnchor="middle" fill={TEXT} style={TOTAL_STYLE}>
          {donutTotal(props, total, inner)}
        </text>
      </PlotSvg>
      <PartLabels props={props} parts={parts} />
    </div>
  )
}

function FunnelPlot(props: PartsPlotProps) {
  const first = props.chart.data[0]?.value ?? 0
  const left = Math.min(120, props.width * 0.3)
  const right = props.width - 12
  const plotHeight = Math.max(100, props.height - 100)
  const rowHeight = (plotHeight - 24) / Math.max(1, props.chart.data.length)
  const percentage = (value: number, denominator: number) =>
    denominator === 0 ? props.labels.missing : formatChartPercentage(props, (value / denominator) * 100)
  return <div data-slot="chart-funnel" className="flex flex-col gap-md" style={{ minHeight: props.height }}>
    <PlotSvg width={props.width} height={plotHeight}>
      {[0, 0.25, 0.5, 0.75, 1].map(fraction => <g key={fraction}>
        <line x1={left + fraction * (right - left)} x2={left + fraction * (right - left)} y1={0} y2={plotHeight - 24} stroke={GRID} />
        <text x={left + fraction * (right - left)} y={plotHeight - 5} textAnchor={fraction === 0 ? "start" : fraction === 1 ? "end" : "middle"} fill={SECONDARY} style={TICK_STYLE}>{props.format(first * fraction, "axis")}</text>
      </g>)}
      {props.chart.data.map((stage, row) => <g key={stage.id} {...inspectMark(props, row, 0)}>
        <text x={0} y={row * rowHeight + rowHeight / 2 + 4} fill={TEXT} style={LABEL_STYLE}><title>{stage.label}</title>{shortLabel(stage.label, left - 12, LABEL_CHARACTER)}</text>
        {stage.value > 0 && <rect x={left} y={row * rowHeight + rowHeight * 0.16} width={first === 0 ? 0 : stage.value / first * (right - left)} height={rowHeight * 0.68} style={MARK_STYLE} fill={CHART_COLORS[0]} stroke="none" />}
      </g>)}
    </PlotSvg>
    <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-lg p-0">
      {props.chart.data.map((stage, row) => <li key={stage.id} className="flex min-w-0 flex-col gap-xs text-xs">
        <span className="text-text-secondary">{stage.label}</span>
        <span className="font-medium text-text-primary tabular-nums">{props.format(stage.value, stage.id)}</span>
        <span className="text-text-secondary">{props.labels.share}: {percentage(stage.value, first)}</span>
        {row > 0 && <span className="text-text-secondary">{props.labels.conversion}: {percentage(stage.value, props.chart.data[row - 1].value)}</span>}
      </li>)}
    </ol>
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
