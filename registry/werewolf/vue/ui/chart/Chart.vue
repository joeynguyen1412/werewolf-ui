<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, watch, type FunctionalComponent } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { activityHeading, chartFormatter, chartGrid, chartInspection, chartLabels, chartLegend, chartTable, isCartesian, validateChart } from "@/registry/werewolf/vue/lib/chart/model"
import {
  chartContext,
  chartDescriptionIds,
  chartTooltipPosition,
  isChartInspectionTarget,
  isChartNavigationKey,
  moveChartInspection,
  revealChartInspection,
} from "@/registry/werewolf/vue/lib/chart/interaction"
import { BOUNDARY, CHART_COLORS, MARK_STYLE, OTHER_FILL, PatternDefs, UPTIME_FILLS, UPTIME_INK, seriesDash, seriesFill } from "@/registry/werewolf/vue/lib/chart/plot-shared"
import { ChartPlot } from "@/registry/werewolf/vue/lib/chart/plot"
import type { ChartActive, ChartProps as ChartConfig } from "@/registry/werewolf/vue/lib/chart/types"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/vue/ui/table"
import {
  DEFAULT_WIDTH,
  chartHeight,
  hatchedAreaClassName,
  hatchedAreaStyle,
  plotClassName,
  rootClassName,
  surfaceClassName,
  tooltipClassName,
  type ChartProps,
} from "."

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ChartProps>(), {
  legend: undefined,
  interactive: undefined,
  pending: undefined,
  axes: undefined,
  grid: undefined,
  compact: undefined,
})
const hiddenModel = defineModel<string[] | undefined>("hiddenSeries", { default: undefined })
defineSlots<{ "empty-action"?: () => unknown }>()

const attrs = useAttrs()
const uid = `chart${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`

// The caller's aria-describedby is joined with the ids of the chart's own description; the other attributes reach the figure.
const split = computed(() => {
  const {
    "aria-describedby": describedBy,
    ...figure
  } = attrs
  return { describedBy: typeof describedBy === "string" ? describedBy : undefined, figure }
})
const figureAttrs = computed(() => split.value.figure)
// The chart as the shared drawing code reads it: only the props that were set.
const chart = computed(() => {
  const own = Object.fromEntries(Object.entries(props).filter(([key, value]) => value !== undefined && key !== "class"))
  if (hiddenModel.value !== undefined) own.hiddenSeries = hiddenModel.value
  const config = own as ChartConfig
  if (!split.value.describedBy) return config
  const described = {
    "aria-describedby": split.value.describedBy,
  }
  return { ...config, ...described }
})

const labels = computed(() => chartLabels(chart.value.labels))
const error = computed(() => validateChart(chart.value))
const context = computed(() => (error.value ? undefined : chartContext(chart.value)))
const describedBy = computed(() => chartDescriptionIds(chart.value, uid, context.value))
const compactBar = computed(() => props.type === "bar" && props.compact === true)
const captionClass = computed(() => (props.type === "sparkline" || compactBar.value ? "sr-only" : props.type === "activity" ? "text-heading-3 tabular-nums" : "font-medium"))
const caption = computed(() => (!error.value && chart.value.type === "activity" ? activityHeading(chart.value) : props.label))

// Width: measured before the first paint in the browser, the default on the server.
const figure = ref<HTMLDivElement | null>(null)
const surface = ref<HTMLDivElement | null>(null)
const tooltip = ref<HTMLDivElement | null>(null)
const width = ref(DEFAULT_WIDTH)
let resizeObserver: ResizeObserver | undefined
const measure = (value: number) => {
  if (Number.isFinite(value) && value > 0) width.value = Math.floor(value)
}
watch(
  figure,
  (element) => {
    resizeObserver?.disconnect()
    resizeObserver = undefined
    if (!element) return
    measure(element.getBoundingClientRect().width)
    if (typeof ResizeObserver === "undefined") return
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) measure(entry.contentRect.width)
    })
    resizeObserver.observe(element)
  },
  { flush: "post" },
)

