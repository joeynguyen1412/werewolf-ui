"use client"

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { IconRefresh } from "@tabler/icons-react"
import { Alert } from "@/registry/werewolf/ui/alert"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/werewolf/ui/card"
import { Chart } from "@/registry/werewolf/ui/chart"
import type { ChartProps } from "@/registry/werewolf/lib/chart/types"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"
import { Metadata, MetadataItem } from "@/registry/werewolf/ui/metadata"
import { Progress } from "@/registry/werewolf/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/ui/table"
import { sampleChartCohorts, sampleChartRanges, sampleChartRows, sampleChartUptime, sampleCohortColumns } from "@/lib/chart-samples"

export type ChartDashboardName = "activity" | "audience" | "business" | "conversion" | "assets" | "delivery" | "operations"
type DashboardConfig = { title: string; subtitle: string; metric: string; series: [string, string, string]; items: string[] }
const DASHBOARDS: Record<ChartDashboardName, DashboardConfig> = {
  activity: { title: "Product activity", subtitle: "Where people spend their time", metric: "Page views", series: ["Views", "Readers", "Actions"], items: ["Workspace", "Project overview", "Activity feed", "Team settings"] },
  audience: { title: "Audience comparisons", subtitle: "Discovery, engagement and returning readers", metric: "Readers", series: ["New readers", "Returning readers", "Members"], items: ["Search", "Direct", "Community", "Newsletter"] },
  business: { title: "Business review", subtitle: "A shared view of the plan and its owners", metric: "Recognized revenue", series: ["Revenue", "Subscriptions", "Services"], items: ["Starter plan", "Team plan", "Studio plan", "Services"] },
  conversion: { title: "Conversion and retention", subtitle: "From first visit to a lasting habit", metric: "Completed journeys", series: ["New visitors", "Returning visitors", "Members"], items: ["Visited", "Started", "Reviewed", "Completed"] },
  assets: { title: "Asset allocation", subtitle: "An illustrative portfolio of fictional instruments", metric: "Portfolio value", series: ["Cedar", "Orbit", "Reed"], items: ["CEDR", "ORBT", "REED", "BRIK"] },
  delivery: { title: "Delivery tracking", subtitle: "Scope, workstreams and the next checkpoint", metric: "Completed work", series: ["Completed", "In review", "In progress"], items: ["Discovery", "Prototype", "Build", "Review"] },
  operations: { title: "Service operations", subtitle: "Latency, availability and the active queue", metric: "Requests served", series: ["Requests", "Responses", "Cached responses"], items: ["Gateway", "Queue", "Search", "Storage"] },
}
const SERIES_IDS = ["primary", "secondary", "tertiary"]
const REFRESH_DELAY = 650
type Selection = { period: string; segment: string; device: string; revision: number; comparison: string }

function dashboardModel(name: ChartDashboardName, selection: Selection) {
  const config = DASHBOARDS[name]
  const periodFactor = selection.period === "14" ? 1.6 : 1
  const segmentFactor = selection.segment === "focused" ? 0.64 : 1
  const deviceFactor = selection.device === "focused" ? 0.72 : 1
  const multiplier = periodFactor * segmentFactor * deviceFactor * (1 + selection.revision * 0.025)
  const rows = sampleChartRows.map((row, index) => ({
    ...row, label: selection.period === "14" ? `Days ${index * 2 + 1}-${index * 2 + 2}` : row.label,
    values: { primary: Math.round(Number(row.values.visits) * multiplier), secondary: Math.round(Number(row.values.readers) * multiplier), tertiary: Math.round(Number(row.values.members) * multiplier) },
  }))
  const series = config.series.map((label, index) => ({ id: SERIES_IDS[index], label }))
  const total = rows.reduce((sum, row) => sum + row.values.primary, 0)
  const previous = total * (selection.comparison === "year" ? 0.78 : 0.89)
  const parts = config.items.map((label, index) => ({ id: `item-${index}`, label, trend: index % 2 ? "down" as const : "up" as const, value: Math.round(total * [0.42, 0.28, 0.19, 0.11][index]) }))
  return { rows, series, total, previous, comparisonLabel: selection.comparison === "year" ? "vs. prior year" : "vs. previous period", parts, multiplier, segmentFocused: selection.segment === "focused", deviceFocused: selection.device === "focused" }
}
type DashboardModel = ReturnType<typeof dashboardModel>
type PanelProps = { model: DashboardModel; pending: boolean }

