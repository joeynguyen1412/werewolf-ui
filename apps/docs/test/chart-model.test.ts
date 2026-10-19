import { describe, expect, test } from "vitest"
import {
  activityHeading, chartFormatter, chartGrid, chartInspection, chartLabels, chartLegend, chartTable, isCartesian, validateChart,
} from "../../../registry/werewolf/lib/chart/model"
import type { ChartCartesianProps, ChartProps, ChartUptimeProps } from "../../../registry/werewolf/lib/chart/types"

const line: ChartCartesianProps = {
  type: "line", label: "Requests", series: [{ id: "current", label: "Current" }, { id: "prior", label: "Prior" }],
  data: [{ id: "day-1", label: "October 1", x: 1, values: { current: 12, prior: 0 } },
    { id: "day-2", label: "October 2", x: 2, values: { current: null } }],
}
const uptime: ChartUptimeProps = {
  type: "uptime", label: "Availability", data: [{ id: "api", label: "API", samples: [
    { id: "day-1", label: "October 1", status: "success", availability: 100 },
    { id: "day-2", label: "October 2", status: "warning", availability: 80 },
    { id: "day-3", label: "October 3", status: "unknown", availability: null },
  ] }],
}
const labels = chartLabels()
const formatted = (chart: ChartProps) => chartTable(chart, chartFormatter(chart), labels)
const inspect = (chart: ChartProps, row = 0, series = 0) => chartInspection(chart, { row, series }, chartFormatter(chart), labels)

