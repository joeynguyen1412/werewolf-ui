// Written by packages/angular/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import { placeActivity } from "./geometry"
import type {
  ChartActive, ChartActivityProps, ChartCartesianProps, ChartCohortProps, ChartFormatter, ChartLabels, ChartPartsProps, ChartProps,
  ChartTimelineProps, ChartUptimeProps, ChartUptimeRow, ChartUptimeSample,
} from "./types"
import { validateActivity, validateCartesian, validateChartBase, validateCohort, validateParts, validateTimeline, validateUptime } from "./model-validation"

type ChartTable = { headers: string[]; rows: { id: string; cells: string[] }[] }
type InspectionValue = { id: string; label: string; value: string }
type Inspection = { title: string; values: InspectionValue[] }
type LegendItem = { id: string; label: string; neutral?: boolean }
const PERCENT_MAX = 100
const DEFAULT_THRESHOLDS = [20, 40, 60, 80]
const UPTIME_STATUS_ORDER: ChartUptimeSample["status"][] = ["success", "warning", "danger", "unknown"]
const TIMELINE_STATUS_LABELS = { success: "On track", warning: "At risk", danger: "Blocked", neutral: "No status" }
const DEFAULT_LABELS: ChartLabels = {
  viewData: "View data", hideData: "Hide data", loading: "Updating data", empty: "No data", missing: "Missing value",
  unobserved: "Not yet observed", invalid: "Invalid chart data", noSeries: "No visible series", zeroTotal: "Total is zero",
  value: "Value", total: "Total", cohortSize: "Cohort size", conversion: "Conversion", share: "Share", coverage: "Coverage",
  success: "Operational", warning: "Degraded", danger: "Down", unknown: "Unknown", neutral: "No status",
  start: "Start", end: "End", status: "Status", point: "Point", less: "Less", more: "More",
}

export function isCartesian(props: ChartProps): props is ChartCartesianProps {
  return props.type === "line" || props.type === "area" || props.type === "bar" || props.type === "sparkline"
}

export function validateChart(props: ChartProps): string | null {
  const base = validateChartBase(props)
  if (base) return base
  if (isCartesian(props)) return validateCartesian(props)
  switch (props.type) {
    case "composition": case "donut": case "funnel": return validateParts(props)
    case "timeline": return validateTimeline(props)
    case "cohort": return validateCohort(props)
    case "uptime": return validateUptime(props)
    case "activity": return validateActivity(props)
  }
}

export function chartLabels(overrides?: Partial<ChartLabels>): ChartLabels {
  const supplied = Object.fromEntries(Object.entries(overrides ?? {}).filter(([, value]) => typeof value === "string"))
  return { ...DEFAULT_LABELS, ...supplied }
}

function numberFormatter(locale: string | undefined, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  try {
    return new Intl.NumberFormat(locale ?? "en", options)
  } catch {
    return new Intl.NumberFormat("en", options)
  }
}

export function chartFormatter(props: ChartProps): ChartFormatter {
  if (props.formatValue) return props.formatValue
  const formatter = numberFormatter(props.locale)
  return value => formatter.format(value)
}

function dateFormatter(locale: string | undefined): Intl.DateTimeFormat {
  // UTC keeps server and client renders identical; pass formatX for another zone or format.
  const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", timeZone: "UTC" }
  try {
    return new Intl.DateTimeFormat(locale ?? "en", options)
  } catch {
    return new Intl.DateTimeFormat("en", options)
  }
}

export function chartXFormatter(props: ChartCartesianProps | ChartTimelineProps, format: ChartFormatter): (value: number) => string {
  if (props.formatX) return props.formatX
  if (props.type !== "timeline" && props.xScale === "time") {
    const date = dateFormatter(props.locale)
    return value => date.format(value)
  }
  return value => format(value, "x")
}

/** Axis tick labels: formatValue when supplied, otherwise a compact locale number that never needs truncation. */
export function chartAxisFormatter(props: ChartProps): ChartFormatter {
  if (props.formatValue) return props.formatValue
  const formatter = numberFormatter(props.locale, { notation: "compact", maximumFractionDigits: 1 })
  return value => formatter.format(value)
}