function DashboardPanel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <Card className="min-w-0"><CardHeader><CardTitle>{title}</CardTitle>{description && <CardDescription>{description}</CardDescription>}</CardHeader><CardContent className="flex min-w-0 flex-col gap-lg">{children}</CardContent></Card>
}

function DashboardSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <div className="flex min-w-28 flex-1 flex-col gap-xs"><span className="text-xs text-text-secondary">{label}</span><Select value={value} onValueChange={onChange}><SelectTrigger size="sm" aria-label={label}><SelectValue /></SelectTrigger><SelectContent>{options.map(([id, text]) => <SelectItem key={id} value={id}>{text}</SelectItem>)}</SelectContent></Select></div>
}

function DashboardMetrics({ model, name, pending }: PanelProps & { name: ChartDashboardName }) {
  const change = ((model.total - model.previous) / model.previous * 100).toFixed(1)
  const rateLabels: Record<ChartDashboardName, string> = {
    activity: "Action rate", audience: "Returning share", business: "Service share", conversion: "Member share",
    assets: "Reed share", delivery: "Review share", operations: "Cache hit rate",
  }
  const metrics = model.series.map((series, index) => {
    const value = model.rows.reduce((sum, row) => sum + row.values[series.id as keyof typeof row.values], 0)
    return { id: series.id, label: index === 0 ? DASHBOARDS[name].metric : series.label,
      value: name === "business" || name === "assets" ? `$${value.toLocaleString("en")}` : value.toLocaleString("en"),
      data: model.rows, series }
  })
  const numerator = name === "audience" || name === "delivery" ? "secondary" : "tertiary"
  const rate = model.rows.reduce((sum, row) => sum + row.values[numerator], 0) / model.total * 100
  metrics.push({ id: "rate", label: rateLabels[name], value: `${rate.toFixed(1)}%`,
    data: model.rows.map(row => ({ ...row, values: { primary: row.values[numerator] / row.values.primary * 100, secondary: 0, tertiary: 0 } })),
    series: { id: "primary", label: rateLabels[name] } })
  return <div data-slot="dashboard-metrics" className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-md">
    {metrics.map(metric => <Card key={metric.id} className="min-w-0"><CardContent className="flex min-w-0 flex-col gap-lg p-lg">
      <DataTrend label={metric.label} value={metric.value} trend={metric.id === "rate" ? "flat" : "up"} change={metric.id === "rate" ? "0%" : `${change}%`} comparison={model.comparisonLabel} size="md" />
      <Chart type="sparkline" label={`${metric.label} over selected period`} data={metric.data} series={[metric.series]} pending={pending} />
      {name === "audience" && <p className="text-xs text-text-secondary">Prior 7 days: +{change}% · Prior year: +{(Number(change) + 4.2).toFixed(1)}%</p>}
    </CardContent></Card>)}
  </div>
}

function DashboardPlot({ chart }: { chart: ChartProps }) {
  const height = chart.type === "composition" ? 120 : chart.type === "funnel" ? Math.max(300, chart.data.length * 56 + 96)
    : chart.type === "timeline" ? chart.data.length * 48 + 60
    : chart.type === "cohort" ? chart.data.length * 52 + 140
    : chart.type === "uptime" ? chart.data.length * 100 : 256
  return <Chart {...chart} className="min-w-0 w-full [&>figcaption]:sr-only" height={height} />
}

