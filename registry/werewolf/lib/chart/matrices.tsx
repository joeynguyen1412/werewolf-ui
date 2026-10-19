import { activityLevel, CALENDAR_CELL, CALENDAR_GAP, cohortBucket, placeActivity, uptimeSummary } from "./geometry"
import {
  ACTIVITY_EMPTY,
  ACTIVITY_FILL,
  ACTIVITY_STRENGTH,
  BOUNDARY,
  MARK_STYLE,
  UNOBSERVED_MARK,
  formatChartPercentage,
  CHART_COLORS,
  FOCUS,
  PlotSvg,
  SECONDARY,
  TICK_STYLE,
  pointerPosition,
  UPTIME_FILLS,
  uptimeCoverage,
  uptimeSampleTitle,
  inspectMark,
  isKeyboardActive
} from "./plot-shared"
import type { PointerEvent } from "react"
import type { ChartActivityProps, ChartCohortProps, ChartPlotProps, ChartUptimeProps } from "./types"

type CohortPlotProps = ChartPlotProps & { chart: ChartCohortProps }
type UptimePlotProps = ChartPlotProps & { chart: ChartUptimeProps }
type ActivityPlotProps = ChartPlotProps & { chart: ChartActivityProps }
const STEP = CALENDAR_CELL + CALENDAR_GAP
const DEFAULT_THRESHOLDS = [20, 40, 60, 80]

// Heat scale: one hue (series 1) whose fill grows stronger with each band. The value text sits directly on it;
// the strongest step stays light enough for primary text in both themes.
const HEAT_MIN = 0.08
const HEAT_MAX = 0.56

function heatOpacity(bucket: number, levels: number): number {
  return HEAT_MIN + (HEAT_MAX - HEAT_MIN) * bucket / Math.max(1, levels - 1)
}

function DensityGlyph({ bucket, levels, tile = false }: { bucket: number | null; levels: number; uid?: string; tile?: boolean }) {
  return <svg data-slot="chart-density" data-bucket={bucket ?? "missing"} aria-hidden="true"
    width={tile ? "100%" : 16} height={tile ? "100%" : 12} className={tile ? "absolute inset-0" : "shrink-0"}>
    <rect width="100%" height="100%" style={MARK_STYLE}
      fill={bucket === null ? "none" : CHART_COLORS[0]} fillOpacity={bucket === null ? undefined : heatOpacity(bucket, levels)}
      stroke={bucket === null ? BOUNDARY : "none"} strokeWidth={2} strokeDasharray={bucket === null ? "3 3" : undefined} />
  </svg>
}

