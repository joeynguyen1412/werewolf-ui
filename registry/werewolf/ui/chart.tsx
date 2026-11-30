"use client"

import { useEffect, useLayoutEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type RefObject } from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { useDismiss } from "@/registry/werewolf/lib/behaviors-popup"
import { activityHeading, chartFormatter, chartGrid, chartInspection, chartLabels, chartLegend, chartTable, isCartesian, validateChart } from "@/registry/werewolf/lib/chart/model"
import { isChartInspectionTarget, chartTooltipPosition, chartContext, chartDescriptionIds, isChartNavigationKey, moveChartInspection, revealChartInspection } from "@/registry/werewolf/lib/chart/interaction"
import { HATCH_AREA_STYLE, MARK_STYLE, BOUNDARY, CHART_COLORS, PatternDefs, seriesDash, seriesFill, OTHER_FILL, UPTIME_FILLS, UPTIME_INK } from "@/registry/werewolf/lib/chart/plot-shared"
import { ChartPlot } from "@/registry/werewolf/lib/chart/plot"
import type { ChartActive, ChartLabels, ChartProps } from "@/registry/werewolf/lib/chart/types"
import { Button } from "@/registry/werewolf/ui/button"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/ui/table"

const DEFAULT_WIDTH = 320
const DEFAULT_HEIGHT = 256
const SPARKLINE_HEIGHT = 48
const COMPACT_HEIGHT = 32
const chartPropNames = new Set([
  "type", "data", "series", "label", "description", "height", "legend", "interactive", "pending", "table", "emptyAction", "locale", "labels", "formatValue", "className",
  "xScale", "formatX", "domain", "axes", "grid", "hiddenSeries", "defaultHiddenSeries", "onHiddenSeriesChange", "stack", "layout", "orientation", "compact", "range", "marker", "columns", "thresholds", "weekStartsOn",
])
// An empty plot is the same hatch as an empty track, over the whole plot area, with its message and action on top.
const hatchedAreaClassName = "flex items-center justify-center rounded-container border border-border bg-background-raised"
const hatchedAreaStyle = HATCH_AREA_STYLE
const rootClassName = "flex w-full min-w-0 flex-col gap-md font-sans text-sm text-text-primary"
const plotClassName = "relative min-w-0 transition-opacity duration-medium ease-standard motion-reduce:transition-none data-pending:opacity-pending"
const surfaceClassName = "relative min-w-0 rounded-inner outline-hidden focus-visible:focus-ring"
const tooltipClassName = "pointer-events-none absolute left-0 top-0 z-tooltip w-max max-w-full wrap-anywhere rounded-container border border-transparent bg-background-inverse px-md py-sm text-sm text-text-inverse shadow-med starting:opacity-0 transition-opacity duration-fast ease-enter motion-reduce:transition-none"

function figureAttributes(props: ChartProps): ComponentProps<"figure"> {
  // Removing the visualization vocabulary leaves only native attributes from ChartBase.
  return Object.fromEntries(Object.entries(props).filter(([key]) => !chartPropNames.has(key))) as ComponentProps<"figure">
}

// Measure before paint in the browser, so the first frame already has the container width.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

function useChartWidth(ref: RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = useState(DEFAULT_WIDTH)
  useIsomorphicLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = (value: number) => { if (Number.isFinite(value) && value > 0) setWidth(Math.floor(value)) }
    measure(element.getBoundingClientRect().width)
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(entries => { for (const entry of entries) measure(entry.contentRect.width) })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return width
}

function chartHeight(chart: ChartProps) {
  if (chart.height !== undefined) return chart.height
  if (chart.type === "sparkline") return SPARKLINE_HEIGHT
  if (chart.type === "bar" && chart.compact) return COMPACT_HEIGHT
  return DEFAULT_HEIGHT
}