function BreakdownTable({ model, label, sparkline = false }: { model: DashboardModel; label: string; sparkline?: boolean }) {
  const [descending, setDescending] = useState(true)
  const parts = [...model.parts].sort((a, b) => descending ? b.value - a.value : a.value - b.value)
  return <Table><TableCaption>Illustrative {label.toLowerCase()}, matching the selected filters.</TableCaption><TableHeader><TableRow><TableHead>{label}</TableHead><TableHead aria-sort={descending ? "descending" : "ascending"}><Button size="sm" variant="ghost" onClick={() => setDescending(!descending)}>Amount {descending ? "↓" : "↑"}</Button></TableHead><TableHead>{sparkline ? "Over time" : "Share"}</TableHead><TableHead>Change</TableHead></TableRow></TableHeader><TableBody>{parts.map((part, index) => <TableRow key={part.id} data-item={part.id}>
    <TableCell className="font-medium">{part.label}</TableCell><TableCell className="font-mono tabular-nums">{part.value.toLocaleString("en")}</TableCell><TableCell className="min-w-32">
      {sparkline ? <Chart type="sparkline" label={`${part.label} value history`} data={model.rows.map(row => ({ ...row, values: { value: row.values.primary * part.value / model.total } }))} series={[{ id: "value", label: part.label }]} /> : <Chart type="bar" compact orientation="horizontal" label={`${part.label} share`} data={[{ id: part.id, label: part.label, values: { value: part.value } }]} series={[{ id: "value", label: part.label }]} domain={[0, model.total]} table="hidden" />}
    </TableCell><TableCell><DataTrend label="Period change" value={`${Math.round(part.value / model.total * 100)}%`} trend={part.trend} change={`${(part.value / model.total * 12).toFixed(1)}%`} size="sm" /></TableCell>
  </TableRow>)}</TableBody></Table>
}

function ActivityPanels({ model, pending }: PanelProps) {
  return <><DashboardPanel title="Activity over time" description="The same period drives the chart, scorecards and page table."><DashboardPlot chart={{ type: "line", label: "Views, readers and actions", data: model.rows, series: model.series, pending }} /></DashboardPanel>
    <DashboardMetrics model={model} name="activity" pending={pending} />
    <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Traffic mix"><DashboardPlot chart={{ type: "composition", label: "Activity by destination", data: model.parts, pending }} /></DashboardPanel><DashboardPanel title="Recent events"><Table><TableCaption>Illustrative activity events.</TableCaption><TableHeader><TableRow><TableHead>Event</TableHead><TableHead>Occurrences</TableHead></TableRow></TableHeader><TableBody>{model.parts.slice(0, 3).map(part => <TableRow key={part.id}><TableCell>{part.label} opened</TableCell><TableCell className="font-mono">{part.value}</TableCell></TableRow>)}</TableBody></Table></DashboardPanel></div>
    <DashboardPanel title="Page activity"><BreakdownTable model={model} label="Page" /></DashboardPanel></>
}

function AudiencePanels({ model, pending }: PanelProps) {
  return <><DashboardPanel title="Audience over time" description="Compare audience trends over the selected period."><DashboardPlot chart={{ type: "area", label: "New, returning and member audiences", data: model.rows, series: model.series, stack: "none", pending }} /></DashboardPanel>
    <DashboardPanel title="Acquisition mix"><DashboardPlot chart={{ type: "composition", label: "Readers by acquisition channel", data: model.parts, pending }} /><BreakdownTable model={model} label="Channel" /></DashboardPanel></>
}

function comparisonModel(model: DashboardModel) {
  return { data: model.rows.map((row, index) => ({ ...row, values: { current: row.values.primary, prior: Math.round(row.values.primary * model.previous / model.total + index) } })), series: [{ id: "current", label: "Current period" }, { id: "prior", label: "Prior period", comparison: true }] }
}