// Availability needs two decimals: 99.96% must not read as 100%. Other shares show one.
export const percentDigits = (props: ChartProps) => (props.type === "uptime" ? 2 : 1)

function percentage(props: ChartProps, value: number | null, labels: ChartLabels): string {
  if (value === null || !Number.isFinite(value)) return labels.missing
  return numberFormatter(props.locale, { style: "percent", maximumFractionDigits: percentDigits(props) }).format(value / PERCENT_MAX)
}

function measurement(value: number | null | undefined, format: ChartFormatter, id: string, labels: ChartLabels): string {
  return value === null || value === undefined || !Number.isFinite(value) ? labels.missing : format(value, id)
}

function seriesValue(values: Record<string, number | null>, id: string): number | null {
  return Object.hasOwn(values, id) ? values[id] : null
}

export function chartTable(props: ChartProps, format: ChartFormatter, labels: ChartLabels): ChartTable {
  if (isCartesian(props)) return cartesianTable(props, format, labels)
  switch (props.type) {
    case "composition": case "donut": case "funnel": return partsTable(props, format, labels)
    case "timeline": return timelineTable(props, format, labels)
    case "cohort": return cohortTable(props, format, labels)
    case "uptime": return uptimeTable(props, labels)
    case "activity": return activityTable(props, format, labels)
  }
}

function numericX(props: ChartCartesianProps): boolean {
  return props.xScale === "linear" || props.xScale === "time"
}

function cartesianTable(props: ChartCartesianProps, format: ChartFormatter, labels: ChartLabels): ChartTable {
  return {
    headers: [props.label, ...(numericX(props) ? [labels.point] : []), ...props.series.map(series => series.label)],
    rows: props.data.map(row => ({ id: row.id, cells: [row.label,
      ...(numericX(props) ? [axisValue(row.x, props, format, labels)] : []),
      ...props.series.map(series => measurement(seriesValue(row.values, series.id), format, series.id, labels))] })),
  }
}

function axisValue(value: number | undefined, props: ChartCartesianProps | ChartTimelineProps, format: ChartFormatter, labels: ChartLabels): string {
  if (value === undefined || !Number.isFinite(value)) return labels.missing
  return chartXFormatter(props, format)(value)
}

function partRates(props: ChartPartsProps, index: number, labels: ChartLabels): string[] {
  const value = props.data[index].value
  const total = props.type === "funnel" ? props.data[0]?.value : props.data.reduce((sum, item) => sum + item.value, 0)
  const share = percentage(props, total > 0 ? value / total * PERCENT_MAX : null, labels)
  if (props.type !== "funnel") return [share]
  const previous = props.data[index - 1]?.value
  return [share, percentage(props, previous > 0 ? value / previous * PERCENT_MAX : null, labels)]
}

function partsTable(props: ChartPartsProps, format: ChartFormatter, labels: ChartLabels): ChartTable {
  return {
    headers: [props.label, labels.value, labels.share, ...(props.type === "funnel" ? [labels.conversion] : [])],
    rows: props.data.map((item, index) => ({ id: item.id,
      cells: [item.label, measurement(item.value, format, item.id, labels), ...partRates(props, index, labels)] })),
  }
}

export function timelineStatus(props: ChartTimelineProps, index: number, labels: ChartLabels): string {
  const item = props.data[index]
  const status = item.status ?? "neutral"
  return item.statusLabel ?? props.labels?.[status] ?? TIMELINE_STATUS_LABELS[status] ?? labels.neutral
}

function timelineTable(props: ChartTimelineProps, format: ChartFormatter, labels: ChartLabels): ChartTable {
  return {
    headers: [props.label, labels.start, labels.end, labels.status],
    rows: props.data.map((item, index) => ({ id: item.id, cells: [item.label,
      axisValue(item.start, props, format, labels), axisValue(item.end, props, format, labels), timelineStatus(props, index, labels)] })),
  }
}

function cohortValue(props: ChartCohortProps, value: number | null | undefined, labels: ChartLabels): string {
  return value === null || value === undefined ? labels.unobserved : percentage(props, value, labels)
}

