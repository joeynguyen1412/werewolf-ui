import { donutSector, normalizedShares } from "./geometry"
import {
  BOUNDARY,
  formatChartPercentage,
  CHART_COLORS,
  FOCUS,
  OTHER_FILL,
  PatternDefs,
  PlotSvg,
  SECONDARY,
  SURFACE,
  TICK_STYLE,
  inspectMark,
  isActive,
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
      className="m-0 flex min-w-0 flex-1 list-none flex-col gap-sm overflow-auto p-0 text-xs text-text-secondary"
    >
      {parts.map((part, row) => (
        <li key={part.id} {...inspectMark(props, row, 0)} className="flex min-w-0 items-start gap-xs">
          <svg aria-hidden="true" width={12} height={12} className="mt-xs shrink-0">
            <rect x={1} y={1} width={10} height={10} fill={partFill(props, part)} stroke={BOUNDARY} />
          </svg>
          <span className="min-w-0 wrap-anywhere">
            <span className="text-text-primary">{part.label}</span>
            <span className="block font-mono tabular-nums">
              {props.format(part.value, part.id)} ({formatChartPercentage(props, part.share)})
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function CompositionPlot(props: PartsPlotProps) {
  const parts = itemParts(props.chart)
  let start = 0
  const inset = 2
  const width = Math.max(1, props.width - inset * 2)
  return (
    <div className="flex flex-col gap-md" style={{ height: props.height }}>
      <PlotSvg width={props.width} height={36}>
        <PatternDefs uid={props.uid} />
        {parts.map((part, row) => {
          const x = inset + (start / 100) * width
          start += part.share
          return (
            part.share > 0 && (
              <rect
                key={part.id}
                {...inspectMark(props, row, 0)}
                x={x}
                y={4}
                width={(part.share / 100) * width}
                height={28}
                fill={partFill(props, part)}
                stroke={isActive(props, row, 0) ? FOCUS : BOUNDARY}
                strokeWidth={isActive(props, row, 0) ? 3 : 1}
              />
            )
          )
        })}
      </PlotSvg>
      <PartLabels props={props} parts={parts} />
    </div>
  )
}

function DonutPlot(props: PartsPlotProps) {
  const parts = itemParts(props.chart)
  const diameter = Math.max(32, Math.min(176, props.height, props.width * 0.52))
  const radius = diameter / 2 - 4
  const inner = radius * 0.65
  let angle = 0
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  return (
    <div className="flex items-center gap-md" style={{ height: props.height }}>
      <PlotSvg width={diameter} height={diameter}>
        <PatternDefs uid={props.uid} />
        {parts.map((part, row) => {
          const start = angle
          angle += (part.share / 100) * Math.PI * 2
          return (
            part.share > 0 && (
              <path
                key={part.id}
                {...inspectMark(props, row, 0)}
                d={donutSector({
                  cx: diameter / 2,
                  cy: diameter / 2,
                  inner,
                  outer: radius,
                  start,
                  end: angle
                })}
                fill={partFill(props, part)}
                stroke={isActive(props, row, 0) ? FOCUS : BOUNDARY}
                strokeWidth={isActive(props, row, 0) ? 3 : 1}
              />
            )
          )
        })}
        <circle cx={diameter / 2} cy={diameter / 2} r={Math.max(0, inner - 1)} fill={SURFACE} />
        <text x={diameter / 2} y={diameter / 2 + 4} textAnchor="middle" fill={SECONDARY} style={TICK_STYLE}>
          {total.toString().length <= 8 ? props.format(total, "total") : ""}
        </text>
      </PlotSvg>
      <PartLabels props={props} parts={parts} />
    </div>
  )
}

function FunnelPlot(props: PartsPlotProps) {
  const first = props.chart.data[0]?.value ?? 0
  const percentage = (value: number, denominator: number) =>
    denominator === 0 ? props.labels.missing : formatChartPercentage(props, (value / denominator) * 100)
  return (
    <ol
      data-slot="chart-funnel"
      className="m-0 flex list-none flex-col gap-md overflow-auto p-0"
      style={{ height: props.height }}
    >
      {props.chart.data.map((stage, row) => (
        <li key={stage.id} {...inspectMark(props, row, 0)} className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-xs text-sm">
            <span className="text-text-primary">{stage.label}</span>
            <span className="font-mono text-text-primary tabular-nums">
              {props.format(stage.value, stage.id)}
            </span>
          </div>
          <div className="flex flex-wrap gap-sm font-mono text-xs text-text-secondary tabular-nums">
            <span>
              {props.labels.share}: {percentage(stage.value, first)}
            </span>
            <span>
              {props.labels.conversion}:{" "}
              {row === 0 ? props.labels.missing : percentage(stage.value, props.chart.data[row - 1].value)}
            </span>
          </div>
          <PlotSvg width={props.width} height={16}>
            <rect
              x={1}
              y={1}
              width={Math.max(0, props.width - 2)}
              height={14}
              fill={SURFACE}
              stroke={BOUNDARY}
            />
            {stage.value > 0 && (
              <rect
                x={1}
                y={1}
                width={first === 0 ? 0 : (stage.value / first) * Math.max(0, props.width - 2)}
                height={14}
                fill={CHART_COLORS[0]}
                stroke={isActive(props, row, 0) ? FOCUS : BOUNDARY}
                strokeWidth={isActive(props, row, 0) ? 2 : 1}
              />
            )}
          </PlotSvg>
        </li>
      ))}
    </ol>
  )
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