// Series visibility: v-model:hiddenSeries when bound, otherwise the chart keeps it, starting from defaultHiddenSeries.
const hidden = computed(() => new Set(isCartesian(chart.value) ? (hiddenModel.value ?? props.defaultHiddenSeries ?? []) : []))
function toggle(id: string) {
  const next = new Set(hidden.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  hiddenModel.value = [...next]
}

const empty = computed(() => {
  const value = chart.value
  if (value.data.length === 0) return true
  if (!isCartesian(value)) return false
  return value.data.every((row) => value.series.every((series) => row.values[series.id] == null))
})
const allHidden = computed(() => isCartesian(chart.value) && chart.value.series.every((series) => hidden.value.has(series.id)))
const interactive = computed(() => props.interactive ?? props.type !== "sparkline")
const plotHeight = computed(() => chartHeight(chart.value))
const effective = computed(() => (isCartesian(chart.value) ? { ...chart.value, hiddenSeries: [...hidden.value] } : chart.value))

// Inspection: the mark under the pointer or reached with the arrow keys, pinned by a tap on touch screens.
type InspectionState = { active: ChartActive | null; keyboard: boolean; pointer: { x: number; y: number } | null }
const state = shallowRef<InspectionState>({ active: null, keyboard: false, pointer: null })
let pinned = false
let dismissed = false
let lastPointer: { x: number; y: number } | null = null
let pointerMode = "mouse"
let anchor: { x: number; y: number } | null = null
let pressed: ChartActive | null = null
const counts = computed(() => chartGrid(chart.value))
const visible = computed(() => (isCartesian(chart.value) ? chart.value.series.flatMap((series, index) => (hidden.value.has(series.id) ? [] : [index])) : []))
const close = (keyboard = false) => {
  pinned = false
  state.value = { active: null, keyboard, pointer: null }
}
function inspect(active: ChartActive | null) {
  if (pointerMode === "down") pressed = active
  if (dismissed || pointerMode === "touchmove") return
  if (!pinned) state.value = { active, keyboard: false, pointer: anchor }
}
const events = {
  keydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault()
      dismissed = true
      close(true)
      surface.value?.focus()
      return
    }
    if (!isChartNavigationKey(event.key)) return
    event.preventDefault()
    dismissed = false
    pinned = false
    const selected = state.value.active
    const current = selected && (!isCartesian(chart.value) || visible.value.includes(selected.series)) ? selected : { row: selected?.row ?? 0, series: visible.value[0] ?? 0 }
    const active = moveChartInspection({ chart: chart.value, current, key: event.key, ...counts.value, visible: visible.value })
    state.value = { active, keyboard: true, pointer: null }
  },
  focus() {
    if (pointerMode === "down") return
    dismissed = false
    if (counts.value.rows > 0) state.value = { active: { row: 0, series: visible.value[0] ?? 0 }, keyboard: true, pointer: null }
  },
  blur() {
    pointerMode = "mouse"
    if (!pinned) close()
  },
  pointermoveCapture(event: PointerEvent) {
    pointerMode = event.pointerType === "touch" ? "touchmove" : "mouse"
    const position = { x: event.clientX, y: event.clientY }
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
    anchor = { x: position.x - bounds.left, y: position.y - bounds.top }
    if (lastPointer?.x !== position.x || lastPointer.y !== position.y) {
      dismissed = false
      if (event.pointerType !== "touch") {
        const hit = isChartInspectionTarget(event.target)
        const current = state.value
        if (current.keyboard || (!hit && current.active)) state.value = { ...current, keyboard: false, active: hit ? current.active : null }
      }
    }
    lastPointer = position
  },
  pointerdownCapture(event: PointerEvent) {
    pointerMode = "down"
    dismissed = false
    pressed = null
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
    anchor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    const hit = isChartInspectionTarget(event.target)
    state.value = { ...state.value, keyboard: false, active: hit ? state.value.active : null }
  },
  pointerdown(event: PointerEvent) {
    if (event.pointerType !== "touch") return
    if (pinned || !pressed) close()
    else pinned = true
  },
  pointerleave() {
    if (!pinned && !state.value.keyboard) close()
  },
}

// A press outside the chart closes the inspection.
const outside = (event: PointerEvent) => {
  const target = event.target
  if (!(target instanceof Node) || figure.value?.contains(target)) return
  pinned = false
  state.value = { active: null, keyboard: false, pointer: null }
}
onMounted(() => document.addEventListener("pointerdown", outside))
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", outside)
  resizeObserver?.disconnect()
  clearTimeout(exitTimer)
})

