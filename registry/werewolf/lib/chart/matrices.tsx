import { cohortBucket, uptimeSummary } from "./geometry"
import {
  BOUNDARY,
  densityPatternId,
  densityFill,
  MARK_STYLE,
  UNOBSERVED_MARK,
  formatChartPercentage,
  CHART_COLORS,
  FOCUS,
  PlotSvg,
  pointerPosition,
  UPTIME_FILLS,
  UPTIME_INK,
  uptimePatternId,
  uptimeRowId,
  uptimePatternFill,
  uptimeCoverage,
  uptimeSampleTitle,
  inspectMark,
  isKeyboardActive
} from "./plot-shared"
import type { PointerEvent } from "react"
import type { ChartCohortProps, ChartPlotProps, ChartUptimeProps, ChartUptimeSample } from "./types"

type CohortPlotProps = ChartPlotProps & { chart: ChartCohortProps }
type UptimePlotProps = ChartPlotProps & { chart: ChartUptimeProps }
const DEFAULT_THRESHOLDS = [20, 40, 60, 80]

// Halftone: dots of series 1 on the neutral cell grow with each bucket, so higher retention reads as more ink.
const DOT_STEP = 6
const DOT_MIN = 0.6
const DOT_MAX = 2.6

function DensityGlyph({ bucket, levels, uid, tile = false }: { bucket: number | null; levels: number; uid: string; tile?: boolean }) {
  const radius = bucket === null ? 0 : DOT_MIN + (DOT_MAX - DOT_MIN) * bucket / Math.max(1, levels - 1)
  return <svg data-slot="chart-density" data-bucket={bucket ?? "missing"} aria-hidden="true"
    width={tile ? "100%" : 26} height={tile ? "100%" : 18} className={tile ? "absolute inset-0" : "shrink-0"}>
    {bucket !== null && <defs><pattern id={densityPatternId(uid, bucket)} width={DOT_STEP} height={DOT_STEP} patternUnits="userSpaceOnUse">
      <circle cx={DOT_STEP / 2} cy={DOT_STEP / 2} r={radius} fill={CHART_COLORS[0]} />
    </pattern></defs>}
    <rect width="100%" height="100%" style={MARK_STYLE} fill={bucket === null ? "none" : densityFill(uid, bucket)}
      stroke={BOUNDARY} strokeDasharray={bucket === null ? "2 2" : undefined} />
  </svg>
}

