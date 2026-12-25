import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, TemplateRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, inject, input, linkedSignal, model, signal, untracked, viewChild } from "@angular/core"

import { createElement as h, styleText, type ChartNode } from "@/registry/werewolf/angular/lib/chart/h"
import { chartContext, chartDescriptionIds, chartTooltipPosition, isChartInspectionTarget, isChartNavigationKey, moveChartInspection, revealChartInspection } from "@/registry/werewolf/angular/lib/chart/interaction"
import { activityHeading, chartFormatter, chartGrid, chartInspection, chartLabels, chartLegend, chartTable, isCartesian, validateChart } from "@/registry/werewolf/angular/lib/chart/model"
import { ChartNodes } from "@/registry/werewolf/angular/lib/chart/nodes"
import { ChartPlot } from "@/registry/werewolf/angular/lib/chart/plot"
import { BOUNDARY, CHART_COLORS, HATCH_AREA_STYLE, MARK_STYLE, OTHER_FILL, PatternDefs, UPTIME_FILLS, UPTIME_INK, seriesDash, seriesFill } from "@/registry/werewolf/angular/lib/chart/plot-shared"
import type {
  ChartActive,
  ChartActivityDay,
  ChartProps as ChartConfig,
  ChartCohortRow,
  ChartFormatter,
  ChartItem,
  ChartLabels,
  ChartRange,
  ChartRow,
  ChartSeries,
  ChartUptimeRow,
  ChartUptimeSample,
} from "@/registry/werewolf/angular/lib/chart/types"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/angular/ui/table"
import { cn } from "@/registry/werewolf/lib/utils"

export type { ChartActivityDay, ChartCohortRow, ChartConfig, ChartFormatter, ChartItem, ChartLabels, ChartRange, ChartRow, ChartSeries, ChartUptimeRow, ChartUptimeSample }

export const DEFAULT_WIDTH = 320

const DEFAULT_HEIGHT = 256

const SPARKLINE_HEIGHT = 48

const COMPACT_HEIGHT = 32

// An empty plot is the same hatch as an empty track, over the whole plot area, with its message and action on top.
export const hatchedAreaClassName = "flex items-center justify-center rounded-container border border-border bg-background-raised"

export const hatchedAreaStyle = styleText(HATCH_AREA_STYLE)

export const rootClassName = "flex w-full min-w-0 flex-col gap-md font-sans text-sm text-text-primary"

export const plotClassName = "relative min-w-0 transition-opacity duration-medium ease-standard motion-reduce:transition-none data-pending:opacity-pending"

export const surfaceClassName = "relative min-w-0 rounded-inner outline-hidden focus-visible:focus-ring"

export const tooltipClassName = "pointer-events-none absolute left-0 top-0 z-tooltip w-max max-w-full wrap-anywhere rounded-container border border-transparent bg-background-inverse px-md py-sm text-sm text-text-inverse shadow-med starting:opacity-0 transition-opacity duration-fast ease-enter"

export function chartHeight(chart: ChartConfig) {
  if (chart.height !== undefined) return chart.height
  if (chart.type === "sparkline") return SPARKLINE_HEIGHT
  if (chart.type === "bar" && chart.compact) return COMPACT_HEIGHT
  return DEFAULT_HEIGHT
}

type Point = { x: number; y: number }
/** The mark under the pointer or reached with the arrow keys. */
type Inspection = { active: ChartActive | null; keyboard: boolean; pointer: Point | null }

/** A switch whose default follows the kind of chart: undefined leaves it to the chart. */
const whenSet = (value: boolean | "" | "true" | "false" | undefined) => (value === undefined ? undefined : booleanAttribute(value))