function cohortTable(props: ChartCohortProps, format: ChartFormatter, labels: ChartLabels): ChartTable {
  return {
    headers: [props.label, labels.cohortSize, ...props.columns.map(column => column.label)],
    rows: props.data.map(row => ({ id: row.id, cells: [row.label, measurement(row.size, format, row.id, labels),
      ...row.values.map(value => cohortValue(props, value, labels))] })),
  }
}

function uptimeSummary(row: ChartUptimeRow): { availability: number | null; known: number; total: number } {
  const values = row.samples.flatMap(sample => sample.status !== "unknown" && sample.availability !== null && Number.isFinite(sample.availability) ? [sample.availability] : [])
  return { availability: values.length ? values.reduce((mean, value) => mean + value / values.length, 0) : null,
    known: values.length, total: row.samples.length }
}

function uptimeCoverage(props: ChartUptimeProps, row: ChartUptimeRow, labels: ChartLabels): string {
  const { known, total } = uptimeSummary(row)
  const fraction = numberFormatter(props.locale)
  return `${fraction.format(known)}/${fraction.format(total)} (${percentage(props, total ? known / total * PERCENT_MAX : null, labels)})`
}

function activityTable(props: ChartActivityProps, format: ChartFormatter, labels: ChartLabels): ChartTable {
  const days = [...props.data].sort((left, right) => left.date < right.date ? -1 : left.date > right.date ? 1 : 0)
  return {
    headers: [props.label, labels.value],
    rows: days.map(day => ({ id: day.id, cells: [day.label, day.value === null ? labels.unobserved : format(day.value, day.id)] })),
  }
}

export function activityHeading(props: ChartActivityProps): string {
  const total = props.data.reduce((sum, day) => sum + (day.value ?? 0), 0)
  return `${chartFormatter(props)(total, "total")} ${props.label}`
}

function uptimeTable(props: ChartUptimeProps, labels: ChartLabels): ChartTable {
  return {
    headers: [props.label, ...(props.data[0]?.samples.map(sample => sample.label) ?? []), labels.value, labels.coverage],
    rows: props.data.map(row => ({ id: row.id, cells: [row.label,
      ...row.samples.map(sample => `${labels[sample.status]}: ${percentage(props, sample.availability, labels)}`),
      percentage(props, uptimeSummary(row).availability, labels), uptimeCoverage(props, row, labels)] })),
  }
}

export function chartLegend(props: ChartProps): LegendItem[] {
  if (isCartesian(props)) return props.series.map(({ id, label }) => ({ id, label }))
  switch (props.type) {
    case "composition": case "donut": return props.data.map(({ id, label, role }) => role === "other" ? { id, label, neutral: true } : { id, label })
    case "funnel": return props.data.map(({ id, label }) => ({ id, label }))
    case "timeline": return timelineLegend(props)
    case "cohort": return cohortLegend(props)
    case "uptime": {
      const labels = chartLabels(props.labels)
      return UPTIME_STATUS_ORDER.map(id => ({ id, label: labels[id], ...(id === "unknown" ? { neutral: true } : {}) }))
    }
    case "activity": return []
  }
}

function timelineLegend(props: ChartTimelineProps): LegendItem[] {
  const seen = new Set<string>()
  return props.data.flatMap(item => {
    const id = item.status ?? "series"
    if (seen.has(id)) return []
    seen.add(id)
    return [{ id, label: item.status ? props.labels?.[item.status] ?? TIMELINE_STATUS_LABELS[item.status] : props.label,
      ...(id === "neutral" ? { neutral: true } : {}) }]
  })
}

function cohortLegend(props: ChartCohortProps): LegendItem[] {
  const labels = chartLabels(props.labels)
  const bounds = [0, ...(props.thresholds ?? DEFAULT_THRESHOLDS), PERCENT_MAX]
  return [...bounds.slice(1).map((upper, index) => ({ id: `bucket-${index}`, label:
    `${percentage(props, bounds[index], labels)} ≤ ${labels.value} ${index === bounds.length - 2 ? "≤" : "<"} ${percentage(props, upper, labels)}` })),
  { id: "unobserved", label: labels.unobserved, neutral: true }]
}