describe("Chart model validation", () => {
  test("preserves valid signed values, missing keys and explicit nulls", () => {
    expect(validateChart(line)).toBeNull()
    expect(validateChart({ ...line, type: "area", data: [{ ...line.data[0], values: { current: -5, prior: 2 } }] })).toBeNull()
    expect(validateChart({ ...line, data: [], series: [] })).toBeNull()
  })

  test("rejects duplicate row, series and item identities", () => {
    expect(validateChart({ ...line, data: [line.data[0], line.data[0]] })).toMatch(/unique/i)
    expect(validateChart({ ...line, series: [line.series[0], line.series[0]] })).toMatch(/unique/i)
    expect(validateChart({ type: "donut", label: "Parts", data: [
      { id: "a", label: "A", value: 1 }, { id: "a", label: "B", value: 2 },
    ] })).toMatch(/unique/i)
  })

  test("rejects every non-finite measurement, including undeclared series values", () => {
    for (const value of [NaN, Infinity, -Infinity]) {
      expect(validateChart({ ...line, data: [{ ...line.data[0], values: { current: value } }] })).toMatch(/finite/i)
      expect(validateChart({ ...line, data: [{ ...line.data[0], values: { unused: value } }] })).toMatch(/finite/i)
    }
  })

  test("numeric x values must be finite and strictly increasing", () => {
    expect(validateChart({ ...line, xScale: "time" })).toBeNull()
    expect(validateChart({ ...line, xScale: "linear", data: [...line.data].reverse() })).toMatch(/ascending/i)
    expect(validateChart({ ...line, xScale: "linear", data: [{ ...line.data[0], x: undefined }] })).toMatch(/finite/i)
  })

  test("domains contain values, zero baselines and positive and negative stack totals", () => {
    expect(validateChart({ ...line, domain: [0, 10] })).toMatch(/domain/i)
    const stack: ChartCartesianProps = { ...line, type: "bar", layout: "stacked", data: [
      { id: "a", label: "A", values: { current: 6, prior: 7 } },
      { id: "b", label: "B", values: { current: -4, prior: -5 } },
    ] }
    expect(validateChart({ ...stack, domain: [-9, 13] })).toBeNull()
    expect(validateChart({ ...stack, domain: [-8, 12] })).toMatch(/domain/i)
    expect(validateChart({ ...stack, layout: "grouped", data: [stack.data[0]], domain: [1, 8] })).toMatch(/zero/i)
    expect(validateChart({ ...line, type: "area", stack: "normal", data: [stack.data[0]], domain: [0, 12] })).toMatch(/domain/i)
  })

  test("percentage bars and stacked areas reject signed values", () => {
    const data = [{ id: "a", label: "A", values: { current: -1, prior: 2 } }]
    expect(validateChart({ ...line, type: "bar", layout: "percentage", data })).toMatch(/nonnegative/i)
    expect(validateChart({ ...line, type: "area", stack: "normal", data })).toMatch(/nonnegative/i)
    expect(validateChart({ ...line, type: "bar", layout: "stacked", data })).toBeNull()
    expect(validateChart({ ...line, type: "bar", layout: "percentage", domain: [0, 99] })).toMatch(/domain/i)
  })

  test("enforces eight colored identities, while Other and single-color funnel do not consume slots", () => {
    const data = Array.from({ length: 9 }, (_, index) => ({ id: `item-${index}`, label: `Item ${index}`, value: 10 - index }))
    expect(validateChart({ type: "composition", label: "Parts", data })).toMatch(/eight/i)
    expect(validateChart({ type: "donut", label: "Parts", data: data.map((item, index) => index === 8 ? { ...item, role: "other" } : item) })).toBeNull()
    expect(validateChart({ type: "funnel", label: "Stages", data })).toBeNull()
    expect(validateChart({ ...line, series: data })).toMatch(/eight/i)
    expect(validateChart({ ...line, type: "sparkline" })).toMatch(/one series/i)
  })

  test("parts are nonnegative and funnel stages cannot increase or use Other", () => {
    expect(validateChart({ type: "donut", label: "Parts", data: [{ id: "a", label: "A", value: -1 }] })).toMatch(/nonnegative/i)
    expect(validateChart({ type: "funnel", label: "Stages", data: [
      { id: "a", label: "A", value: 0 }, { id: "b", label: "B", value: 1 },
    ] })).toMatch(/non-increasing/i)
    expect(validateChart({ type: "funnel", label: "Stages", data: [{ id: "a", label: "A", value: 1, role: "other" }] })).toMatch(/other/i)
  })

  test("timeline bounds allow milestones and out-of-range markers but not invalid ranges", () => {
    const chart: ChartProps = { type: "timeline", label: "Plan", range: [0, 10], data: [{ id: "a", label: "A", start: 4, end: 4 }], marker: { value: 12, label: "Today" } }
    expect(validateChart(chart)).toBeNull()
    expect(validateChart({ ...chart, range: [10, 0] })).toMatch(/range/i)
    expect(validateChart({ ...chart, data: [{ ...chart.data[0], end: 11 }] })).toMatch(/range/i)
    expect(validateChart({ ...chart, marker: { value: NaN, label: "Today" } })).toMatch(/finite/i)
  })

  test("cohort validates dimensions, percentages, integer size and ordered bounds", () => {
    const chart: ChartProps = { type: "cohort", label: "Retention", columns: [{ id: "week", label: "Week 1" }], data: [{ id: "oct", label: "October", size: 10, values: [null] }] }
    expect(validateChart(chart)).toBeNull()
    expect(validateChart({ ...chart, data: [{ ...chart.data[0], values: [] }] })).toMatch(/column/i)
    expect(validateChart({ ...chart, data: [{ ...chart.data[0], size: 1.5 }] })).toMatch(/integer/i)
    expect(validateChart({ ...chart, data: [{ ...chart.data[0], values: [101] }] })).toMatch(/100/i)
    expect(validateChart({ ...chart, thresholds: [20, 40, 40, 80] })).toMatch(/threshold/i)
    expect(validateChart({ ...chart, columns: [chart.columns[0], chart.columns[0]] })).toMatch(/unique/i)
  })

  test("uptime aligns samples and preserves known versus unknown availability", () => {
    expect(validateChart(uptime)).toBeNull()
    const row = uptime.data[0]
    expect(validateChart({ ...uptime, data: [row, { ...row, id: "worker", samples: row.samples.slice(1) }] })).toMatch(/align/i)
    expect(validateChart({ ...uptime, data: [{ ...row, samples: [{ ...row.samples[0], availability: null }] }] })).toMatch(/availability/i)
    expect(validateChart({ ...uptime, data: [{ ...row, samples: [{ ...row.samples[2], availability: 0 }] }] })).toMatch(/unknown/i)
    expect(validateChart({ ...uptime, data: [{ ...row, samples: [row.samples[0], row.samples[0]] }] })).toMatch(/unique/i)
  })

  test("invalid locale becomes validation detail while fallback formatting stays safe", () => {
    const chart = { ...line, locale: "bad_locale" }
    expect(validateChart(chart)).toMatch(/locale/i)
    expect(chartFormatter(chart)(1200, "current")).toBe("1,200")
  })
})