/** Compact keys: a short stroke for lines, keeping comparison dashes, a small swatch for filled marks, and a status swatch with its icon. */
function legendGlyph(chart: ChartConfig, index: number, uid: string, item: { id: string; neutral?: boolean }): { width: number; height: number; nodes: ChartNode } {
  const color = item.neutral ? OTHER_FILL : CHART_COLORS[index]
  if (isCartesian(chart) && chart.type !== "bar") {
    const dash = seriesDash(index, chart.series[index]?.comparison, chart.series.length > 4)
    return { width: 16, height: 12, nodes: h("line", { x1: "1", y1: "6", x2: "15", y2: "6", stroke: color, strokeWidth: "2", strokeLinecap: dash ? "butt" : "round", strokeDasharray: dash }) }
  }
  if (chart.type !== "timeline" && chart.type !== "uptime") {
    const patterned = isCartesian(chart) ? chart.series.length > 4 : chart.type !== "funnel" && chart.data.filter((entry) => !("role" in entry) || entry.role !== "other").length > 4
    const swatch = h("rect", { width: "10", height: "10", style: MARK_STYLE, fill: item.neutral ? OTHER_FILL : seriesFill(uid, index, patterned) })
    return { width: 10, height: 10, nodes: [patterned && h(PatternDefs, { uid }), swatch] }
  }
  const { id } = item
  const status = id === "success" || id === "warning" || id === "danger" || id === "unknown" ? id : null
  const known = status !== null && status !== "unknown"
  const cue = { success: "M 2 6 L 4 8 L 8 3", warning: "M 5 2 V 6 M 5 8 V 8.5", danger: "M 2.5 2.5 L 7.5 7.5 M 7.5 2.5 L 2.5 7.5", unknown: "M 2 5 H 8" }[status ?? "unknown"]
  const box = {
    x: "1",
    y: "1",
    width: "12",
    height: "12",
    style: MARK_STYLE,
    fill: status ? UPTIME_FILLS[status] : id === "series" ? CHART_COLORS[0] : OTHER_FILL,
    stroke: known ? "none" : BOUNDARY,
    strokeDasharray: status === "unknown" ? "2 2" : undefined,
  }
  const mark = { d: cue, transform: "translate(2 2)", fill: "none", stroke: known ? UPTIME_INK[status] : BOUNDARY, strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }
  return { width: 14, height: 14, nodes: [h("rect", box), h("path", mark)] }
}

