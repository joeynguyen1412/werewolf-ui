export type ChartPoint = { x: number; y: number }
export type ChartDomain = readonly [number, number]
export type ChartStack = { start: number; end: number }

export function scaleLinear(value: number, domain: ChartDomain, range: ChartDomain): number {
  const originalDistance = domain[1] - domain[0]
  const originalOffset = value - domain[0]
  const magnitude = Math.max(Math.abs(domain[0]), Math.abs(domain[1]), Math.abs(value)) || 1
  const start = domain[0] / magnitude
  const distance = domain[1] / magnitude - start
  const proportion = originalDistance === 0 ? 0.5 : Number.isFinite(originalDistance) && Number.isFinite(originalOffset)
    ? originalOffset / originalDistance : (value / magnitude - start) / distance
  return range[0] * (1 - proportion) + range[1] * proportion
}

export const domainMidpoint = (domain: ChartDomain) => domain[0] / 2 + domain[1] / 2

export function valueDomain(values: Array<number | null>, includeZero: boolean): [number, number] {
  const finite = values.filter((value): value is number => value !== null && Number.isFinite(value))
  if (!finite.length) return [0, 1]
  let min = includeZero ? 0 : Infinity
  let max = includeZero ? 0 : -Infinity
  for (const value of finite) { min = Math.min(min, value); max = Math.max(max, value) }
  if (min === max) {
    if (min === 0) return [0, 1]
    const padding = Math.abs(min) * 0.1 || Number.MIN_VALUE
    if (Number.isFinite(min - padding)) min -= padding
    if (Number.isFinite(max + padding)) max += padding
  }
  return [min, max]
}

export function normalizedShares(values: Array<number | null>): Array<number | null> {
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  return values.map((value) => (value === null ? null : total === 0 ? 0 : (value / total) * 100))
}

export function stackValues(values: Array<number | null>): Array<ChartStack | null> {
  let positive = 0
  let negative = 0
  return values.map((value) => {
    if (value === null) return null
    const start = value < 0 ? negative : positive
    const end = start + value
    if (value < 0) negative = end
    else positive = end
    return { start, end }
  })
}

export function lineSegments(points: Array<ChartPoint | null>): ChartPoint[][] {
  const segments: ChartPoint[][] = []
  let current: ChartPoint[] = []
  for (const point of points) {
    if (point === null) {
      if (current.length) segments.push(current)
      current = []
    } else current.push(point)
  }
  if (current.length) segments.push(current)
  return segments
}

export function linePath(points: ChartPoint[]): string {
  return points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ")
}

export type DonutSector = { cx: number; cy: number; inner: number; outer: number; start: number; end: number }
const FULL_CIRCLE = Math.PI * 2

function radialPoint(cx: number, cy: number, radius: number, angle: number): string {
  return `${cx + radius * Math.cos(angle - Math.PI / 2)} ${cy + radius * Math.sin(angle - Math.PI / 2)}`
}

export function donutSector(sector: DonutSector): string {
  const { cx, cy, inner, outer, start, end } = sector
  if (end <= start || outer <= 0) return ""
  const point = (radius: number, angle: number) => radialPoint(cx, cy, radius, angle)
  if (end - start >= FULL_CIRCLE - Number.EPSILON * 8) {
    const middle = start + Math.PI
    return `M ${point(outer, start)} A ${outer} ${outer} 0 1 1 ${point(outer, middle)} A ${outer} ${outer} 0 1 1 ${point(outer, end)} L ${point(inner, end)} A ${inner} ${inner} 0 1 0 ${point(inner, middle)} A ${inner} ${inner} 0 1 0 ${point(inner, start)} Z`
  }
  const large = end - start > Math.PI ? 1 : 0
  return `M ${point(outer, start)} A ${outer} ${outer} 0 ${large} 1 ${point(outer, end)} L ${point(inner, end)} A ${inner} ${inner} 0 ${large} 0 ${point(inner, start)} Z`
}

export function timelinePosition(value: number, domain: ChartDomain, range: ChartDomain): number | null {
  return value < domain[0] || value > domain[1] ? null : scaleLinear(value, domain, range)
}

export function cohortBucket(
  value: number | null,
  thresholds: readonly number[] = [20, 40, 60, 80]
): number | null {
  if (value === null) return null
  return thresholds.filter((threshold) => value >= threshold).length
}

export function uptimeSummary(values: Array<number | null>): {
  availability: number | null
  known: number
  total: number
} {
  const known = values.filter((value): value is number => value !== null)
  return {
    availability: known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null,
    known: known.length,
    total: values.length
  }
}

export const CALENDAR_CELL = 11
export const CALENDAR_GAP = 3
const DAY_MS = 86_400_000
const ACTIVITY_BANDS = 4

export function parseActivityDate(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const time = Date.UTC(year, month - 1, day)
  const date = new Date(time)
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return time
}

export function activityLevel(value: number | null, maximum: number): number | null {
  if (value === null) return null
  if (value <= 0 || maximum <= 0) return 0
  return Math.min(ACTIVITY_BANDS, Math.max(1, Math.ceil((value / maximum) * ACTIVITY_BANDS)))
}