describe("Chart display model", () => {
  test("localizes defaults and uses the requested locale or formatter at display boundaries", () => {
    expect(chartLabels({ missing: "Absent" }).missing).toBe("Absent")
    expect(chartLabels({ missing: "Absent" }).zeroTotal).toBe(labels.zeroTotal)
    expect(chartFormatter({ ...line, locale: "de-DE" })(1234.5, "current")).toBe("1.234,5")
    expect(chartFormatter({ ...line, formatValue: (value, id) => `${id}: ${value}` })(12, "prior")).toBe("prior: 12")
  })

  test("table retains hidden series, every raw row, full labels and missing cells", () => {
    expect(formatted({ ...line, hiddenSeries: ["prior"] })).toEqual({ headers: ["Requests", "Current", "Prior"], rows: [
      { id: "day-1", cells: ["October 1", "12", "0"] },
      { id: "day-2", cells: ["October 2", labels.missing, labels.missing] },
    ] })
  })

  test("shared Cartesian inspection includes only visible series and preserves missing", () => {
    expect(inspect({ ...line, hiddenSeries: ["prior"] }, 1)).toEqual({ title: "October 2", values: [{ id: "current", label: "Current", value: labels.missing }] })
    expect(inspect({ ...line, hiddenSeries: ["current", "prior"] }).values).toEqual([])
    expect(inspect(line, 90).values).toEqual([])
  })

  test("funnel exposes raw amount, first-stage share and previous-stage conversion", () => {
    const chart: ChartProps = { type: "funnel", label: "Stages", data: [
      { id: "a", label: "Visited", value: 100 }, { id: "b", label: "Signed up", value: 50 }, { id: "c", label: "Activated", value: 25 },
    ] }
    const table = formatted(chart)
    expect(table.headers).toEqual(["Stages", labels.value, labels.share, labels.conversion])
    expect(table.rows[2].cells).toEqual(["Activated", "25", "25%", "50%"])
    expect(table.rows[0].cells.at(-1)).toBe(labels.missing)
    expect(inspect(chart, 2).values.map(value => value.value)).toEqual(["25", "25%", "50%"])
    expect(formatted({ ...chart, data: chart.data.map(item => ({ ...item, value: 0 })) }).rows[1].cells.slice(2)).toEqual([labels.missing, labels.missing])
  })

  test("part shares preserve zero totals without fabricating a rate", () => {
    const chart: ChartProps = { type: "donut", label: "Parts", data: [{ id: "a", label: "A", value: 0 }] }
    expect(formatted(chart).rows[0].cells).toEqual(["A", "0", labels.missing])
    expect(chartLegend({ ...chart, data: [{ ...chart.data[0], role: "other" }] })).toEqual([{ id: "a", label: "A", neutral: true }])
  })

  test("timeline exposes formatted actual ranges and localized status", () => {
    const chart: ChartProps = { type: "timeline", label: "Plan", range: [0, 10], formatX: value => `Day ${value}`, data: [{ id: "a", label: "Build", start: 2, end: 5, status: "warning", statusLabel: "Needs review" }] }
    expect(formatted(chart).rows[0].cells).toEqual(["Build", "Day 2", "Day 5", "Needs review"])
    expect(inspect(chart).values.map(value => value.value)).toEqual(["Day 2", "Day 5", "Needs review"])
  })

  test("cohort distinguishes unobserved cells from zero and exposes the cohort size", () => {
    const chart: ChartProps = { type: "cohort", label: "Retention", columns: [{ id: "w1", label: "Week 1" }, { id: "w2", label: "Week 2" }], data: [{ id: "oct", label: "October", size: 100, values: [0, null] }] }
    expect(formatted(chart).rows[0].cells).toEqual(["October", "100", "0%", labels.unobserved])
    expect(inspect(chart, 0, 1).values.map(value => value.value)).toEqual(["100", labels.unobserved])
    expect(chartGrid(chart)).toEqual({ rows: 1, columns: 2 })
  })

  test("uptime exposes individual periods and arithmetic availability with coverage", () => {
    const table = formatted(uptime)
    expect(table.rows).toHaveLength(1)
    expect(table.rows[0].cells.join(" ")).toContain("90%")
    expect(table.rows[0].cells.join(" ")).toContain("2/3")
    expect(table.rows[0].cells.join(" ")).toContain("80%")
    expect(table.rows[0].cells.join(" ")).toContain(labels.unknown)
    expect(inspect(uptime, 0, 2).title).toContain("October 3")
    expect(inspect(uptime, 0, 2).values.map(value => value.value)).toContain(labels.unknown)
    const unknown = { ...uptime, data: [{ ...uptime.data[0], samples: [uptime.data[0].samples[2]] }] }
    expect(formatted(unknown).rows[0].cells.join(" ")).toContain(labels.missing)
    expect(formatted(unknown).rows[0].cells.at(-2)).toBe(labels.missing)
    expect(formatted(unknown).rows[0].cells.at(-1)).toBe("0/1 (0%)")
  })

  test("grid navigation dimensions match each family without introducing data points", () => {
    expect(isCartesian(line)).toBe(true)
    expect(isCartesian(uptime)).toBe(false)
    expect(chartGrid(line)).toEqual({ rows: 2, columns: 2 })
    expect(chartGrid(uptime)).toEqual({ rows: 1, columns: 3 })
    expect(chartGrid({ ...line, data: [] })).toEqual({ rows: 0, columns: 2 })
    expect(chartLegend(line)).toEqual([{ id: "current", label: "Current" }, { id: "prior", label: "Prior" }])
  })
})