function useChartVisibility(chart: ChartProps) {
  const [hiddenIds, setHiddenIds] = useState<string[]>(isCartesian(chart) ? (chart.defaultHiddenSeries ?? []) : [])
  const hiddenRef = useRef(hiddenIds)
  const controlled = isCartesian(chart) ? chart.hiddenSeries : undefined
  const hidden = new Set(controlled ?? hiddenIds)
  const toggle = (id: string) => {
    const next = new Set(controlled ?? hiddenRef.current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    const ids = [...next]
    if (controlled === undefined) { hiddenRef.current = ids; setHiddenIds(ids) }
    if (isCartesian(chart)) chart.onHiddenSeriesChange?.(ids)
  }
  return { hidden, toggle }
}

function isMissingChart(chart: ChartProps) {
  if (!isCartesian(chart)) return false
  return chart.data.every(row => chart.series.every(series => row.values[series.id] == null))
}

// Compact keys: a short stroke for lines (keeping comparison dashes), a small rounded swatch for filled marks,
// and a status swatch with its icon for timeline and uptime.
function LegendGlyph({ chart, index, uid, neutral, id }: { chart: ChartProps; index: number; uid: string; neutral?: boolean; id: string }) {
  const line = isCartesian(chart) && chart.type !== "bar"
  const color = neutral ? OTHER_FILL : CHART_COLORS[index]
  const patterned = isCartesian(chart) ? chart.series.length > 4 : chart.type !== "funnel" && chart.data.filter(item => !("role" in item) || item.role !== "other").length > 4
  const fill = neutral ? OTHER_FILL : seriesFill(uid, index, patterned)
  const dash = isCartesian(chart) ? seriesDash(index, chart.series[index]?.comparison, chart.series.length > 4) : undefined
  const status = id === "success" || id === "warning" || id === "danger" || id === "unknown" ? id : null
  const semantic = chart.type === "timeline" || chart.type === "uptime"
  if (line) return <svg data-slot="chart-legend-glyph" aria-hidden="true" width={16} height={12} viewBox="0 0 16 12" className="shrink-0">
    <line x1={1} y1={6} x2={15} y2={6} stroke={color} strokeWidth={2} strokeLinecap={dash ? "butt" : "round"} strokeDasharray={dash} />
  </svg>
  if (!semantic) return <svg data-slot="chart-legend-glyph" aria-hidden="true" width={10} height={10} viewBox="0 0 10 10" className="shrink-0">
    {patterned && <PatternDefs uid={uid} />}
    <rect width={10} height={10} style={MARK_STYLE} fill={fill} />
  </svg>
  const statusFill = status ? UPTIME_FILLS[status] : id === "series" ? CHART_COLORS[0] : OTHER_FILL
  const cue = { success: "M 2 6 L 4 8 L 8 3", warning: "M 5 2 V 6 M 5 8 V 8.5", danger: "M 2.5 2.5 L 7.5 7.5 M 7.5 2.5 L 2.5 7.5", unknown: "M 2 5 H 8" }[status ?? "unknown"]
  return <svg data-slot="chart-legend-glyph" aria-hidden="true" width={14} height={14} viewBox="0 0 14 14" className="shrink-0">
    <rect x={1} y={1} width={12} height={12} style={MARK_STYLE} fill={statusFill}
      stroke={status === "unknown" || !status ? BOUNDARY : "none"} strokeDasharray={status === "unknown" ? "2 2" : undefined} />
    <path d={cue} transform="translate(2 2)" fill="none" stroke={status && status !== "unknown" ? UPTIME_INK[status] : BOUNDARY} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

function ChartLegend({ chart, hidden, toggle, uid }: { chart: ChartProps; hidden: ReadonlySet<string>; toggle: (id: string) => void; uid: string }) {
  const items = chartLegend(chart)
  const compact = chart.type === "bar" && chart.compact
  const enabled = chart.legend ?? (chart.type !== "sparkline" && !compact && !(chart.type === "bar" && chart.series.length === 1))
  if (!enabled || items.length === 0 || chart.type === "cohort" || chart.type === "composition" || chart.type === "donut" || chart.type === "funnel") return null
  let paletteIndex = 0
  return <div data-slot="chart-legend" role={isCartesian(chart) ? "group" : "list"} className="flex flex-wrap items-center gap-x-xs gap-y-md">
    {items.map((item, itemIndex) => {
      const index = chart.type === "funnel" ? 0 : item.neutral ? 0 : paletteIndex++
      const glyph = <LegendGlyph chart={chart} index={index} uid={`${uid}legend${itemIndex}`} neutral={item.neutral} id={item.id} />
      return isCartesian(chart)
        ? <Button key={item.id} variant="ghost" size="sm" aria-pressed={!hidden.has(item.id)} onClick={() => toggle(item.id)}>
          {glyph}<span className={hidden.has(item.id) ? "text-text-tertiary line-through" : "text-text-secondary"}>{item.label}</span>
        </Button>
        : <span key={item.id} role="listitem" className="inline-flex items-center gap-sm pr-md text-sm text-text-secondary">{glyph}{item.label}</span>
    })}
  </div>
}

function ChartData({ chart, labels, uid }: { chart: ChartProps; labels: ChartLabels; uid: string }) {
  // Hidden by default: a table opening in place pushes everything under the chart down. Show the data elsewhere.
  const mode = chart.table ?? "hidden"
  const [open, setOpen] = useState(false)
  const data = chartTable(chart, chartFormatter(chart), labels)
  const visible = mode === "visible" || (mode === "toggle" && open)
  return <>
    {mode === "toggle" && <Button data-slot="chart-data-toggle" variant="ghost" size="sm" aria-expanded={visible} aria-controls={`${uid}data`}
      onClick={() => setOpen(value => !value)} className="self-start">{visible ? labels.hideData : labels.viewData}</Button>}
    <div id={`${uid}data`} data-slot="chart-data" className={visible ? "min-w-0" : "sr-only"}>
      <Table>
        <TableCaption>{chart.label}</TableCaption>
        <TableHeader><TableRow>{data.headers.map((header, index) => <TableHead key={index}>{header}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{data.rows.map(row => <TableRow key={row.id}>{row.cells.map((cell, index) => index === 0
          ? <th key={index} scope="row" className="px-md py-sm text-start font-medium">{cell}</th>
          : <TableCell key={index} numeric>{cell}</TableCell>)}</TableRow>)}</TableBody>
      </Table>
    </div>
  </>
}

type InspectionState = { active: ChartActive | null; keyboard: boolean; pointer: {x: number; y: number} | null }
function useChartInspection(chart: ChartProps, hidden: ReadonlySet<string>, figure: RefObject<HTMLElement | null>, surface: RefObject<HTMLDivElement | null>) {
  const [state, setState] = useState<InspectionState>({ active: null, keyboard: false, pointer: null })
  const pinned = useRef(false)
  const dismissed = useRef(false)
  const lastPointer = useRef<{ x: number; y: number } | null>(null)
  const pointerMode = useRef("mouse")
  const anchor = useRef<{x: number; y: number} | null>(null)
  const pressed = useRef<ChartActive | null>(null)
  const counts = chartGrid(chart)
  const visible = isCartesian(chart) ? chart.series.flatMap((series, index) => hidden.has(series.id) ? [] : [index]) : []
  const close = (keyboard = false) => { pinned.current = false; setState({ active: null, keyboard, pointer: null }) }
  const first = () => ({ row: 0, series: visible[0] ?? 0 })
  const inspect = (active: ChartActive | null) => {
    if (pointerMode.current === "down") pressed.current = active
    if (dismissed.current || pointerMode.current === "touchmove") return
    if (!pinned.current) setState({ active, keyboard: false, pointer: anchor.current })
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); dismissed.current = true; close(true); surface.current?.focus(); return }
    if (!isChartNavigationKey(event.key)) return
    event.preventDefault(); dismissed.current = false; pinned.current = false
    const selected = state.active
    const current = selected && (!isCartesian(chart) || visible.includes(selected.series))
      ? selected : { row: selected?.row ?? 0, series: visible[0] ?? 0 }
    const active = moveChartInspection({ chart, current, key: event.key, ...counts, visible })
    setState({ active, keyboard: true, pointer: null })
  }
  const onFocus = () => { if (pointerMode.current === "down") return; dismissed.current = false; if (counts.rows > 0) setState({ active: first(), keyboard: true, pointer: null }) }
  const onPointerMoveCapture = (event: PointerEvent<HTMLDivElement>) => {
    pointerMode.current = event.pointerType === "touch" ? "touchmove" : "mouse"
    const position = { x: event.clientX, y: event.clientY }
    const bounds = event.currentTarget.getBoundingClientRect()
    anchor.current = { x: position.x - bounds.left, y: position.y - bounds.top }
    if (lastPointer.current?.x !== position.x || lastPointer.current.y !== position.y) {
      dismissed.current = false
      if (event.pointerType !== "touch") {
        const hit = isChartInspectionTarget(event.target)
        setState(current => current.keyboard || (!hit && current.active)
          ? { ...current, keyboard: false, active: hit ? current.active : null } : current)
      }
    }
    lastPointer.current = position
  }
  const onPointerDownCapture = (event: PointerEvent<HTMLDivElement>) => {
    pointerMode.current = "down"; dismissed.current = false; pressed.current = null
    const bounds = event.currentTarget.getBoundingClientRect()
    anchor.current = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    const hit = isChartInspectionTarget(event.target)
    setState(current => ({ ...current, keyboard: false, active: hit ? current.active : null }))
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return
    if (pinned.current || !pressed.current) close()
    else pinned.current = true
  }
  const onPointerLeave = () => { if (!pinned.current && !state.keyboard) close() }
  useDismiss({
    enabled: true,
    inside: [figure],
    escape: false,
    onDismiss: () => { pinned.current = false; setState({ active: null, keyboard: false, pointer: null }) },
  })
  return { state, inspect, events: { onKeyDown, onFocus, onBlur: () => { pointerMode.current = "mouse"; if (!pinned.current) close() }, onPointerMoveCapture, onPointerDownCapture, onPointerDown, onPointerLeave } }
}

function InspectionTooltip({ chart, active, uid, surface, width, pointer }: { chart: ChartProps; active: ChartActive | null; uid: string; surface: RefObject<HTMLDivElement | null>; width: number; pointer: InspectionState["pointer"] }) {
  const tooltip = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ left: 12, top: 12 })
  useLayoutEffect(() => {
    if (!active) return
    if (!pointer) revealChartInspection(surface.current, active)
    setPosition(chartTooltipPosition(surface.current, tooltip.current, active, pointer))
  }, [active, surface, width, chart, pointer])
  const [previous, setPrevious] = useState(active)
  useEffect(() => {
    if (active) { setPrevious(active); return }
    // Removal fallback only: the visible duration comes from the exit animation token.
    const timeout = setTimeout(() => setPrevious(null), 1000)
    return () => clearTimeout(timeout)
  }, [active])
  const displayed = active ?? previous
  if (!displayed) return null
  const info = chartInspection(chart, displayed, chartFormatter(chart), chartLabels(chart.labels))
  return <div ref={tooltip} style={position} id={`${uid}tooltip`} role={active ? "tooltip" : undefined} aria-hidden={!active || undefined}
    data-slot="chart-tooltip" data-state={active ? "open" : "closed"}
    onAnimationEnd={() => { if (!active) setPrevious(null) }} className={cn(tooltipClassName, "data-[state=closed]:animate-exit-fade")}>
    <div className="font-medium">{info.title}</div>
    <dl className="mt-xs grid gap-xs">{info.values.map((value, index) => <div key={index} data-active={isCartesian(chart) && chart.series[active?.series ?? -1]?.id === value.id || undefined} className="flex flex-wrap items-baseline justify-between gap-x-lg gap-y-xs data-active:font-medium">
      <dt className="flex items-center gap-sm text-text-inverse">{isCartesian(chart) && chart.series.some(series => series.id === value.id) && <svg aria-hidden="true" width={8} height={8}><circle cx={4} cy={4} r={4} fill={CHART_COLORS[chart.series.findIndex(series => series.id === value.id)]} /></svg>}{value.label}</dt><dd className="font-mono tabular-nums">{value.value}</dd>
    </div>)}</dl>
  </div>
}