export function chartInspection(props: ChartProps, active: ChartActive, format: ChartFormatter, labels: ChartLabels): Inspection {
  if (props.type === "activity") return activityInspection(props, active, format, labels)
  if (!Number.isInteger(active.row) || active.row < 0 || active.row >= props.data.length) return { title: props.label, values: [] }
  if (isCartesian(props)) return cartesianInspection(props, active, format, labels)
  switch (props.type) {
    case "composition": case "donut": case "funnel": return partsInspection(props, active, format, labels)
    case "timeline": return tableInspection(timelineTable(props, format, labels), active.row)
    case "cohort": return cohortInspection(props, active, format, labels)
    case "uptime": return uptimeInspection(props, active, labels)
  }
}

function cartesianInspection(props: ChartCartesianProps, active: ChartActive, format: ChartFormatter, labels: ChartLabels): Inspection {
  const row = props.data[active.row]
  const hidden = new Set(props.hiddenSeries ?? props.defaultHiddenSeries ?? [])
  return { title: row.label, values: [
    ...(numericX(props) ? [{ id: "x", label: labels.point, value: axisValue(row.x, props, format, labels) }] : []),
    ...props.series.filter(series => !hidden.has(series.id)).map(series => ({ id: series.id, label: series.label,
      value: measurement(seriesValue(row.values, series.id), format, series.id, labels) })),
  ] }
}

function partsInspection(props: ChartPartsProps, active: ChartActive, format: ChartFormatter, labels: ChartLabels): Inspection {
  const item = props.data[active.row]
  const rates = partRates(props, active.row, labels)
  return { title: item.label, values: [
    { id: item.id, label: labels.value, value: measurement(item.value, format, item.id, labels) },
    { id: `${item.id}-share`, label: labels.share, value: rates[0] },
    ...(props.type === "funnel" ? [{ id: `${item.id}-conversion`, label: labels.conversion, value: rates[1] }] : []),
  ] }
}

function tableInspection(table: ChartTable, rowIndex: number): Inspection {
  const row = table.rows[rowIndex]
  return { title: row.cells[0], values: row.cells.slice(1).map((value, index) => ({ id: `${row.id}-${index}`, label: table.headers[index + 1], value })) }
}

function cohortInspection(props: ChartCohortProps, active: ChartActive, format: ChartFormatter, labels: ChartLabels): Inspection {
  const row = props.data[active.row]
  const column = props.columns[active.series]
  if (!column) return { title: row.label, values: [] }
  return { title: `${row.label}, ${column.label}`, values: [
    { id: `${row.id}-size`, label: labels.cohortSize, value: measurement(row.size, format, row.id, labels) },
    { id: column.id, label: column.label, value: cohortValue(props, row.values[active.series], labels) },
  ] }
}

function activityInspection(props: ChartActivityProps, active: ChartActive, format: ChartFormatter, labels: ChartLabels): Inspection {
  const placed = placeActivity(props.data, props.weekStartsOn === 1 ? 1 : 0)
  const cell = placed.cells[active.row]?.[active.series]
  if (!cell) return { title: props.label, values: [] }
  return { title: cell.label, values: [{ id: cell.id, label: labels.value, value: cell.value === null ? labels.unobserved : format(cell.value, cell.id) }] }
}

function uptimeInspection(props: ChartUptimeProps, active: ChartActive, labels: ChartLabels): Inspection {
  const row = props.data[active.row]
  const sample = row.samples[active.series]
  if (!sample) return { title: row.label, values: [] }
  return { title: `${row.label}, ${sample.label}`, values: [
    { id: `${sample.id}-status`, label: labels.status, value: labels[sample.status] },
    { id: sample.id, label: labels.value, value: percentage(props, sample.availability, labels) },
    { id: `${row.id}-coverage`, label: labels.coverage, value: uptimeCoverage(props, row, labels) },
  ] }
}

export function chartGrid(props: ChartProps): { rows: number; columns: number } {
  const rows = props.data.length
  if (isCartesian(props)) return { rows, columns: Math.max(1, props.series.length) }
  if (props.type === "cohort") return { rows, columns: Math.max(1, props.columns.length) }
  if (props.type === "uptime") return { rows, columns: Math.max(1, props.data[0]?.samples.length ?? 0) }
  if (props.type === "activity") return { rows: 7, columns: Math.max(1, placeActivity(props.data, props.weekStartsOn === 1 ? 1 : 0).weeks) }
  return { rows, columns: 1 }
}