describe("Chart model input and localization boundaries", () => {
  test("rejects absent names and unusable plot heights", () => {
    expect(validateChart({ ...line, label: "  " })).toMatch(/label/i)
    for (const height of [0, -1, NaN, Infinity]) expect(validateChart({ ...line, height })).toMatch(/height/i)
    expect(validateChart({ ...line, height: 32 })).toBeNull()
  })

  test("ignores stale saved hidden identities when series change", () => {
    const chart = { ...line, defaultHiddenSeries: ["retired"] }
    expect(validateChart(chart)).toBeNull()
    expect(inspect(chart).values).toHaveLength(2)
    expect(inspect({ ...line, hiddenSeries: [], defaultHiddenSeries: ["current"] }).values).toHaveLength(2)
  })

  test("missing keys never inherit measurements from object prototypes", () => {
    const chart: ChartCartesianProps = { ...line, series: [{ id: "toString", label: "Missing" }],
      data: [{ id: "a", label: "A", values: {} }] }
    expect(validateChart(chart)).toBeNull()
    expect(formatted(chart).rows[0].cells).toEqual(["A", labels.missing])
    expect(inspect(chart).values[0].value).toBe(labels.missing)
  })

  test("exposes exact numeric x positions alongside full row labels", () => {
    const chart: ChartCartesianProps = { ...line, xScale: "time", formatX: value => `Date ${value}` }
    expect(formatted(chart).rows[0].cells).toEqual(["October 1", "Date 1", "12", "0"])
    expect(inspect(chart).title).toBe("October 1")
    expect(inspect(chart).values[0]).toEqual({ id: "x", label: labels.point, value: "Date 1" })
  })

  test("keeps malformed shapes and stack overflow out of geometry", () => {
    // @ts-expect-error malformed external data must fail validation rather than crash
    expect(validateChart({ ...line, data: null })).toMatch(/array/i)
    // @ts-expect-error malformed external values must fail validation rather than crash
    expect(validateChart({ ...line, data: [{ ...line.data[0], values: null }] })).toMatch(/values/i)
    expect(validateChart({ ...line, type: "bar", layout: "stacked", data: [{ id: "large", label: "Large", values: { current: Number.MAX_VALUE, prior: Number.MAX_VALUE } }] })).toMatch(/finite/i)
    expect(validateChart({ ...line, type: "bar", layout: "percentage", data: [{ id: "large", label: "Large", values: { current: Number.MAX_VALUE, prior: Number.MAX_VALUE } }] })).toMatch(/finite/i)
  })

  test("validates uptime state labels, bounds and shared period labels", () => {
    const row = uptime.data[0]
    expect(validateChart({ ...uptime, data: [{ ...row, samples: [{ ...row.samples[0], availability: 101 }] }] })).toMatch(/availability/i)
    // @ts-expect-error malformed external status must fail validation
    expect(validateChart({ ...uptime, data: [{ ...row, samples: [{ ...row.samples[0], status: "healthy" }] }] })).toMatch(/status/i)
    expect(validateChart({ ...uptime, data: [row, { ...row, id: "worker", samples: row.samples.map(sample => ({ ...sample, label: `Changed ${sample.label}` })) }] })).toMatch(/align/i)
  })

  test("uses family status defaults and localized timeline headers and overrides", () => {
    const chart: ChartProps = { type: "timeline", label: "Plan", range: [0, 10], data: [{ id: "a", label: "Build", start: 2, end: 5, status: "success" }] }
    expect(inspect(chart).values.at(-1)?.value).toBe("On track")
    expect(inspect(uptime).values[0].value).toBe("Operational")
    const overrides = { start: "From", end: "Until", status: "State", success: "Ready" }
    const localized = { ...chart, labels: overrides }
    expect(chartTable(localized, chartFormatter(localized), chartLabels(overrides)).headers).toEqual(["Plan", "From", "Until", "State"])
    expect(chartInspection(localized, { row: 0, series: 0 }, chartFormatter(localized), chartLabels(overrides)).values.at(-1)?.value).toBe("Ready")
  })

  test("invalid finite values are not passed to measurement formatters", () => {
    const seen: number[] = []
    const chart: ChartCartesianProps = { ...line, formatValue: value => { seen.push(value); return String(value) },
      data: [{ id: "bad", label: "Invalid", values: { current: Infinity, prior: null } }] }
    expect(formatted(chart).rows[0].cells.slice(1)).toEqual([labels.missing, labels.missing])
    expect(seen).toEqual([])
  })

  test("cohort percentage formatting follows locale and preserves the unobserved label", () => {
    const chart: ChartProps = { type: "cohort", label: "Retention", locale: "de-DE", columns: [{ id: "w1", label: "Week 1" }], data: [{ id: "oct", label: "October", size: 100, values: [50.5] }] }
    expect(formatted(chart).rows[0].cells.at(-1)).toBe(new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 2 }).format(0.505))
  })
})

