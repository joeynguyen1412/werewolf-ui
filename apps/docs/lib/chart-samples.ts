import type { ChartActivityDay, ChartCohortRow, ChartItem, ChartLabels, ChartRange, ChartRow, ChartSeries, ChartUptimeRow } from "@/registry/werewolf/lib/chart/types"

export const sampleChartSeries: ChartSeries[] = [
  { id: "visits", label: "Visits" }, { id: "readers", label: "Readers" }, { id: "members", label: "Members" },
]
export const sampleChartRows: ChartRow[] = [
  { id: "mon", label: "Monday", x: 1791763200000, values: { visits: 280, readers: 180, members: 90 } },
  { id: "tue", label: "Tuesday", x: 1791849600000, values: { visits: 340, readers: 220, members: 110 } },
  { id: "wed", label: "Wednesday", x: 1791936000000, values: { visits: 310, readers: 200, members: 120 } },
  { id: "thu", label: "Thursday", x: 1792022400000, values: { visits: 420, readers: 270, members: 150 } },
  { id: "fri", label: "Friday", x: 1792108800000, values: { visits: 390, readers: 260, members: 170 } },
  { id: "sat", label: "Saturday", x: 1792195200000, values: { visits: 480, readers: 310, members: 190 } },
  { id: "sun", label: "Sunday", x: 1792281600000, values: { visits: 520, readers: 340, members: 220 } },
]
export const sampleLinearRows: ChartRow[] = sampleChartRows.map((row, index) => ({ ...row, x: index + 1 }))
export const sampleSparkSeries: ChartSeries[] = [sampleChartSeries[0]]
export const sampleComparisonSeries: ChartSeries[] = [
  { id: "current", label: "Current period" }, { id: "prior", label: "Prior period", comparison: true },
]
export const sampleComparisonRows: ChartRow[] = sampleChartRows.map((row, index) => ({
  ...row, values: { current: row.values.visits, prior: 240 + index * 30 },
}))
export const sampleMissingRows: ChartRow[] = sampleChartRows.map((row, index) => ({
  ...row, values: { ...row.values, visits: index === 3 ? null : row.values.visits },
}))
export const sampleSignedRows: ChartRow[] = [
  { id: "a", label: "North", x: 0, values: { visits: 80, readers: -30 } },
  { id: "b", label: "South", x: 1, values: { visits: -40, readers: 65 } },
  { id: "c", label: "East", x: 2, values: { visits: 50, readers: -20 } },
]
export const sampleSignedSeries: ChartSeries[] = sampleChartSeries.slice(0, 2)
export const sampleEightSeries: ChartSeries[] = Array.from({ length: 8 }, (_, index) => ({ id: `series-${index}`, label: `Group ${index + 1}` }))
export const sampleEightRows: ChartRow[] = sampleChartRows.map((row, index) => ({
  ...row, values: Object.fromEntries(sampleEightSeries.map((series, position) => [series.id, 20 + position * 15 + (index * (position + 3)) % 40])),
}))
export const sampleChartParts: ChartItem[] = [
  { id: "direct", label: "Direct", value: 480 }, { id: "search", label: "Search", value: 320 },
  { id: "community", label: "Community", value: 180 }, { id: "other", label: "Other", value: 90, role: "other" },
]
export const sampleZeroParts: ChartItem[] = [{ id: "pending", label: "Awaiting activity", value: 0 }]
export const sampleFunnelParts: ChartItem[] = [
  { id: "visit", label: "Visited", value: 1200 }, { id: "start", label: "Started", value: 760 },
  { id: "review", label: "Reviewed", value: 440 }, { id: "complete", label: "Completed", value: 260 },
]
export const sampleChartRanges: ChartRange[] = [
  { id: "discovery", label: "Discovery", start: 0, end: 5, status: "success" },
  { id: "prototype", label: "Prototype", start: 4, end: 12, status: "warning" },
  { id: "build", label: "Build", start: 10, end: 24, status: "danger" },
  { id: "review", label: "Review", start: 24, end: 24, status: "neutral" },
]
export const sampleCohortColumns = [
  { id: "w0", label: "Week 0" }, { id: "w1", label: "Week 1" }, { id: "w2", label: "Week 2" }, { id: "w3", label: "Week 3" },
]
export const sampleChartCohorts: ChartCohortRow[] = [
  { id: "a", label: "Cohort A", size: 240, values: [100, 72, 54, 42] },
  { id: "b", label: "Cohort B", size: 280, values: [100, 75, 58, null] },
  { id: "c", label: "Cohort C", size: 310, values: [100, 78, null, null] },
  { id: "d", label: "Cohort D", size: 330, values: [100, null, null, null] },
]
const sampleUptimeSeed: ChartUptimeRow[] = [
  { id: "gateway", label: "Gateway", samples: [
    { id: "mon", label: "Monday", status: "success", availability: 100 },
    { id: "tue", label: "Tuesday", status: "warning", availability: 99.2 },
    { id: "wed", label: "Wednesday", status: "success", availability: 100 },
    { id: "thu", label: "Thursday", status: "danger", availability: 96.8 },
    { id: "fri", label: "Friday", status: "unknown", availability: null },
  ] },
  { id: "queue", label: "Queue", samples: [
    { id: "mon", label: "Monday", status: "success", availability: 100 },
    { id: "tue", label: "Tuesday", status: "success", availability: 100 },
    { id: "wed", label: "Wednesday", status: "warning", availability: 99.6 },
    { id: "thu", label: "Thursday", status: "success", availability: 100 },
    { id: "fri", label: "Friday", status: "success", availability: 100 },
  ] },
]
// Equal daily periods with sparse incidents and an explicit missing final observation.
export const sampleChartUptime: ChartUptimeRow[] = sampleUptimeSeed.map((row, service) => ({
  ...row,
  samples: Array.from({ length: 90 }, (_, day) => {
    const incident = service === 0 && day === 68 ? row.samples[3]
      : day === 43 + service * 10 ? row.samples[service === 0 ? 1 : 2]
      : service === 0 && day === 89 ? row.samples[4] : row.samples[0]
    return { ...incident, id: `day-${day + 1}`, label: `Day ${day + 1}` }
  }),
}))
const ACTIVITY_DAYS = 7 * 53
const ACTIVITY_END = Date.UTC(2026, 9, 18)
const activityDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
function activityCount(index: number): number {
  const progress = index / (ACTIVITY_DAYS - 1)
  if (progress < 0.58) return index % 29 === 0 ? 3 : index % 17 === 0 ? 1 : 0
  const wave = Math.sin(index / 2.2) + Math.sin(index / 6.5)
  return Math.max(0, Math.round((progress - 0.5) * 16 + wave * 2))
}
export const sampleChartActivity: ChartActivityDay[] = Array.from({ length: ACTIVITY_DAYS }, (_, index) => {
  const time = ACTIVITY_END - (ACTIVITY_DAYS - 1 - index) * 86_400_000
  const date = new Date(time).toISOString().slice(0, 10)
  return { id: date, label: activityDate.format(time), date, value: activityCount(index) }
})
export const sampleChartLabels: Partial<ChartLabels> = {
  viewData: "Open values", hideData: "Close values", missing: "Not measured", unobserved: "Not yet observed",
}