function DensityLegend({ props }: { props: CohortPlotProps }) {
  const bounds = [0, ...(props.chart.thresholds ?? DEFAULT_THRESHOLDS), 100]
  const levels = bounds.length - 1
  return (
    <ul
      data-slot="chart-density-legend"
      className="m-0 flex list-none flex-wrap gap-x-md gap-y-sm p-0 text-xs text-text-secondary tabular-nums"
    >
      {bounds.slice(0, -1).map((bound, bucket) => (
        <li key={bucket} className="flex items-center gap-xs">
          <DensityGlyph bucket={bucket} levels={levels} uid={`${props.uid}legend${bucket}`} />
          <span>
            {formatChartPercentage(props, bound)}–{formatChartPercentage(props, bounds[bucket + 1])}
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
                  className="p-sm text-left font-medium text-text-primary"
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
                      <span className="relative text-text-primary tabular-nums">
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

function UptimeRow({ props, index, strip }: { props: UptimePlotProps; index: number; strip: number }) {
  const row = props.chart.data[index]
  const summary = uptimeSummary(row.samples.map((sample) => sample.availability))
  const availability =
    summary.availability === null ? props.labels.missing : formatChartPercentage(props, summary.availability)
  const coverage = uptimeCoverage(props, summary)
  const interactive = props.chart.interactive ?? true
  // One row-wide target, 44px tall, picks the sample under the pointer; single cells are too small to touch.
  const inspect = (event: PointerEvent<SVGRectElement>) => {
    const point = pointerPosition(event, strip, CALENDAR_CELL)
    props.onInspect({ row: index, series: Math.max(0, Math.min(row.samples.length - 1, Math.floor(point.x / STEP))) })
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
      <PlotSvg width={strip} height={CALENDAR_CELL}>
        {row.samples.map((sample, column) => (
          <rect
            key={sample.id}
            {...inspectMark(props, index, column)}
            x={column * STEP}
            y={0}
            width={CALENDAR_CELL}
            height={CALENDAR_CELL}
            style={MARK_STYLE}
            fill={UPTIME_FILLS[sample.status]}
            stroke={isKeyboardActive(props, index, column) ? FOCUS : sample.status === "unknown" ? BOUNDARY : "none"}
            strokeWidth={isKeyboardActive(props, index, column) ? 2 : 1}
            strokeDasharray={sample.status === "unknown" && !isKeyboardActive(props, index, column) ? "2 2" : undefined}
          >
            <title>{uptimeSampleTitle(props, sample)}</title>
          </rect>
        ))}
        {interactive && <rect data-slot="chart-interaction" x={0} y={(CALENDAR_CELL - 44) / 2} width={strip} height={44} fill="none"
          pointerEvents="all" onPointerMove={inspect} onPointerDown={inspect} />}
      </PlotSvg>
    </li>
  )
}

/** All rows share one horizontal scroller, so the same period lines up in every row. */
export function UptimePlot(props: UptimePlotProps) {
  const samples = Math.max(0, ...props.chart.data.map((row) => row.samples.length))
  const strip = Math.max(STEP, samples * STEP)
  const content = Math.max(props.width, strip)
  return (
    <div data-slot="chart-uptime-scroll" className="overflow-auto" style={fitted(props)}>
      <ul data-slot="chart-uptime" className="m-0 flex list-none flex-col gap-lg p-0" style={{ width: content }}>
        {props.chart.data.map((row, index) => (
          <UptimeRow key={row.id} props={props} index={index} strip={strip} />
        ))}
      </ul>
    </div>
  )
}

const MONTH_ROW = 18
const WEEKDAY_LABEL = 36
const DAY_MS = 86_400_000

function utcFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat(locale ?? "en", { ...options, timeZone: "UTC" })
  } catch {
    return new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" })
  }
}

export function ActivityPlot(props: ActivityPlotProps) {
  const weekStartsOn = props.chart.weekStartsOn === 1 ? 1 : 0
  const placed = placeActivity(props.chart.data, weekStartsOn)
  const months = utcFormat(props.chart.locale, { month: "short" })
  const weekdays = utcFormat(props.chart.locale, { weekday: "short" })
  const monthMarks: { week: number; text: string }[] = []
  let previousMonth = ""
  for (let week = 0; week < placed.weeks; week++) {
    const time = placed.origin + week * 7 * DAY_MS
    const date = new Date(time)
    const key = String(date.getUTCFullYear()) + String(date.getUTCMonth())
    if (key === previousMonth) continue
    monthMarks.push({ week, text: months.format(time) })
    previousMonth = key
  }
  const visibleMonths = monthMarks.filter((mark, index) => {
    const next = monthMarks[index + 1]
    return !next || next.week - mark.week >= 2
  })
  const gridWidth = Math.max(STEP, placed.weeks * STEP)
  const height = MONTH_ROW + 7 * STEP
  const interactive = props.chart.interactive ?? true
  const inspect = (event: PointerEvent<SVGRectElement>) => {
    const point = pointerPosition(event, gridWidth, height)
    const week = Math.floor(point.x / STEP)
    const weekday = Math.floor((point.y - MONTH_ROW) / STEP)
    props.onInspect(placed.cells[weekday]?.[week] ? { row: weekday, series: week } : null)
  }
  return (
    <div data-slot="chart-activity" className="flex min-w-0 flex-col gap-sm rounded-container border border-border p-md">
      <div className="flex min-w-0 items-start">
        <PlotSvg width={WEEKDAY_LABEL} height={height}>
          {placed.cells.map((_, weekday) => {
            const time = placed.origin + weekday * DAY_MS
            if (![1, 3, 5].includes(new Date(time).getUTCDay())) return null
            return <text key={weekday} x={WEEKDAY_LABEL - 8} y={MONTH_ROW + weekday * STEP + CALENDAR_CELL / 2} textAnchor="end" dominantBaseline="central" fill={SECONDARY} style={TICK_STYLE}>{weekdays.format(time)}</text>
          })}
        </PlotSvg>
        <div data-slot="chart-activity-scroll" className="min-w-0 flex-1 overflow-auto" style={fitted(props)}>
          <PlotSvg width={gridWidth} height={height}>
            {visibleMonths.map((mark) => (
              <text key={mark.week} x={mark.week * STEP} y={12} fill={SECONDARY} style={TICK_STYLE}>{mark.text}</text>
            ))}
            {placed.cells.map((row, weekday) => (
              <g key={weekday}>
                {row.map((cell, week) => {
                  const level = cell ? activityLevel(cell.value, placed.maximum) : null
                  const x = week * STEP
                  const y = MONTH_ROW + weekday * STEP
                  if (!cell) return <rect key={week} x={x} y={y} width={CALENDAR_CELL} height={CALENDAR_CELL} style={MARK_STYLE} fill={ACTIVITY_EMPTY} />
                  return (
                    <rect
                      key={cell.id}
                      {...inspectMark(props, weekday, week)}
                      data-level={level ?? "missing"}
                      x={x}
                      y={y}
                      width={CALENDAR_CELL}
                      height={CALENDAR_CELL}
                      style={MARK_STYLE}
                      fill={level === null ? "none" : level === 0 ? ACTIVITY_EMPTY : ACTIVITY_FILL}
                      fillOpacity={level !== null && level > 0 ? ACTIVITY_STRENGTH[level - 1] : undefined}
                      stroke={isKeyboardActive(props, weekday, week) ? FOCUS : level === null ? BOUNDARY : "none"}
                      strokeWidth={isKeyboardActive(props, weekday, week) ? 2 : 1}
                      strokeDasharray={level === null && !isKeyboardActive(props, weekday, week) ? "2 2" : undefined}
                    >
                      <title>{cell.label}</title>
                    </rect>
                  )
                })}
              </g>
            ))}
            {interactive && <rect data-slot="chart-interaction" x={0} y={MONTH_ROW} width={gridWidth} height={7 * STEP} fill="none" pointerEvents="all" onPointerMove={inspect} onPointerDown={inspect} />}
          </PlotSvg>
        </div>
      </div>
      <div data-slot="chart-activity-legend" className="flex items-center justify-end gap-xs text-xs text-text-secondary">
        <span>{props.labels.less}</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <svg key={level} width={CALENDAR_CELL} height={CALENDAR_CELL} aria-hidden="true">
            <rect width={CALENDAR_CELL} height={CALENDAR_CELL} style={MARK_STYLE} fill={level === 0 ? ACTIVITY_EMPTY : ACTIVITY_FILL} fillOpacity={level === 0 ? undefined : ACTIVITY_STRENGTH[level - 1]} />
          </svg>
        ))}
        <span>{props.labels.more}</span>
      </div>
    </div>
  )
}