const active = computed(() => {
  const current = state.value.active
  const { rows, columns } = counts.value
  return current && current.row < rows && current.series < columns && (!isCartesian(chart.value) || !hidden.value.has(chart.value.series[current.series]?.id)) ? current : null
})

// The tooltip stays on screen through its exit animation, showing the mark it last showed.
const previous = shallowRef<ChartActive | null>(active.value)
let exitTimer: ReturnType<typeof setTimeout> | undefined
watch(active, (value) => {
  clearTimeout(exitTimer)
  if (value) previous.value = value
  // Removal fallback only: the visible duration comes from the exit animation token.
  else exitTimer = setTimeout(() => (previous.value = null), 1000)
})
const displayed = computed(() => active.value ?? previous.value)
const info = computed(() => (displayed.value ? chartInspection(effective.value, displayed.value, chartFormatter(effective.value), chartLabels(effective.value.labels)) : null))
const tooltipPosition = ref({ left: 12, top: 12 })
watch(
  [active, width, chart, () => state.value.pointer],
  async () => {
    const value = active.value
    if (!value) return
    await nextTick()
    if (!state.value.pointer) revealChartInspection(surface.value, value)
    tooltipPosition.value = chartTooltipPosition(surface.value, tooltip.value, value, state.value.pointer)
  },
  { flush: "post" },
)
const tooltipStyle = computed(() => ({ left: `${tooltipPosition.value.left}px`, top: `${tooltipPosition.value.top}px` }))
const seriesIndex = (id: string) => (isCartesian(effective.value) ? effective.value.series.findIndex((series) => series.id === id) : -1)
const activeSeriesId = computed(() => (isCartesian(effective.value) ? effective.value.series[active.value?.series ?? -1]?.id : undefined))

const announcement = computed(() => {
  const value = active.value
  if (!value || !state.value.keyboard) return ""
  const shown = effective.value
  const result = chartInspection(shown, value, chartFormatter(shown), chartLabels(shown.labels))
  const selectedId = isCartesian(shown) ? shown.series[value.series]?.id : undefined
  const entries = selectedId ? result.values.filter((entry) => entry.id === selectedId) : result.values
  return `${result.title}. ${entries.map((entry) => `${entry.label}: ${entry.value}`).join(". ")}`
})

const Plot: FunctionalComponent = () =>
  ChartPlot({
    chart: chart.value,
    width: width.value,
    height: plotHeight.value,
    uid,
    hidden: hidden.value,
    active: interactive.value ? active.value : null,
    keyboard: state.value.keyboard,
    onInspect: interactive.value ? inspect : () => {},
    format: chartFormatter(chart.value),
    labels: labels.value,
  }) as ReturnType<FunctionalComponent>

// Legend: a toggle per series for line, area and bar, a list of keys for timeline, uptime and activity.
const legendItems = computed(() => {
  const value = chart.value
  const items = chartLegend(value)
  const enabled = value.legend ?? (value.type !== "sparkline" && !compactBar.value && !(value.type === "bar" && value.series.length === 1))
  if (!enabled || items.length === 0 || ["cohort", "composition", "donut", "funnel"].includes(value.type)) return []
  let paletteIndex = 0
  return items.map((item, itemIndex) => {
    const index = value.type === "funnel" ? 0 : item.neutral ? 0 : paletteIndex++
    return { ...item, glyph: glyphOf(value, index, `${uid}legend${itemIndex}`, item.neutral, item.id) }
  })
})