export const chartSamples = {
  sampleChartSeries, sampleChartRows, sampleLinearRows, sampleSparkSeries, sampleComparisonSeries, sampleComparisonRows, sampleMissingRows,
  sampleSignedRows, sampleSignedSeries, sampleEightSeries, sampleEightRows, sampleChartParts, sampleZeroParts, sampleFunnelParts,
  sampleChartRanges, sampleCohortColumns, sampleChartCohorts, sampleChartUptime, sampleChartActivity, sampleChartLabels,
}

const sampleTypes: Record<keyof typeof chartSamples, string> = {
  sampleChartSeries: "ChartSeries[]", sampleChartRows: "ChartRow[]", sampleLinearRows: "ChartRow[]", sampleSparkSeries: "ChartSeries[]",
  sampleComparisonSeries: "ChartSeries[]", sampleComparisonRows: "ChartRow[]", sampleMissingRows: "ChartRow[]",
  sampleSignedRows: "ChartRow[]", sampleSignedSeries: "ChartSeries[]", sampleEightSeries: "ChartSeries[]", sampleEightRows: "ChartRow[]",
  sampleChartParts: "ChartItem[]", sampleZeroParts: "ChartItem[]", sampleFunnelParts: "ChartItem[]",
  sampleChartRanges: "ChartRange[]", sampleCohortColumns: "Array<{ id: string; label: string }>",
  sampleChartCohorts: "ChartCohortRow[]", sampleChartUptime: "ChartUptimeRow[]", sampleChartActivity: "ChartActivityDay[]", sampleChartLabels: "Partial<ChartLabels>",
}

export function chartSampleSetup(refs: Set<string>): string[] {
  const selected = Object.entries(chartSamples).filter(([name]) => refs.has(name))
  if (!selected.length) return []
  const types = [...new Set(selected.flatMap(([name]) => sampleTypes[name as keyof typeof chartSamples].match(/Chart\w+/g) ?? []))]
  return [
    `import type { ${types.join(", ")} } from "@/components/ui/chart"`,
    ...selected.map(([name, value]) => `const ${name}: ${sampleTypes[name as keyof typeof chartSamples]} = ${JSON.stringify(value, null, 2)};`),
  ]
}