function BusinessPanels({ model, pending }: PanelProps) {
  const comparison = comparisonModel(model)
  return <><div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Revenue against comparison"><DashboardPlot chart={{ type: "area", label: "Current and prior revenue", ...comparison, pending }} /></DashboardPanel><DashboardPanel title="Period comparison"><DashboardPlot chart={{ type: "line", label: "Plain current and prior period lines", ...comparison, pending }} /></DashboardPanel></div>
    <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Quarter goals">{model.parts.slice(0, 3).map((part, index) => <div key={part.id} className="flex flex-col gap-sm"><Progress label={part.label} value={part.value} max={model.total / 2} showValue /><Metadata><MetadataItem label="Owner">{["Mira", "Ren", "Tao"][index]}</MetadataItem><MetadataItem label="Target">{Math.round(model.total / 2).toLocaleString("en")}</MetadataItem></Metadata></div>)}</DashboardPanel><DashboardPanel title="Review notes" description="Illustrative planning commentary."><p className="text-sm text-text-secondary">The selected period contributes {model.total.toLocaleString("en")} units. Team subscriptions provide the most consistent base; service work remains sensitive to delivery dates.</p><p className="text-sm text-text-secondary">Next review: compare renewal cohorts before adjusting the target.</p><BreakdownTable model={model} label="Revenue source" /></DashboardPanel></div></>
}

function ConversionPanels({ model, pending }: PanelProps) {
  const stages = model.parts.map((part, index) => ({ ...part, value: Math.round(model.total * [1, 0.64, 0.39, 0.22][index]) }))
  const cohorts = sampleChartCohorts.map(row => ({ ...row, size: Math.round(row.size * model.multiplier) }))
  return <><div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Journey funnel"><DashboardPlot chart={{ type: "funnel", label: "Journey stages in order", data: stages, pending }} /></DashboardPanel><DashboardPanel title="Stage outcomes"><Table><TableCaption>Conversion and drop-off from the previous stage.</TableCaption><TableHeader><TableRow><TableHead>Stage</TableHead><TableHead>Conversion</TableHead><TableHead>Drop-off</TableHead></TableRow></TableHeader><TableBody>{stages.map((stage, index) => <TableRow key={stage.id}><TableCell>{stage.label}</TableCell><TableCell>{index === 0 ? "Entry" : `${(stage.value / stages[index - 1].value * 100).toFixed(1)}%`}</TableCell><TableCell>{index === 0 ? "None" : stages[index - 1].value - stage.value}</TableCell></TableRow>)}</TableBody></Table></DashboardPanel></div>
    <DashboardPanel title="Conversion over time"><DashboardPlot chart={{ type: "line", label: "Conversion by audience", data: model.rows.map(row => ({ ...row, values: Object.fromEntries(Object.entries(row.values).map(([id, value]) => [id, value / model.total * 100])) })), series: model.series, pending }} /></DashboardPanel>
    <DashboardPanel title="Retention cohorts" description="Null cells are not yet observed. Pattern density groups percentages; it does not grade business performance."><DashboardPlot chart={{ type: "cohort", label: "Weekly cohort retention", data: cohorts, columns: sampleCohortColumns, pending }} /></DashboardPanel></>
}

function AssetPanels({ model, pending }: PanelProps) {
  return <><div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Portfolio value"><DashboardPlot chart={{ type: "area", label: "Total illustrative asset value", data: model.rows, series: [model.series[0]], pending }} /></DashboardPanel><DashboardPanel title="Allocation over time"><DashboardPlot chart={{ type: "area", label: "Stacked asset holdings", data: model.rows, series: model.series, stack: "normal", pending }} /></DashboardPanel></div>
    <DashboardPanel title="Market summary" description="Fictional symbols and deterministic local values, for illustration only."><div className="flex flex-wrap gap-xl">{model.parts.slice(0, 3).map(part => <DataTrend key={part.id} label={part.label} value={`$${part.value.toLocaleString("en")}`} trend="up" change={`${(part.value / model.total * 10).toFixed(1)}%`} comparison="selected period" size="sm" />)}</div></DashboardPanel>
    <DashboardPanel title="Ranked contributors"><BreakdownTable model={model} label="Asset" sparkline /></DashboardPanel></>
}