// Compact keys: a short stroke for lines (keeping comparison dashes), a small rounded swatch for filled marks,
// and a status swatch with its icon for timeline and uptime.
function glyphOf(value: ChartConfig, index: number, glyphUid: string, neutral: boolean | undefined, id: string) {
  const color = neutral ? OTHER_FILL : CHART_COLORS[index]
  const patterned = isCartesian(value) ? value.series.length > 4 : value.type !== "funnel" && value.data.filter((item) => !("role" in item) || item.role !== "other").length > 4
  if (isCartesian(value) && value.type !== "bar") {
    const dash = seriesDash(index, value.series[index]?.comparison, value.series.length > 4)
    return { kind: "line" as const, color, dash }
  }
  if (value.type !== "timeline" && value.type !== "uptime") return { kind: "swatch" as const, uid: glyphUid, patterned, fill: neutral ? OTHER_FILL : seriesFill(glyphUid, index, patterned) }
  const status = id === "success" || id === "warning" || id === "danger" || id === "unknown" ? id : null
  const cue = { success: "M 2 6 L 4 8 L 8 3", warning: "M 5 2 V 6 M 5 8 V 8.5", danger: "M 2.5 2.5 L 7.5 7.5 M 7.5 2.5 L 2.5 7.5", unknown: "M 2 5 H 8" }[status ?? "unknown"]
  return {
    kind: "status" as const,
    fill: status ? UPTIME_FILLS[status] : id === "series" ? CHART_COLORS[0] : OTHER_FILL,
    stroke: status === "unknown" || !status ? BOUNDARY : "none",
    dash: status === "unknown" ? "2 2" : undefined,
    cue,
    ink: status && status !== "unknown" ? UPTIME_INK[status] : BOUNDARY,
  }
}
const Patterns: FunctionalComponent<{ uid: string }> = (p) => PatternDefs(p) as ReturnType<FunctionalComponent>

// Data table: hidden by default, since a table opening in place pushes everything under the chart down.
const tableMode = computed(() => props.table ?? "hidden")
const tableOpen = ref(false)
const tableVisible = computed(() => tableMode.value === "visible" || (tableMode.value === "toggle" && tableOpen.value))
const tableData = computed(() => chartTable(chart.value, chartFormatter(chart.value), labels.value))
</script>