/** `<ww-chart type="line" label="Weekly activity" [data]="rows" [series]="series" />`. The same numbers are in a table for screen readers. */
@Component({
  selector: "ww-chart",
  imports: [Button, ChartNodes, NgTemplateOutlet, Rest, Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow],
  template: `
    <ng-template #key let-item>
      <svg data-slot="chart-legend-glyph" aria-hidden="true" class="shrink-0" [attr.width]="item.glyph.width" [attr.height]="item.glyph.height" [attr.viewBox]="'0 0 ' + item.glyph.width + ' ' + item.glyph.height" [wwChartNodes]="item.glyph.nodes"></svg>
    </ng-template>
    <figure [wwRest]="rest" data-slot="chart" [attr.data-type]="type()" [attr.aria-labelledby]="uid + 'title'" [attr.aria-describedby]="describedBy() ?? null" [attr.aria-busy]="pending() || null" [class]="classes()">
      <figcaption [id]="uid + 'title'" [class]="captionClasses()">{{ caption() }}</figcaption>
      @if (description()) {<p [id]="uid + 'description'" class="text-sm text-text-secondary">{{ description() }}</p>}
      @if (context()) {<p [id]="uid + 'context'" class="sr-only">{{ context() }}</p>}
      <span role="status" class="sr-only">{{ pending() ? words().loading : "" }}</span>
      @if (error()) {
        <p data-slot="chart-invalid" class="text-sm text-text-danger">{{ words().invalid }}: {{ error() }}</p>
      } @else {
        <div #figure class="flex min-w-0 flex-col gap-md">
          <div data-slot="chart-plot" [attr.data-pending]="pending() || null" [class]="plotClasses">
            @if (empty() && pending()) {
              <div data-slot="chart-skeleton" aria-hidden="true" [class]="skeletonClasses" [style]="areaStyle" [style.min-height.px]="plotHeight()"></div>
            } @else if (empty() || allHidden()) {
              <div data-slot="chart-empty" [class]="emptyClasses" [style]="areaStyle" [style.min-height.px]="plotHeight()">
                <p class="m-0 rounded-full bg-background-raised px-md py-xs">{{ allHidden() ? words().noSeries : words().empty }}</p>
                <ng-container [ngTemplateOutlet]="emptyAction() ?? null" />
              </div>
            } @else {
              <!-- A group of marks that the arrow keys walk through, with a tooltip for the one in focus. -->
              <div
                #surface
                data-slot="chart-surface"
                role="group"
                [attr.data-keyboard-focus]="inspection().keyboard || null"
                [attr.aria-label]="label()"
                [attr.tabindex]="inspects() ? 0 : null"
                [class]="surfaceClasses"
                [wwChartNodes]="plot()"
              >
                @if (inspects() && info(); as info) {
                  <div
                    #tooltip
                    data-slot="chart-tooltip"
                    [id]="uid + 'tooltip'"
                    [attr.role]="active() ? 'tooltip' : null"
                    [attr.aria-hidden]="!active() || null"
                    [attr.data-state]="active() ? 'open' : 'closed'"
                    [class]="tooltipClasses"
                    [style.left.px]="tooltipPosition().left"
                    [style.top.px]="tooltipPosition().top"
                    (animationend)="active() || displayed.set(null)"
                  >
                    <div class="font-medium">{{ info.title }}</div>
                    <dl class="mt-xs grid gap-xs">
                      @for (entry of info.values; track $index) {
                        <div class="flex flex-wrap items-baseline justify-between gap-x-lg gap-y-xs data-active:font-medium" [attr.data-active]="(activeSeries() !== undefined && activeSeries() === entry.id) || null">
                          <dt class="flex items-center gap-sm text-text-inverse">@if (seriesIndex(entry.id) >= 0) {<svg aria-hidden="true" width="8" height="8"><circle cx="4" cy="4" r="4" [attr.fill]="colors[seriesIndex(entry.id)]" /></svg>}{{ entry.label }}</dt>
                          <dd class="font-mono tabular-nums">{{ entry.value }}</dd>
                        </div>
                      }
                    </dl>
                  </div>
                }
              </div>
            }
          </div>
          @if (legendItems().length) {
            <div data-slot="chart-legend" [attr.role]="toggles() ? 'group' : 'list'" class="flex flex-wrap items-center gap-x-xs gap-y-md">
              @for (item of legendItems(); track item.id) {
                @if (toggles()) {
                  <button wwButton variant="ghost" size="sm" [attr.aria-pressed]="!hidden().has(item.id)" (click)="toggle(item.id)"><ng-container [ngTemplateOutlet]="key" [ngTemplateOutletContext]="{ $implicit: item }" /><span [class]="hidden().has(item.id) ? 'text-text-tertiary line-through' : 'text-text-secondary'">{{ item.label }}</span></button>
                } @else {
                  <span role="listitem" class="inline-flex items-center gap-sm pr-md text-sm text-text-secondary"><ng-container [ngTemplateOutlet]="key" [ngTemplateOutletContext]="{ $implicit: item }" />{{ item.label }}</span>
                }
              }
            </div>
          }
          <span data-slot="chart-announcement" aria-live="polite" aria-atomic="true" class="sr-only">{{ announcement() }}</span>
          @if (tableMode() === "toggle") {
            <button wwButton data-slot="chart-data-toggle" variant="ghost" size="sm" class="self-start" [attr.aria-expanded]="tableVisible()" [attr.aria-controls]="uid + 'data'" (click)="tableOpen.set(!tableOpen())">{{ tableVisible() ? words().hideData : words().viewData }}</button>
          }
          <div [id]="uid + 'data'" data-slot="chart-data" [class]="tableVisible() ? 'min-w-0' : 'sr-only'">
            <ww-table>
              <caption wwTableCaption>{{ label() }}</caption>
              <thead wwTableHeader>
                <tr wwTableRow>@for (header of tableData().headers; track $index) {<th wwTableHead>{{ header }}</th>}</tr>
              </thead>
              <tbody wwTableBody>
                @for (row of tableData().rows; track row.id) {
                  <tr wwTableRow>
                    @for (cell of row.cells; track $index) {
                      @if ($first) {<th scope="row" class="px-md py-sm text-start font-medium">{{ cell }}</th>} @else {<td wwTableCell numeric>{{ cell }}</td>}
                    }
                  </tr>
                }
              </tbody>
            </ww-table>
          </div>
        </div>
      }
    </figure>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chart extends Part {
  readonly type = input.required<ChartConfig["type"]>()
  /** The chart's title, and its name for screen readers. */
  readonly label = input.required<string>()
  readonly data = input.required<ChartRow[] | ChartItem[] | ChartRange[] | ChartCohortRow[] | ChartUptimeRow[] | ChartActivityDay[]>()
  readonly series = input<ChartSeries[]>()
  readonly description = input<string>()
  readonly height = input<number>()
  readonly legend = input(undefined, { transform: whenSet })
  readonly interactive = input(undefined, { transform: whenSet })
  readonly pending = input(undefined, { transform: whenSet })
  readonly table = input<"toggle" | "visible" | "hidden">()
  readonly locale = input<string>()
  readonly labels = input<Partial<ChartLabels>>()
  readonly formatValue = input<ChartFormatter>()
  readonly xScale = input<"category" | "linear" | "time">()
  readonly formatX = input<(value: number) => string>()
  readonly domain = input<[number, number]>()
  readonly axes = input(undefined, { transform: whenSet })
  readonly grid = input(undefined, { transform: whenSet })
  readonly benchmark = input<{ value: number; label?: string }>()
  /** The ids of the hidden series: bind it with [(hiddenSeries)]. */
  readonly hiddenSeries = model<string[]>()
  readonly stack = input<"none" | "normal">()
  readonly orientation = input<"vertical" | "horizontal">()
  readonly layout = input<"grouped" | "stacked" | "percentage">()
  readonly compact = input(undefined, { transform: whenSet })
  readonly markers = input<"end" | "extremes">()
  readonly range = input<[number, number]>()
  readonly marker = input<{ value: number; label: string }>()
  readonly columns = input<Array<{ id: string; label: string }>>()
  readonly thresholds = input<[number, number, number, number]>()
  readonly weekStartsOn = input<0 | 1>()
  readonly ariaDescribedby = input<string>(undefined, { alias: "aria-describedby" })
  /** `<ng-template #emptyAction>`: shown under the empty message, such as a link that imports data. */
  readonly emptyAction = contentChild("emptyAction", { read: TemplateRef, descendants: false })

  protected readonly uid = useId("chart").replace(/[^a-zA-Z0-9_-]/g, "")

  // The chart as the shared drawing code reads it: only the inputs that were set.
  private readonly chart = computed(() => {
    const own = {
      type: this.type(),
      label: this.label(),
      data: this.data(),
      series: this.series(),
      description: this.description(),
      height: this.height(),
      legend: this.legend(),
      interactive: this.interactive(),
      pending: this.pending(),
      table: this.table(),
      locale: this.locale(),
      labels: this.labels(),
      formatValue: this.formatValue(),
      xScale: this.xScale(),
      formatX: this.formatX(),
      domain: this.domain(),
      axes: this.axes(),
      grid: this.grid(),
      benchmark: this.benchmark(),
      hiddenSeries: this.hiddenSeries(),
      stack: this.stack(),
      orientation: this.orientation(),
      layout: this.layout(),
      compact: this.compact(),
      markers: this.markers(),
      range: this.range(),
      marker: this.marker(),
      columns: this.columns(),
      thresholds: this.thresholds(),
      weekStartsOn: this.weekStartsOn(),
      "aria-describedby": this.ariaDescribedby(),
    }
    return Object.fromEntries(Object.entries(own).filter(([, value]) => value !== undefined)) as unknown as ChartConfig
  })

  protected readonly words = computed(() => chartLabels(this.labels()))
  protected readonly error = computed(() => validateChart(this.chart()))
  protected readonly context = computed(() => (this.error() ? undefined : chartContext(this.chart())))
  protected readonly describedBy = computed(() => chartDescriptionIds(this.chart(), this.uid, this.context()))
  private readonly compactBar = computed(() => this.type() === "bar" && this.compact() === true)
  protected readonly caption = computed(() => {
    const chart = this.chart()
    return !this.error() && chart.type === "activity" ? activityHeading(chart) : this.label()
  })

  private readonly figure = viewChild<ElementRef<HTMLElement>>("figure")
  private readonly surface = viewChild("surface", { read: ElementRef<HTMLElement> })
  private readonly tooltip = viewChild<ElementRef<HTMLElement>>("tooltip")
  /** Measured once the chart is on the page; the server draws the default. */
  private readonly width = signal(DEFAULT_WIDTH)

  protected readonly hidden = computed(() => new Set(isCartesian(this.chart()) ? (this.hiddenSeries() ?? []) : []))
  protected readonly empty = computed(() => {
    const chart = this.chart()
    if (chart.data.length === 0) return true
    return isCartesian(chart) && chart.data.every((row) => chart.series.every((entry) => row.values[entry.id] == null))
  })
  protected readonly allHidden = computed(() => {
    const chart = this.chart()
    return isCartesian(chart) && chart.series.every((entry) => this.hidden().has(entry.id))
  })
  protected readonly inspects = computed(() => this.interactive() ?? this.type() !== "sparkline")

  protected readonly inspection = signal<Inspection>({ active: null, keyboard: false, pointer: null })
  // A tap on a touch screen pins what it shows until the next tap.
  private pinned = false
  private dismissed = false
  private lastPointer: Point | null = null
  private pointerMode: "mouse" | "down" | "touchmove" = "mouse"
  private anchor: Point | null = null
  private pressed: ChartActive | null = null
  private readonly counts = computed(() => chartGrid(this.chart()))
  private readonly visible = computed(() => {
    const chart = this.chart()
    return isCartesian(chart) ? chart.series.flatMap((entry, index) => (this.hidden().has(entry.id) ? [] : [index])) : []
  })

  protected readonly active = computed(() => {
    const chart = this.chart()
    const { active } = this.inspection()
    const { rows, columns } = this.counts()
    if (!active || active.row >= rows || active.series >= columns) return null
    return isCartesian(chart) && this.hidden().has(chart.series[active.series]?.id) ? null : active
  })
  // The tooltip stays on screen through its exit animation, showing the mark it last showed.
  protected readonly displayed = linkedSignal<ChartActive | null, ChartActive | null>({ source: this.active, computation: (active, previous) => active ?? previous?.value ?? null })
  protected readonly info = computed(() => {
    const displayed = this.displayed()
    const { rows, columns } = this.counts()
    return displayed && displayed.row < rows && displayed.series < columns ? this.describe(displayed) : null
  })
  protected readonly tooltipPosition = signal({ left: 12, top: 12 })
  protected readonly activeSeries = computed(() => {
    const chart = this.chart()
    return isCartesian(chart) ? chart.series[this.active()?.series ?? -1]?.id : undefined
  })
  protected readonly announcement = computed(() => {
    const active = this.active()
    if (!active || !this.inspection().keyboard) return ""
    const { title, values } = this.describe(active)
    const only = this.activeSeries()
    return `${title}. ${values
      .filter((entry) => only === undefined || entry.id === only)
      .map((entry) => `${entry.label}: ${entry.value}`)
      .join(". ")}`
  })

  protected readonly plotHeight = computed(() => chartHeight(this.chart()))
  protected readonly plot = computed(() => {
    const chart = this.chart()
    return ChartPlot({
      chart,
      width: this.width(),
      height: this.plotHeight(),
      uid: this.uid,
      hidden: this.hidden(),
      active: this.inspects() ? this.active() : null,
      keyboard: this.inspection().keyboard,
      onInspect: this.inspects() ? this.inspect : () => {},
      format: chartFormatter(chart),
      labels: this.words(),
    })
  })

  /** A button for each series that can be hidden, or a list of keys. */
  protected readonly toggles = computed(() => ["line", "area", "bar", "sparkline"].includes(this.type()))
  protected readonly legendItems = computed(() => {
    const chart = this.chart()
    const items = chartLegend(chart)
    const shown = chart.legend ?? (chart.type !== "sparkline" && !this.compactBar() && !(chart.type === "bar" && chart.series.length === 1))
    if (!shown || ["cohort", "composition", "donut", "funnel"].includes(chart.type)) return []
    let color = 0
    return items.map((item, index) => ({ ...item, glyph: legendGlyph(chart, item.neutral ? 0 : color++, `${this.uid}legend${index}`, item) }))
  })

  // Hidden by default, since a table that opens in place pushes everything under the chart down.
  protected readonly tableMode = computed(() => this.table() ?? "hidden")
  protected readonly tableOpen = signal(false)
  protected readonly tableVisible = computed(() => this.tableMode() === "visible" || (this.tableMode() === "toggle" && this.tableOpen()))
  protected readonly tableData = computed(() => chartTable(this.chart(), chartFormatter(this.chart()), this.words()))

  protected readonly classes = computed(() => cn(rootClassName, this.class()))
  protected readonly captionClasses = computed(() => (this.type() === "sparkline" || this.compactBar() ? "sr-only" : this.type() === "activity" ? "text-heading-3 tabular-nums" : "font-medium"))
  protected readonly plotClasses = plotClassName
  protected readonly skeletonClasses = cn(hatchedAreaClassName, "motion-safe:animate-pulse")
  protected readonly emptyClasses = cn(hatchedAreaClassName, "flex-col gap-md px-md py-lg text-text-secondary")
  protected readonly surfaceClasses = surfaceClassName
  protected readonly tooltipClasses = cn(tooltipClassName, "data-[state=closed]:animate-exit-fade")
  protected readonly areaStyle = hatchedAreaStyle
  protected readonly colors = CHART_COLORS

  constructor() {
    super()
    afterRenderEffect((onCleanup) => {
      const figure = this.figure()?.nativeElement
      if (!figure) return
      const measure = (width: number) => {
        if (Number.isFinite(width) && width > 0) this.width.set(Math.floor(width))
      }
      measure(figure.getBoundingClientRect().width)
      if (typeof ResizeObserver === "undefined") return
      const observer = new ResizeObserver((entries) => entries.forEach((entry) => measure(entry.contentRect.width)))
      observer.observe(figure)
      onCleanup(() => observer.disconnect())
    })
    afterRenderEffect((onCleanup) => {
      const surface = this.surface()?.nativeElement
      if (!surface || !this.inspects()) return
      const listening = new AbortController()
      const listen = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void, capture = false) =>
        surface.addEventListener(type, listener, { capture, signal: listening.signal })
      listen("keydown", (event) => this.keydown(event))
      listen("focus", () => this.focused())
      listen("blur", () => this.blurred())
      listen("pointerdown", (event) => this.pointerdown(event))
      listen("pointerleave", () => {
        if (!this.pinned && !this.inspection().keyboard) this.close()
      })
      // Ahead of the marks, which then say what the pointer is on.
      listen("pointermove", (event) => this.pointermoveFirst(event, surface), true)
      listen("pointerdown", (event) => this.pointerdownFirst(event, surface), true)
      onCleanup(() => listening.abort())
    })
    afterRenderEffect(() => {
      const active = this.active()
      const { pointer } = this.inspection()
      this.width()
      this.chart()
      const surface = this.surface()?.nativeElement ?? null
      const tooltip = this.tooltip()?.nativeElement ?? null
      if (!active) return
      if (!pointer) revealChartInspection(surface, active)
      this.tooltipPosition.set(chartTooltipPosition(surface, tooltip, active, pointer))
    })
    // For a closing tooltip that never reports the end of its animation. How long it shows comes from the animation.
    afterRenderEffect((onCleanup) => {
      if (this.active() || !this.displayed()) return
      const timer = setTimeout(() => this.displayed.set(null), 1000)
      onCleanup(() => clearTimeout(timer))
    })
    const page = inject(DOCUMENT)
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const outside = (event: PointerEvent) => {
        if (event.target instanceof Node && !this.figure()?.nativeElement.contains(event.target)) this.close()
      }
      page.addEventListener("pointerdown", outside)
      destroyRef.onDestroy(() => page.removeEventListener("pointerdown", outside))
    })
  }

  private describe(active: ChartActive) {
    const chart = this.chart()
    const shown = isCartesian(chart) ? { ...chart, hiddenSeries: [...this.hidden()] } : chart
    return chartInspection(shown, active, chartFormatter(chart), this.words())
  }
  protected seriesIndex(id: string) {
    const chart = this.chart()
    return isCartesian(chart) ? chart.series.findIndex((entry) => entry.id === id) : -1
  }
  protected toggle(id: string) {
    const hidden = [...this.hidden()]
    this.hiddenSeries.set(hidden.includes(id) ? hidden.filter((entry) => entry !== id) : [...hidden, id])
  }

  private close(keyboard = false) {
    this.pinned = false
    const { active, keyboard: before, pointer } = untracked(this.inspection)
    if (active || pointer || before !== keyboard) this.inspection.set({ active: null, keyboard, pointer: null })
  }
  private readonly inspect = (active: ChartActive | null) => {
    if (this.pointerMode === "down") this.pressed = active
    if (this.dismissed || this.pointerMode === "touchmove" || this.pinned) return
    this.inspection.set({ active, keyboard: false, pointer: this.anchor })
  }

  private keydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault()
      this.dismissed = true
      this.close(true)
      this.surface()?.nativeElement.focus()
      return
    }
    if (!isChartNavigationKey(event.key)) return
    event.preventDefault()
    this.dismissed = false
    this.pinned = false
    const chart = this.chart()
    const visible = this.visible()
    const selected = this.inspection().active
    const current = selected && (!isCartesian(chart) || visible.includes(selected.series)) ? selected : { row: selected?.row ?? 0, series: visible[0] ?? 0 }
    this.inspection.set({ active: moveChartInspection({ chart, current, key: event.key, ...this.counts(), visible }), keyboard: true, pointer: null })
  }
  private focused() {
    if (this.pointerMode === "down") return
    this.dismissed = false
    if (this.counts().rows > 0) this.inspection.set({ active: { row: 0, series: this.visible()[0] ?? 0 }, keyboard: true, pointer: null })
  }
  private blurred() {
    this.pointerMode = "mouse"
    if (!this.pinned) this.close()
  }
  private anchorAt(event: PointerEvent, surface: HTMLElement) {
    const { left, top } = surface.getBoundingClientRect()
    this.anchor = { x: event.clientX - left, y: event.clientY - top }
  }
  private pointermoveFirst(event: PointerEvent, surface: HTMLElement) {
    this.pointerMode = event.pointerType === "touch" ? "touchmove" : "mouse"
    this.anchorAt(event, surface)
    const { clientX: x, clientY: y } = event
    if (this.lastPointer?.x === x && this.lastPointer.y === y) return
    this.lastPointer = { x, y }
    this.dismissed = false
    if (event.pointerType === "touch") return
    const hit = isChartInspectionTarget(event.target)
    const current = this.inspection()
    if (current.keyboard || (!hit && current.active)) this.inspection.set({ ...current, keyboard: false, active: hit ? current.active : null })
  }
  private pointerdownFirst(event: PointerEvent, surface: HTMLElement) {
    this.pointerMode = "down"
    this.dismissed = false
    this.pressed = null
    this.anchorAt(event, surface)
    const hit = isChartInspectionTarget(event.target)
    this.inspection.update((current) => ({ ...current, keyboard: false, active: hit ? current.active : null }))
  }
  private pointerdown(event: PointerEvent) {
    if (event.pointerType !== "touch") return
    if (this.pinned || !this.pressed) this.close()
    else this.pinned = true
  }
}