function DensityLegend({ props }: { props: CohortPlotProps }) {
  const bounds = [0, ...(props.chart.thresholds ?? DEFAULT_THRESHOLDS), 100]
  const levels = bounds.length - 1
  return (
    <ul
      data-slot="chart-density-legend"
      className="m-0 flex list-none flex-wrap gap-sm p-0 text-xs text-text-secondary tabular-nums"
    >
      {bounds.slice(0, -1).map((bound, bucket) => (
        <li key={bucket} className="flex items-center gap-xs">
          <DensityGlyph bucket={bucket} levels={levels} uid={`${props.uid}legend${bucket}`} />
          <span>
            [{formatChartPercentage(props, bound)}, {formatChartPercentage(props, bounds[bucket + 1])}
            {bucket === bounds.length - 2 ? "]" : ")"}
          </span>
        </li>
      ))}
      <li className="flex items-center gap-xs">
        <DensityGlyph bucket={null} levels={levels} uid={`${props.uid}missing`} />
        <span>{props.labels.unobserved}</span>
      </li>
    </ul>
  )
}

// Matrix forms size to their rows; an explicit height caps them and scrolls.
const fitted = (props: ChartPlotProps) => props.chart.height === undefined ? undefined : { maxHeight: props.height }

export function CohortPlot(props: CohortPlotProps) {
  const levels = (props.chart.thresholds ?? DEFAULT_THRESHOLDS).length + 1
  return (
    <div className="flex flex-col gap-md overflow-auto" style={fitted(props)}>
      <div className="min-h-0 shrink-0 overflow-x-auto">
        <table data-slot="chart-cohort" className="w-full table-fixed border-separate [border-spacing:var(--spacing-xs)] text-xs" style={{ minWidth: 112 + props.chart.columns.length * 72 }}>
          <caption className="sr-only">{props.chart.label}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-28 p-sm text-left font-medium text-text-secondary">
                {props.labels.cohortSize}
              </th>
              {props.chart.columns.map((column) => (
                <th key={column.id} scope="col" className="p-sm text-left font-medium text-text-secondary">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {props.chart.data.map((row, rowIndex) => (
              <tr key={row.id}>
                <th
                  scope="row"
                  className="border-t border-border p-sm text-left font-medium text-text-primary"
                >
                  <span className="block truncate" title={row.label}>{row.label}</span>
                  <span className="font-mono font-regular text-text-secondary tabular-nums">
                    {props.format(row.size, row.id)}
                  </span>
                </th>
                {row.values.map((value, column) => (
                  <td
                    key={props.chart.columns[column].id}
                    aria-label={value === null ? props.labels.unobserved : undefined}
                    {...inspectMark(props, rowIndex, column)}
                    className="min-w-18 p-0"
                    style={{
                      outline: isKeyboardActive(props, rowIndex, column) ? `2px solid ${FOCUS}` : undefined,
                      outlineOffset: -2
                    }}
                  >
                    <span className="relative flex min-h-10 items-center justify-center whitespace-nowrap p-sm">
                      <DensityGlyph bucket={cohortBucket(value, props.chart.thresholds)} levels={levels} uid={`${props.uid}cell${rowIndex}x${column}`} tile />
                      <span className="relative rounded-inner bg-background-surface px-xs text-text-primary tabular-nums">
                        {value === null
                          ? UNOBSERVED_MARK
                          : formatChartPercentage(props, value)}
                      </span>
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DensityLegend props={props} />
    </div>
  )
}

const STATUS_PATH = {
  success: "M 1 14 H 7",
  warning: "M 1 13 L 7 5",
  danger: "M 1 5 L 7 13 M 7 5 L 1 13",
  unknown: "M 1 9 H 7"
}

function UptimePatterns({ uid }: { uid: string }) {
  const statuses: ChartUptimeSample["status"][] = ["success", "warning", "danger", "unknown"]
  return (
    <defs>
      {statuses.map((status) => (
        <pattern
          id={uptimePatternId(uid, status)}
          key={status}
          width={8}
          height={18}
          patternUnits="userSpaceOnUse"
        >
          <rect width={8} height={18} fill={UPTIME_FILLS[status]} />
          <path
            d={STATUS_PATH[status]}
            stroke={UPTIME_INK[status]}
            strokeWidth={1}
            strokeDasharray={status === "unknown" ? "1 2" : undefined}
          />
        </pattern>
      ))}
    </defs>
  )
}

const UPTIME_CELL = 8

function UptimeRow({ props, index, content }: { props: UptimePlotProps; index: number; content: number }) {
  const row = props.chart.data[index]
  const summary = uptimeSummary(row.samples.map((sample) => sample.availability))
  const availability =
    summary.availability === null ? props.labels.missing : formatChartPercentage(props, summary.availability)
  const coverage = uptimeCoverage(props, summary)
  const step = (content - 2) / Math.max(1, row.samples.length)
  const interactive = props.chart.interactive ?? true
  // One row-wide target, 44px tall, picks the sample under the pointer; single cells are too small to touch.
  const inspect = (event: PointerEvent<SVGRectElement>) => {
    const point = pointerPosition(event, content, 24)
    props.onInspect({ row: index, series: Math.max(0, Math.min(row.samples.length - 1, Math.floor((point.x - 1) / step))) })
  }
  return (
    <li className="flex flex-col gap-sm">
      <div className="sticky left-0 flex flex-col gap-sm" style={{ width: props.width }}>
        <div className="flex flex-wrap items-baseline justify-between gap-xs text-sm">
          <span className="text-text-primary">{row.label}</span>
          <span className="font-mono text-text-primary tabular-nums">{availability}</span>
        </div>
        <div className="font-mono text-xs text-text-secondary tabular-nums">{coverage}</div>
      </div>
      <PlotSvg width={content} height={24}>
        <UptimePatterns uid={uptimeRowId(props.uid, index)} />
        {row.samples.map((sample, column) => (
          <rect
            key={sample.id}
            {...inspectMark(props, index, column)}
            x={1 + column * step}
            y={3}
            width={Math.max(1, step - 1)}
            height={18}
            style={MARK_STYLE}
            fill={uptimePatternFill(uptimeRowId(props.uid, index), sample.status)}
            stroke={isKeyboardActive(props, index, column) ? FOCUS : BOUNDARY}
            strokeWidth={isKeyboardActive(props, index, column) ? 2 : 1}
          >
            <title>{uptimeSampleTitle(props, sample)}</title>
          </rect>
        ))}
        {interactive && <rect data-slot="chart-interaction" x={0} y={-10} width={content} height={44} fill="none"
          pointerEvents="all" onPointerMove={inspect} onPointerDown={inspect} />}
      </PlotSvg>
    </li>
  )
}

/** All rows share one horizontal scroller, so the same period lines up in every row. */
export function UptimePlot(props: UptimePlotProps) {
  const samples = Math.max(0, ...props.chart.data.map((row) => row.samples.length))
  const content = Math.max(props.width, samples * UPTIME_CELL + 2)
  return (
    <div data-slot="chart-uptime-scroll" className="overflow-auto" style={fitted(props)}>
      <ul data-slot="chart-uptime" className="m-0 flex list-none flex-col gap-lg p-0" style={{ width: content }}>
        {props.chart.data.map((row, index) => (
          <UptimeRow key={row.id} props={props} index={index} content={content} />
        ))}
      </ul>
    </div>
  )
}