export type ActivityCell = { id: string; label: string; date: string; value: number | null; time: number }
export type ActivityPlacement = {
  weeks: number
  origin: number
  maximum: number
  total: number
  cells: Array<Array<ActivityCell | null>>
}

export function placeActivity(
  days: readonly { id: string; label: string; date: string; value: number | null }[],
  weekStartsOn: 0 | 1
): ActivityPlacement {
  const dated = days.flatMap((day) => {
    const time = parseActivityDate(day.date)
    return time === null ? [] : [{ ...day, time }]
  })
  const times = dated.map((day) => day.time)
  const origin = times.length ? startOfWeek(Math.min(...times), weekStartsOn) : 0
  const end = times.length ? startOfWeek(Math.max(...times), weekStartsOn) : 0
  const weeks = times.length ? Math.round((end - origin) / (7 * DAY_MS)) + 1 : 0
  const byTime = new Map(dated.map((day) => [day.time, day]))
  const cells = Array.from({ length: 7 }, (_, weekday) =>
    Array.from({ length: weeks }, (_, week) => byTime.get(origin + (week * 7 + weekday) * DAY_MS) ?? null))
  const known = dated.flatMap((day) => (day.value === null ? [] : [day.value]))
  return {
    weeks,
    origin,
    maximum: known.reduce((max, value) => Math.max(max, value), 0),
    total: known.reduce((sum, value) => sum + value, 0),
    cells
  }
}

function startOfWeek(time: number, weekStartsOn: 0 | 1): number {
  const offset = (new Date(time).getUTCDay() - weekStartsOn + 7) % 7
  return time - offset * DAY_MS
}

function tickStep(span: number, intervals: number): number | null {
  const rough = span / Math.max(1, intervals)
  if (!Number.isFinite(span) || rough <= 0) return null
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const fraction = rough / magnitude
  const step = (fraction < 1.5 ? 1 : fraction < 3.5 ? 2 : fraction < 7.5 ? 5 : 10) * magnitude
  return Number.isFinite(step) && step > 0 ? step : null
}

/** Human-readable ticks inside the domain, retaining the caller's exact scale bounds. */
export function chartTicks(domain: ChartDomain, intervals = 4): number[] {
  const span = domain[1] - domain[0]
  if (!Number.isFinite(span) || span <= 0) return [domain[0], domainMidpoint(domain), domain[1]]
  const step = tickStep(span, intervals)
  if (step === null) return [domain[0], domain[1]]
  const first = Math.ceil(domain[0] / step) * step
  const ticks = Array.from({ length: Math.min(10, Math.max(0, Math.floor((domain[1] - first) / step) + 1)) }, (_, index) => first + index * step)
  return ticks.length >= 2 ? ticks : [domain[0], domain[1]]
}

/** Extends a derived domain outward to whole tick steps, so the extreme marks never touch the plot edge unlabeled. */
export function niceDomain(domain: ChartDomain, intervals = 4): [number, number] {
  const step = tickStep(domain[1] - domain[0], intervals)
  if (step === null) return [domain[0], domain[1]]
  const min = Math.floor(domain[0] / step) * step
  const max = Math.ceil(domain[1] / step) * step
  return Number.isFinite(min) && Number.isFinite(max) && max > min ? [min, max] : [domain[0], domain[1]]
}

/** Interval count for a value axis of a given pixel length, about one label per spacing. */
export function tickIntervals(length: number, spacing: number): number {
  return Math.max(1, Math.min(8, Math.floor(length / spacing)))
}

/**
 * Monotone cubic path through the points: smooth, yet it never overshoots a value or invents a peak between
 * observations. Works in either direction along x, so an area can close along its lower edge.
 */
export function smoothPath(points: ChartPoint[]): string {
  const count = points.length
  if (count < 3) return linePath(points)
  const dx: number[] = []
  const slope: number[] = []
  for (let index = 0; index < count - 1; index++) {
    dx.push(points[index + 1].x - points[index].x)
    slope.push(dx[index] === 0 ? 0 : (points[index + 1].y - points[index].y) / dx[index])
  }
  const tangent = points.map((_, index) => {
    if (index === 0) return slope[0]
    if (index === count - 1) return slope[count - 2]
    const before = slope[index - 1]
    const after = slope[index]
    if (before * after <= 0) return 0
    return (3 * (dx[index - 1] + dx[index])) / ((2 * dx[index] + dx[index - 1]) / before + (dx[index] + 2 * dx[index - 1]) / after)
  })
  let path = `M ${points[0].x} ${points[0].y}`
  for (let index = 0; index < count - 1; index++) {
    const third = dx[index] / 3
    const from = points[index]
    const to = points[index + 1]
    path += ` C ${from.x + third} ${from.y + tangent[index] * third} ${to.x - third} ${to.y - tangent[index + 1] * third} ${to.x} ${to.y}`
  }
  return path
}