function inspectionAnnouncement(chart: ChartProps, active: ChartActive | null, keyboard: boolean) {
  if (!active || !keyboard) return ""
  const info = chartInspection(chart, active, chartFormatter(chart), chartLabels(chart.labels))
  const selectedId = isCartesian(chart) ? chart.series[active.series]?.id : undefined
  const entries = selectedId ? info.values.filter(value => value.id === selectedId) : info.values
  return `${info.title}. ${entries.map(value => `${value.label}: ${value.value}`).join(". ")}`
}

function ChartContent({ chart, uid }: { chart: ChartProps; uid: string }) {
  const figure = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const width = useChartWidth(figure)
  const { hidden, toggle } = useChartVisibility(chart)
  const inspection = useChartInspection(chart, hidden, figure, surface)
  const effective = isCartesian(chart) ? { ...chart, hiddenSeries: [...hidden] } : chart
  const labels = chartLabels(chart.labels)
  const allHidden = isCartesian(chart) && chart.series.every(series => hidden.has(series.id))
  const empty = chart.data.length === 0 || isMissingChart(chart)
  const interactive = chart.interactive ?? (chart.type !== "sparkline")
  const current = inspection.state.active
  const counts = chartGrid(chart)
  const active = current && current.row < counts.rows && current.series < counts.columns && (!isCartesian(chart) || !hidden.has(chart.series[current.series]?.id)) ? current : null
  return <div ref={figure} className="flex min-w-0 flex-col gap-md">
    <div data-slot="chart-plot" data-pending={chart.pending || undefined} className={plotClassName}>
      {empty && chart.pending ? <div data-slot="chart-skeleton" aria-hidden="true" className={cn(hatchedAreaClassName, "motion-safe:animate-pulse")} style={{ ...hatchedAreaStyle, minHeight: chartHeight(chart) }} />
        : empty || allHidden ? <div data-slot="chart-empty" className={cn(hatchedAreaClassName, "flex-col gap-md px-md py-lg text-text-secondary")} style={{ ...hatchedAreaStyle, minHeight: chartHeight(chart) }}>
          <p className="m-0 rounded-full bg-background-raised px-md py-xs">{allHidden ? labels.noSeries : labels.empty}</p>
          {chart.emptyAction}
        </div>
        : <div ref={surface} data-slot="chart-surface" data-keyboard-focus={inspection.state.keyboard || undefined} role="group" aria-label={chart.label}
          tabIndex={interactive ? 0 : undefined} className={surfaceClassName}
          {...(interactive ? inspection.events : {})}>
          <ChartPlot chart={chart} width={width} height={chartHeight(chart)} uid={uid} hidden={hidden}
            active={interactive ? active : null} keyboard={inspection.state.keyboard} onInspect={interactive ? inspection.inspect : () => {}} format={chartFormatter(chart)} labels={labels} />
          {interactive && <InspectionTooltip chart={effective} active={active} uid={uid} surface={surface} width={width} pointer={inspection.state.pointer} />}
        </div>}
    </div>
    <ChartLegend chart={chart} hidden={hidden} toggle={toggle} uid={uid} />
    <span data-slot="chart-announcement" aria-live="polite" aria-atomic="true" className="sr-only">{inspectionAnnouncement(effective, active, inspection.state.keyboard)}</span>
    <ChartData chart={chart} labels={labels} uid={uid} />
  </div>
}

