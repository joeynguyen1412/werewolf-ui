// Which Chart props the docs page shows, and when. The page opens on the essentials, adds the props of the selected
// type, and keeps everything else in a collapsed Advanced group. The props table and the controls panel share this.
export const CHART_TYPES = ["line", "area", "bar", "sparkline", "composition", "donut", "funnel", "timeline", "cohort", "uptime", "activity"] as const
export type ChartDocType = (typeof CHART_TYPES)[number]

export const CHART_ESSENTIAL = ["type", "label", "data", "series", "description", "height", "legend", "table"]

const CHART_BENCHMARK = ["benchmark"]
export const CHART_SPECIFIC: Record<ChartDocType, string[]> = {
  line: CHART_BENCHMARK,
  area: ["stack", ...CHART_BENCHMARK],
  bar: ["orientation", "layout", "compact", ...CHART_BENCHMARK],
  sparkline: ["markers", ...CHART_BENCHMARK],
  composition: [],
  donut: [],
  funnel: ["orientation"],
  timeline: ["range", "marker"],
  cohort: ["columns", "thresholds"],
  uptime: [],
  activity: ["weekStartsOn"],
}

export const CHART_ADVANCED = [
  "labels", "formatValue", "formatX", "locale", "xScale", "domain", "axes", "grid", "hiddenSeries", "defaultHiddenSeries",
  "onHiddenSeriesChange", "interactive", "pending", "emptyAction", "haptics",
]

export type ChartPropGroups = { essential: string[]; specific: string[]; advanced: string[] }

/** Names of the props in each group for one type. Props that belong to no group are not listed at all. */
export function chartPropGroups(type: string): ChartPropGroups {
  const specific = CHART_SPECIFIC[type as ChartDocType] ?? []
  return { essential: CHART_ESSENTIAL, specific, advanced: CHART_ADVANCED }
}

/** Every prop name the groups can show, so a test can fail when the spec grows a prop that has no group. */
export const CHART_GROUPED_PROPS = new Set([...CHART_ESSENTIAL, ...Object.values(CHART_SPECIFIC).flat(), ...CHART_ADVANCED])

const ALL_SPECIFIC = new Set(Object.values(CHART_SPECIFIC).flat())
/** True for a prop that only another type uses, so the selected type neither lists nor offers it. */
export const belongsToOtherType = (name: string, type: string) => ALL_SPECIFIC.has(name) && !(CHART_SPECIFIC[type as ChartDocType] ?? []).includes(name)
