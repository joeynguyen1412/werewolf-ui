// Written by packages/angular/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import { parseActivityDate } from "./geometry"
import type {
  ChartActivityProps, ChartCartesianProps, ChartCohortProps, ChartPartsProps, ChartProps, ChartTimelineProps, ChartUptimeProps,
} from "./types"

const MAX_SERIES = 8
const PERCENT_MAX = 100
const COHORT_BOUND_COUNT = 4
const TIMELINE_STATUSES = new Set(["neutral", "success", "warning", "danger"])
const UPTIME_STATUSES = new Set(["success", "warning", "danger", "unknown"])

export function validateChartBase(props: ChartProps): string | null {
  if (typeof props.label !== "string" || !props.label.trim()) return "Provide a nonempty chart label."
  if (!Array.isArray(props.data)) return "Chart data must be an array."
  if (props.height !== undefined && (!Number.isFinite(props.height) || props.height <= 0)) return "Chart height must be a positive finite number."
  try {
    new Intl.NumberFormat(props.locale ?? "en")
  } catch {
    return "Provide a valid number-formatting locale."
  }
  return validateIdentities(props.data, "Rows")
}

function validateIdentities(items: readonly { id: string; label: string }[], name: string): string | null {
  const ids = new Set<string>()
  for (const item of items) {
    if (!item || typeof item.id !== "string" || !item.id.trim()) return `${name} require nonempty ids.`
    if (typeof item.label !== "string" || !item.label.trim()) return `${name} require nonempty labels.`
    if (ids.has(item.id)) return `${name} require unique ids.`
    ids.add(item.id)
  }
  return null
}

function finiteRange(range: [number, number]): boolean {
  return Array.isArray(range) && range.length === 2 && range.every(Number.isFinite) && range[0] < range[1]
}

function finitePercent(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= PERCENT_MAX
}

function isStacked(props: ChartCartesianProps): boolean {
  return (props.type === "area" && props.stack === "normal") || (props.type === "bar" && props.layout === "stacked")
}

function requiresNonnegative(props: ChartCartesianProps): boolean {
  return (props.type === "area" && props.stack === "normal") || (props.type === "bar" && props.layout === "percentage")
}

function rowValues(props: ChartCartesianProps, values: Record<string, number | null>): number[] {
  return props.series.flatMap(series => {
    const value = Object.hasOwn(values, series.id) ? values[series.id] : null
    return value === null ? [] : [value]
  })
}

export function validateCartesian(props: ChartCartesianProps): string | null {
  if (!Array.isArray(props.series)) return "Chart series must be an array."
  const identities = validateIdentities(props.series, "Series")
  if (identities) return identities
  if (props.series.length > MAX_SERIES) return "Use at most eight colored series."
  if (props.type === "sparkline" && props.series.length !== 1) return "A sparkline requires exactly one series."
  const data = validateCartesianRows(props)
  if (data) return data
  return validateDomain(props)
}

function validateCartesianRows(props: ChartCartesianProps): string | null {
  let previous = -Infinity
  for (const row of props.data) {
    if (!row.values || typeof row.values !== "object" || Array.isArray(row.values)) return "Each row requires series values."
    if (Object.values(row.values).some(value => value !== null && !Number.isFinite(value))) return "Series values must be finite numbers or null."
    if (row.x !== undefined && !Number.isFinite(row.x)) return "Each x value must be finite."
    if (props.xScale && props.xScale !== "category") {
      if (row.x === undefined || !Number.isFinite(row.x)) return "Numeric axes require a finite x value for every row."
      if (row.x <= previous) return "Numeric x values must be strictly ascending."
      previous = row.x
    }
    const values = rowValues(props, row.values)
    if (requiresNonnegative(props) && values.some(value => value < 0)) return "This layout requires nonnegative values."
    if (props.type === "bar" && props.layout === "percentage" && !Number.isFinite(values.reduce((sum, value) => sum + value, 0))) return "Percentage totals must be finite."
  }
  return null
}

function cartesianBounds(props: ChartCartesianProps): [number, number] {
  if (props.type === "bar" && props.layout === "percentage") return [0, PERCENT_MAX]
  let minimum = Infinity
  let maximum = -Infinity
  for (const row of props.data) {
    const values = rowValues(props, row.values)
    const bounds = isStacked(props) ? signedTotals(values) : values
    for (const value of bounds) {
      minimum = Math.min(minimum, value)
      maximum = Math.max(maximum, value)
    }
  }
  return [minimum, maximum]
}

function signedTotals(values: number[]): [number, number] {
  return [values.filter(value => value < 0).reduce((sum, value) => sum + value, 0),
    values.filter(value => value >= 0).reduce((sum, value) => sum + value, 0)]
}