function Chart(props: ChartProps) {
  const uid = `chart${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const labels = chartLabels(props.labels)
  const error = validateChart(props)
  const context = error ? undefined : chartContext(props)
  const describedBy = chartDescriptionIds(props, uid, context)
  return <figure {...figureAttributes(props)} data-slot="chart" data-type={props.type} aria-labelledby={`${uid}title`}
    aria-describedby={describedBy} aria-busy={props.pending || undefined}
    className={cn(rootClassName, props.className)}>
    <figcaption id={`${uid}title`} className={props.type === "sparkline" || (props.type === "bar" && props.compact) ? "sr-only" : props.type === "activity" ? "text-heading-3 tabular-nums" : "font-medium"}>{!error && props.type === "activity" ? activityHeading(props) : props.label}</figcaption>
    {props.description && <p id={`${uid}description`} className="text-sm text-text-secondary">{props.description}</p>}
    {context && <p id={`${uid}context`} className="sr-only">{context}</p>}
    <span role="status" className="sr-only">{props.pending ? labels.loading : ""}</span>
    {error ? <p data-slot="chart-invalid" className="text-sm text-text-danger">{labels.invalid}: {error}</p> : <ChartContent chart={props} uid={uid} />}
  </figure>
}

export { Chart }
export type { ChartProps, ChartSeries, ChartRow, ChartItem, ChartRange, ChartCohortRow, ChartUptimeRow, ChartUptimeSample, ChartActivityDay, ChartLabels } from "@/registry/werewolf/lib/chart/types"