function DeliveryPanels({ model, pending }: PanelProps) {
  const ranges = sampleChartRanges.filter((_, index) => !model.segmentFocused || index === 0)
  const burndown = model.rows.map((row, index) => ({ ...row, values: { actual: Math.round(model.total * (1 - index / 9)), ideal: Math.round(model.total * (1 - index / 7)) } }))
  return <><DashboardPanel title="Workstream schedule"><DashboardPlot chart={{ type: "timeline", label: "Delivery ranges and current checkpoint", data: ranges, range: [0, 28], marker: { value: 14, label: "Current checkpoint" }, pending }} /></DashboardPanel>
    <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Scope status"><DashboardPlot chart={{ type: "donut", label: "Work by scope group", data: model.parts, pending }} /></DashboardPanel><DashboardPanel title="Remaining scope"><DashboardPlot chart={{ type: "line", label: "Actual and ideal burndown", data: burndown, series: [{ id: "actual", label: "Actual" }, { id: "ideal", label: "Ideal", comparison: true }], pending }} /></DashboardPanel></div>
    <DashboardPanel title="Workstream detail"><Table><TableCaption>Illustrative owners, completion and due position.</TableCaption><TableHeader><TableRow><TableHead>Workstream</TableHead><TableHead>Owner</TableHead><TableHead>Completion</TableHead><TableHead>Due day</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{ranges.map((range, index) => <TableRow key={range.id}><TableCell>{range.label}</TableCell><TableCell><div className="flex items-center gap-sm"><Avatar alt="" size="sm">{["ML", "RN", "TK", "JS"][index]}</Avatar>{["Mira", "Ren", "Tao", "Jules"][index]}</div></TableCell><TableCell className="min-w-36"><Progress aria-label={`${range.label} completion`} value={Math.min(100, 35 + index * 15 + Math.round(model.multiplier * 10))} showValue /></TableCell><TableCell>{range.end}</TableCell><TableCell><Badge>{["On track", "At risk", "Blocked", "Planned"][index]}</Badge></TableCell></TableRow>)}</TableBody></Table><Alert variant="warning" title="Prototype dependency">The build workstream awaits a reviewed interaction map. The current schedule remains visible while the next update loads.</Alert></DashboardPanel></>
}

function OperationsPanels({ model, pending }: PanelProps) {
  const latencyRows = model.rows.map(row => ({ ...row, values: { primary: Math.round(row.values.tertiary / 2), secondary: row.values.secondary, tertiary: row.values.primary } }))
  const latencyFormat = (value: number) => `${value.toLocaleString("en")} ms`
  const uptime = sampleChartUptime.map(row => ({ ...row, samples: model.multiplier < 0.9 ? row.samples.slice(0, 3) : row.samples }))
  return <><div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Latency percentiles"><DashboardPlot chart={{ type: "line", label: "p50, p95 and p99 latency", data: latencyRows, series: [{ id: "primary", label: "p50" }, { id: "secondary", label: "p95" }, { id: "tertiary", label: "p99" }], formatValue: latencyFormat, pending }} /></DashboardPanel><DashboardPanel title="Regional requests"><DashboardPlot chart={{ type: "line", label: "Requests by region", data: model.rows, series: model.deviceFocused ? [{ id: "primary", label: "East" }] : [{ id: "primary", label: "East" }, { id: "secondary", label: "West" }, { id: "tertiary", label: "Central" }], pending }} /></DashboardPanel></div>
    <DashboardPanel title="Equal-period availability" description="Availability is the mean of known daily samples; unknown periods remain explicit."><DashboardPlot chart={{ type: "uptime", label: "Service daily availability and coverage", data: uptime, pending }} /></DashboardPanel>
    <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-lg"><DashboardPanel title="Active alerts"><Alert variant="warning" title="Gateway latency elevated">The selected environment shows {Math.round(model.total / 30)} slow requests. Inspect the percentile chart before changing the routing policy.</Alert><Alert variant="info" title="Missing observation">The final gateway sample is unknown. It remains excluded from the availability mean.</Alert></DashboardPanel><DashboardPanel title="Service breakdown"><BreakdownTable model={model} label="Service" sparkline /></DashboardPanel></div></>
}

