import { cohortBucket, uptimeSummary } from "./geometry"
import {
  BOUNDARY,
  CHART_SOFT_COLORS,
  densityPatternId,
  densityFill,
  MARK_STYLE,
  UNOBSERVED_MARK,
  formatChartPercentage,
  CHART_COLORS,
  FOCUS,
  PlotSvg,
  SURFACE,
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
import type { ChartCohortProps, ChartPlotProps, ChartUptimeProps, ChartUptimeSample } from "./types"

type CohortPlotProps = ChartPlotProps & { chart: ChartCohortProps }
type UptimePlotProps = ChartPlotProps & { chart: ChartUptimeProps }
const DEFAULT_THRESHOLDS = [20, 40, 60, 80]

function DensityGlyph({ bucket, uid, tile = false }: { bucket: number | null; uid: string; tile?: boolean }) {
  const step = bucket === null ? 12 : 4 + bucket * 4
  return <svg data-slot="chart-density" data-bucket={bucket ?? "missing"} aria-hidden="true"
    width={tile ? "100%" : 26} height={tile ? "100%" : 18} className={tile ? "absolute inset-0" : "shrink-0"}>
    {bucket !== null && <defs><pattern id={densityPatternId(uid, bucket)} width={step} height={step} patternUnits="userSpaceOnUse">
      <rect width={step} height={step} fill={CHART_SOFT_COLORS[0]} />
      <circle cx={step / 2} cy={step / 2} r={1} fill={SURFACE} />
    </pattern></defs>}
    <rect width="100%" height="100%" style={MARK_STYLE} fill={bucket === null ? SURFACE : densityFill(uid, bucket)} />
  </svg>
}

function DensityLegend({ props }: { props: CohortPlotProps }) {
  const bounds = [0, ...(props.chart.thresholds ?? DEFAULT_THRESHOLDS), 100]
  return (
    <ul
      data-slot="chart-density-legend"
      className="m-0 flex list-none flex-wrap gap-sm p-0 text-xs text-text-secondary tabular-nums"
    >
      {bounds.slice(0, -1).map((bound, bucket) => (
        <li key={bucket} className="flex items-center gap-xs">
          <DensityGlyph bucket={bucket} uid={`${props.uid}legend${bucket}`} />
          <span>
            [{formatChartPercentage(props, bound)}, {formatChartPercentage(props, bounds[bucket + 1])}
            {bucket === bounds.length - 2 ? "]" : ")"}
          </span>
        </li>
      ))}
      <li className="flex items-center gap-xs">
        <DensityGlyph bucket={null} uid={`${props.uid}missing`} />
        <span>{props.labels.unobserved}</span>
      </li>
    </ul>
  )
}

export function CohortPlot(props: CohortPlotProps) {
  return (
    <div className="flex flex-col gap-md overflow-auto" style={{ height: props.height }}>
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
                  <span className="block whitespace-nowrap">{row.label}</span>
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
                      <DensityGlyph bucket={cohortBucket(value, props.chart.thresholds)} uid={`${props.uid}cell${rowIndex}x${column}`} tile />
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

function UptimeRow({ props, index }: { props: UptimePlotProps; index: number }) {
  const row = props.chart.data[index]
  const summary = uptimeSummary(row.samples.map((sample) => sample.availability))
  const availability =
    summary.availability === null ? props.labels.missing : formatChartPercentage(props, summary.availability)
  const coverage = uptimeCoverage(props, summary)
  const width = Math.max(props.width, row.samples.length * 8 + 2)
  const step = (width - 2) / Math.max(1, row.samples.length)
  return (
    <li className="flex flex-col gap-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-xs text-sm">
        <span className="text-text-primary">{row.label}</span>
        <span className="font-mono text-text-primary tabular-nums">{availability}</span>
      </div>
      <div className="font-mono text-xs text-text-secondary tabular-nums">{coverage}</div>
      <div className="overflow-x-auto">
        <PlotSvg width={width} height={24}>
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
        </PlotSvg>
      </div>
    </li>
  )
}

export function UptimePlot(props: UptimePlotProps) {
  return (
    <ul
      data-slot="chart-uptime"
      className="m-0 flex list-none flex-col gap-lg overflow-auto p-0"
      style={{ height: props.height }}
    >
      {props.chart.data.map((row, index) => (
        <UptimeRow key={row.id} props={props} index={index} />
      ))}
    </ul>
  )
}