describe("activity calendar", () => {
  const activity: ChartProps = {
    type: "activity", label: "events in the last year", data: [
      { id: "mon", label: "Oct 12", date: "2026-10-12", value: 0 },
      { id: "tue", label: "Oct 13", date: "2026-10-13", value: 4 },
      { id: "wed", label: "Oct 14", date: "2026-10-14", value: null },
    ],
  }
  test("requires real unique dates and nonnegative values", () => {
    expect(validateChart(activity)).toBeNull()
    const weekStartsOn: number = 2
    expect(validateChart({ ...activity, weekStartsOn: weekStartsOn as 0 | 1 })).toMatch(/Sunday/i)
    expect(validateChart({ ...activity, data: [...activity.data, { id: "bad", label: "Bad", date: "2026-02-31", value: 1 }] })).toMatch(/date/i)
    expect(validateChart({ ...activity, data: [activity.data[0], { ...activity.data[0], id: "dup" }] })).toMatch(/unique/i)
    expect(validateChart({ ...activity, data: [{ ...activity.data[0], value: -1 }] })).toMatch(/from 0/i)
  })
  test("sums known days, keeps null unobserved and starts Monday in row 0", () => {
    expect(activityHeading(activity)).toBe("4 events in the last year")
    const table = formatted(activity)
    expect(table.rows.map(row => row.cells[1])).toEqual(["0", "4", labels.unobserved])
    expect(inspect({ ...activity, weekStartsOn: 1 }, 0, 0).title).toBe("Oct 12")
    expect(inspect(activity, 0, 0).values).toEqual([])
    expect(chartGrid(activity)).toEqual({ rows: 7, columns: 1 })
    expect(chartLegend(activity)).toEqual([])
  })
})