<template>
  <figure
    v-bind="figureAttrs"
    data-slot="chart"
    :data-type="type"
    :aria-labelledby="`${uid}title`"
    :aria-describedby="describedBy"
    :aria-busy="pending || undefined"
    :class="cn(rootClassName, props.class)"
  >
    <figcaption :id="`${uid}title`" :class="captionClass">{{ caption }}</figcaption>
    <p v-if="description" :id="`${uid}description`" class="text-sm text-text-secondary">{{ description }}</p>
    <p v-if="context" :id="`${uid}context`" class="sr-only">{{ context }}</p>
    <span role="status" class="sr-only">{{ pending ? labels.loading : "" }}</span>
    <p v-if="error" data-slot="chart-invalid" class="text-sm text-text-danger">{{ labels.invalid }}: {{ error }}</p>
    <div v-else ref="figure" class="flex min-w-0 flex-col gap-md">
      <div data-slot="chart-plot" :data-pending="pending || undefined" :class="plotClassName">
        <div
          v-if="empty && pending"
          data-slot="chart-skeleton"
          aria-hidden="true"
          :class="cn(hatchedAreaClassName, 'motion-safe:animate-pulse')"
          :style="{ ...hatchedAreaStyle, minHeight: `${plotHeight}px` }"
        />
        <div
          v-else-if="empty || allHidden"
          data-slot="chart-empty"
          :class="cn(hatchedAreaClassName, 'flex-col gap-md px-md py-lg text-text-secondary')"
          :style="{ ...hatchedAreaStyle, minHeight: `${plotHeight}px` }"
        >
          <p class="m-0 rounded-full bg-background-raised px-md py-xs">{{ allHidden ? labels.noSeries : labels.empty }}</p>
          <slot name="empty-action" />
        </div>
        <div
          v-else
          ref="surface"
          data-slot="chart-surface"
          :data-keyboard-focus="state.keyboard || undefined"
          role="group"
          :aria-label="label"
          :tabindex="interactive ? 0 : undefined"
          :class="surfaceClassName"
          v-on="interactive ? events : {}"
        >
          <Plot />
          <div
            v-if="interactive && displayed && info"
            :id="`${uid}tooltip`"
            ref="tooltip"
            :style="tooltipStyle"
            :role="active ? 'tooltip' : undefined"
            :aria-hidden="!active || undefined"
            data-slot="chart-tooltip"
            :data-state="active ? 'open' : 'closed'"
            :class="cn(tooltipClassName, 'data-[state=closed]:animate-exit-fade')"
            @animationend="!active && (previous = null)"
          >
            <div class="font-medium">{{ info.title }}</div>
            <dl class="mt-xs grid gap-xs">
              <div
                v-for="(entry, index) in info.values"
                :key="index"
                :data-active="activeSeriesId === entry.id || undefined"
                class="flex flex-wrap items-baseline justify-between gap-x-lg gap-y-xs data-active:font-medium"
              >
                <dt class="flex items-center gap-sm text-text-inverse">
                  <svg v-if="seriesIndex(entry.id) >= 0" aria-hidden="true" width="8" height="8"><circle cx="4" cy="4" r="4" :fill="CHART_COLORS[seriesIndex(entry.id)]" /></svg>{{ entry.label }}
                </dt>
                <dd class="font-mono tabular-nums">{{ entry.value }}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
      <div
        v-if="legendItems.length"
        data-slot="chart-legend"
        :role="['line', 'area', 'bar', 'sparkline'].includes(type) ? 'group' : 'list'"
        class="flex flex-wrap items-center gap-x-xs gap-y-md"
      >
        <template v-for="item in legendItems" :key="item.id">
          <component
            :is="['line', 'area', 'bar', 'sparkline'].includes(type) ? Button : 'span'"
            v-bind="['line', 'area', 'bar', 'sparkline'].includes(type)
              ? { variant: 'ghost', size: 'sm', 'aria-pressed': !hidden.has(item.id), onClick: () => toggle(item.id) }
              : { role: 'listitem', class: 'inline-flex items-center gap-sm pr-md text-sm text-text-secondary' }"
          >
            <svg v-if="item.glyph.kind === 'line'" data-slot="chart-legend-glyph" aria-hidden="true" width="16" height="12" viewBox="0 0 16 12" class="shrink-0">
              <line x1="1" y1="6" x2="15" y2="6" :stroke="item.glyph.color" stroke-width="2" :stroke-linecap="item.glyph.dash ? 'butt' : 'round'" :stroke-dasharray="item.glyph.dash" />
            </svg>
            <svg v-else-if="item.glyph.kind === 'swatch'" data-slot="chart-legend-glyph" aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" class="shrink-0">
              <Patterns v-if="item.glyph.patterned" :uid="item.glyph.uid" />
              <rect width="10" height="10" :style="MARK_STYLE" :fill="item.glyph.fill" />
            </svg>
            <svg v-else data-slot="chart-legend-glyph" aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" class="shrink-0">
              <rect x="1" y="1" width="12" height="12" :style="MARK_STYLE" :fill="item.glyph.fill" :stroke="item.glyph.stroke" :stroke-dasharray="item.glyph.dash" />
              <path :d="item.glyph.cue" transform="translate(2 2)" fill="none" :stroke="item.glyph.ink" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span v-if="['line', 'area', 'bar', 'sparkline'].includes(type)" :class="hidden.has(item.id) ? 'text-text-tertiary line-through' : 'text-text-secondary'">{{ item.label }}</span>
            <template v-else>{{ item.label }}</template>
          </component>
        </template>
      </div>
      <span data-slot="chart-announcement" aria-live="polite" aria-atomic="true" class="sr-only">{{ announcement }}</span>
      <Button
        v-if="tableMode === 'toggle'"
        data-slot="chart-data-toggle"
        variant="ghost"
        size="sm"
        :aria-expanded="tableVisible"
        :aria-controls="`${uid}data`"
        class="self-start"
        @click="tableOpen = !tableOpen"
      >
        {{ tableVisible ? labels.hideData : labels.viewData }}
      </Button>
      <div :id="`${uid}data`" data-slot="chart-data" :class="tableVisible ? 'min-w-0' : 'sr-only'">
        <Table>
          <TableCaption>{{ label }}</TableCaption>
          <TableHeader>
            <TableRow><TableHead v-for="(header, index) in tableData.headers" :key="index">{{ header }}</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="row in tableData.rows" :key="row.id">
              <template v-for="(cell, index) in row.cells" :key="index">
                <th v-if="index === 0" scope="row" class="px-md py-sm text-start font-medium">{{ cell }}</th>
                <TableCell v-else numeric>{{ cell }}</TableCell>
              </template>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  </figure>
</template>