const DASHBOARD_PANELS = { activity: ActivityPanels, audience: AudiencePanels, business: BusinessPanels, conversion: ConversionPanels, assets: AssetPanels, delivery: DeliveryPanels, operations: OperationsPanels }

function useDashboardSelection() {
  const [selection, setSelection] = useState<Selection>({ period: "7", segment: "all", device: "all", revision: 0, comparison: "previous" })
  const [refreshing, setRefreshing] = useState(false)
  const [transitioning, startTransition] = useTransition()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current) }, [])
  const update = (key: keyof Omit<Selection, "revision">, value: string) => startTransition(() => setSelection(current => ({ ...current, [key]: value })))
  const refresh = () => {
    setRefreshing(true)
    timer.current = setTimeout(() => {
      startTransition(() => setSelection(current => ({ ...current, revision: current.revision + 1 })))
      setRefreshing(false)
    }, REFRESH_DELAY)
  }
  return { selection, update, refresh, pending: refreshing || transitioning }
}

export function ChartDashboards({ dashboard = "activity" }: { dashboard?: ChartDashboardName }) {
  const { selection, update, refresh, pending } = useDashboardSelection()
  const config = DASHBOARDS[dashboard]
  const model = dashboardModel(dashboard, selection)
  const Panels = DASHBOARD_PANELS[dashboard]
  const segmentLabel = dashboard === "delivery" ? "Phase" : dashboard === "operations" ? "Environment" : "Audience"
  const deviceLabel = dashboard === "operations" ? "Region" : "Device"
  return <section data-slot="chart-dashboard" data-dashboard={dashboard} aria-label={config.title} aria-busy={pending} className="flex min-w-0 w-full flex-col overflow-hidden rounded-container border border-border bg-background-page text-left">
    <div className="flex flex-wrap items-start justify-between gap-lg border-b border-border bg-background-surface p-lg"><div className="flex flex-col gap-xs"><h3 className="text-heading-3">{config.title}</h3><p className="text-sm text-text-secondary">{config.subtitle}. Original illustrative data.</p></div><Button size="sm" variant="secondary" onClick={refresh} disabled={pending}><IconRefresh size={16} />{pending ? "Refreshing" : "Refresh"}</Button></div>
    <div className="flex flex-wrap items-end gap-md border-b border-border bg-background-surface px-lg py-md">
      <DashboardSelect label="Period" value={selection.period} onChange={value => update("period", value)} options={[["7", "Last 7 days"], ["14", "Last 14 days"]]} />
      <DashboardSelect label={segmentLabel} value={selection.segment} onChange={value => update("segment", value)} options={[["all", dashboard === "operations" ? "All environments" : "All"], ["focused", dashboard === "delivery" ? "Discovery phase" : dashboard === "operations" ? "Preview" : "Returning"]]} />
      <DashboardSelect label={deviceLabel} value={selection.device} onChange={value => update("device", value)} options={[["all", "All"], ["focused", dashboard === "operations" ? "East" : "Phone"]]} />
      <DashboardSelect label="Comparison" value={selection.comparison} onChange={value => update("comparison", value)} options={[["previous", "Previous period"], ["year", "Prior year"]]} />
    </div>
    <div className="flex min-w-0 flex-col gap-lg p-lg">
      {dashboard !== "activity" && <DashboardMetrics model={model} name={dashboard} pending={pending} />}
      <Panels model={model} pending={pending} />
    </div>
    <p role="status" className="sr-only">{pending ? "Refreshing illustrative data; previous values remain visible." : `Showing ${selection.period} days of illustrative data.`}</p>
  </section>
}