function validateDomain(props: ChartCartesianProps): string | null {
  const [minimum, maximum] = cartesianBounds(props)
  if ((minimum !== Infinity && !Number.isFinite(minimum)) || (maximum !== -Infinity && !Number.isFinite(maximum))) return "Stack totals must be finite."
  if (!props.domain) return null
  if (!finiteRange(props.domain)) return "The value domain must be a finite ascending pair."
  if (props.type === "bar" && (props.domain[0] > 0 || props.domain[1] < 0)) return "A bar domain must include zero."
  if (props.domain[0] > minimum || props.domain[1] < maximum) return "The value domain must contain all values and stack totals."
  return null
}

export function validateParts(props: ChartPartsProps): string | null {
  if (props.data.some(item => !Number.isFinite(item.value))) return "Item values must be finite numbers."
  if (props.data.some(item => item.value < 0)) return "Item values must be nonnegative."
  if (props.data.some(item => item.role !== undefined && item.role !== "series" && item.role !== "other")) return "Item roles must be series or other."
  if (props.type === "funnel") return validateFunnel(props)
  if (props.data.filter(item => item.role !== "other").length > MAX_SERIES) return "Use at most eight colored categories."
  if (!Number.isFinite(props.data.reduce((sum, item) => sum + item.value, 0))) return "The item total must be finite."
  return null
}

function validateFunnel(props: ChartPartsProps): string | null {
  if (props.data.some(item => item.role === "other")) return "Other is only available to composition and donut."
  if (props.data.some((item, index) => index > 0 && item.value > props.data[index - 1].value)) return "Funnel stages must be non-increasing."
  return null
}

export function validateTimeline(props: ChartTimelineProps): string | null {
  if (!finiteRange(props.range)) return "The timeline range must be a finite ascending pair."
  if (props.marker && !Number.isFinite(props.marker.value)) return "The marker position must be finite."
  for (const item of props.data) {
    if (!Number.isFinite(item.start) || !Number.isFinite(item.end)) return "Timeline endpoints must be finite."
    if (item.start > item.end || item.start < props.range[0] || item.end > props.range[1]) return "Timeline entries must fit the range and start no later than they end."
    if (item.status !== undefined && !TIMELINE_STATUSES.has(item.status)) return "Timeline entries require a recognized status."
  }
  return null
}

export function validateCohort(props: ChartCohortProps): string | null {
  if (!Array.isArray(props.columns)) return "Cohort columns must be an array."
  const identities = validateIdentities(props.columns, "Columns")
  if (identities) return identities
  const thresholds = props.thresholds
  if (thresholds && (!Array.isArray(thresholds) || thresholds.length !== COHORT_BOUND_COUNT || thresholds.some((bound, index) =>
    !Number.isFinite(bound) || bound <= 0 || bound >= PERCENT_MAX || (index > 0 && bound <= thresholds[index - 1])))) return "Cohort thresholds must be four strictly increasing bounds inside (0, 100)."
  for (const row of props.data) {
    if (!Number.isInteger(row.size) || row.size < 0) return "Cohort size must be a nonnegative integer."
    if (!Array.isArray(row.values) || row.values.length !== props.columns.length) return "Each cohort row requires one value per column."
    for (const value of row.values) {
      if (value !== null && !finitePercent(value)) return "Cohort values must be null or percentages from 0 through 100."
    }
  }
  return null
}

export function validateUptime(props: ChartUptimeProps): string | null {
  const first = props.data[0]?.samples
  for (const row of props.data) {
    if (!Array.isArray(row.samples)) return "Uptime samples must be an array."
    const identities = validateIdentities(row.samples, "Samples")
    if (identities) return identities
    const availability = validateUptimeAvailability(row.samples)
    if (availability) return availability
    if (!first || row.samples.length !== first.length || row.samples.some((sample, index) => sample.id !== first[index].id || sample.label !== first[index].label)) return "Uptime sample ids and labels must align across rows."
  }
  return null
}

export function validateActivity(props: ChartActivityProps): string | null {
  if (props.weekStartsOn !== undefined && props.weekStartsOn !== 0 && props.weekStartsOn !== 1) return "Activity weeks start on Sunday (0) or Monday (1)."
  const dates = new Set<string>()
  for (const day of props.data) {
    if (parseActivityDate(day.date) === null) return "Activity dates must be real YYYY-MM-DD days."
    if (dates.has(day.date)) return "Activity dates must be unique."
    dates.add(day.date)
    if (day.value !== null && (!Number.isFinite(day.value) || day.value < 0)) return "Activity values must be null or finite numbers from 0 up."
  }
  return null
}

function validateUptimeAvailability(samples: ChartUptimeProps["data"][number]["samples"]): string | null {
  for (const sample of samples) {
    if (!UPTIME_STATUSES.has(sample.status)) return "Uptime samples require a recognized status."
    if (sample.status === "unknown" && sample.availability !== null) return "Unknown uptime requires null availability."
    if (sample.status !== "unknown" && (sample.availability === null || !finitePercent(sample.availability))) return "Known uptime requires finite availability from 0 through 100."
  }
  return null
}
