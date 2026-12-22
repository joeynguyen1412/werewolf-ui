<script lang="ts">
  import { onMount, tick, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import ChartNodes from "@/registry/werewolf/svelte/lib/chart/ChartNodes.svelte"
  import ChartSvgNodes from "@/registry/werewolf/svelte/lib/chart/ChartSvgNodes.svelte"
  import { styleText } from "@/registry/werewolf/svelte/lib/chart/h"
  import { activityHeading, chartFormatter, chartGrid, chartInspection, chartLabels, chartLegend, chartTable, isCartesian, validateChart } from "@/registry/werewolf/svelte/lib/chart/model"
  import {
    chartContext,
    chartDescriptionIds,
    chartTooltipPosition,
    isChartInspectionTarget,
    isChartNavigationKey,
    moveChartInspection,
    revealChartInspection,
  } from "@/registry/werewolf/svelte/lib/chart/interaction"
  import { BOUNDARY, CHART_COLORS, MARK_STYLE, OTHER_FILL, PatternDefs, UPTIME_FILLS, UPTIME_INK, seriesDash, seriesFill } from "@/registry/werewolf/svelte/lib/chart/plot-shared"
  import { ChartPlot } from "@/registry/werewolf/svelte/lib/chart/plot"
  import type { ChartActive, ChartProps as ChartConfig } from "@/registry/werewolf/svelte/lib/chart/types"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/svelte/ui/table"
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

  let {
    type,
    label,
    data,
    series,
    description,
    height,
    legend,
    interactive: interactiveProp,
    pending,
    table,
    emptyAction,
    locale,
    labels: labelsProp,
    formatValue,
    xScale,
    formatX,
    domain,
    axes,
    grid,
    benchmark,
    hiddenSeries = $bindable(),
    defaultHiddenSeries,
    onHiddenSeriesChange,
    stack,
    orientation,
    layout,
    compact,
    markers,
    range,
    marker,
    columns,
    thresholds,
    weekStartsOn,
    "aria-describedby": ariaDescribedBy,
    class: className,
    ...figureAttrs
  }: ChartProps = $props()

  const id = $props.id()
  const uid = `chart${id.replace(/[^a-zA-Z0-9_-]/g, "")}`

  // The chart as the shared drawing code reads it: only the props that were set.
  const chart = $derived.by(() => {
    const own: Record<string, unknown> = {
      type,
      label,
      data,
      series,
      description,
      height,
      legend,
      interactive: interactiveProp,
      pending,
      table,
      locale,
      labels: labelsProp,
      formatValue,
      xScale,
      formatX,
      domain,
      axes,
      grid,
      benchmark,
      hiddenSeries,
      defaultHiddenSeries,
      stack,
      orientation,
      layout,
      compact,
      markers,
      range,
      marker,
      columns,
      thresholds,
      weekStartsOn,
      "aria-describedby": ariaDescribedBy,
    }
    return Object.fromEntries(Object.entries(own).filter(([, value]) => value !== undefined)) as ChartConfig
  })

  const labels = $derived(chartLabels(chart.labels))
  const error = $derived(validateChart(chart))
  const context = $derived(error ? undefined : chartContext(chart))
  const describedBy = $derived(chartDescriptionIds(chart, uid, context))
  const compactBar = $derived(type === "bar" && compact === true)
  const captionClass = $derived(type === "sparkline" || compactBar ? "sr-only" : type === "activity" ? "text-heading-3 tabular-nums" : "font-medium")
  const caption = $derived(!error && chart.type === "activity" ? activityHeading(chart) : label)

  // Width: measured once the chart is on the page, the default on the server.
  let figure: HTMLDivElement | null = $state(null)
  let surface: HTMLDivElement | null = $state(null)
  let tooltip: HTMLDivElement | null = $state(null)
  let width = $state(DEFAULT_WIDTH)
  const measure = (value: number) => {
    if (Number.isFinite(value) && value > 0) width = Math.floor(value)
  }
  $effect(() => {
    const element = figure
    if (!element) return
    measure(element.getBoundingClientRect().width)
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) measure(entry.contentRect.width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  })

  // Series visibility: bind:hiddenSeries when bound, otherwise the chart keeps it, starting from defaultHiddenSeries.
  // svelte-ignore state_referenced_locally
  let ownHidden = $state<string[]>(defaultHiddenSeries ?? [])
  const hidden = $derived(new Set(isCartesian(chart) ? (hiddenSeries ?? ownHidden) : []))
  function toggle(id: string) {
    const next = new Set(hidden)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    ownHidden = [...next]
    hiddenSeries = [...next]
    onHiddenSeriesChange?.([...next])
  }

  const empty = $derived.by(() => {
    const value = chart
    if (value.data.length === 0) return true
    if (!isCartesian(value)) return false
    return value.data.every((row) => value.series.every((entry) => row.values[entry.id] == null))
  })
  const allHidden = $derived(isCartesian(chart) && chart.series.every((entry) => hidden.has(entry.id)))
  const interactive = $derived(interactiveProp ?? type !== "sparkline")
  const plotHeight = $derived(chartHeight(chart))
  const effective = $derived(isCartesian(chart) ? { ...chart, hiddenSeries: [...hidden] } : chart)

  // Inspection: the mark under the pointer or reached with the arrow keys, pinned by a tap on touch screens.
  type InspectionState = { active: ChartActive | null; keyboard: boolean; pointer: { x: number; y: number } | null }
  let inspection = $state.raw<InspectionState>({ active: null, keyboard: false, pointer: null })
  let pinned = false
  let dismissed = false
  let lastPointer: { x: number; y: number } | null = null
  let pointerMode = "mouse"
  let anchor: { x: number; y: number } | null = null
  let pressed: ChartActive | null = null
  const counts = $derived(chartGrid(chart))
  const visible = $derived(isCartesian(chart) ? chart.series.flatMap((entry, index) => (hidden.has(entry.id) ? [] : [index])) : [])
  function close(keyboard = false) {
    pinned = false
    inspection = { active: null, keyboard, pointer: null }
  }
  function inspect(active: ChartActive | null) {
    if (pointerMode === "down") pressed = active
    if (dismissed || pointerMode === "touchmove") return
    if (!pinned) inspection = { active, keyboard: false, pointer: anchor }
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault()
      dismissed = true
      close(true)
      surface?.focus()
      return
    }
    if (!isChartNavigationKey(event.key)) return
    event.preventDefault()
    dismissed = false
    pinned = false
    const selected = inspection.active
    const current = selected && (!isCartesian(chart) || visible.includes(selected.series)) ? selected : { row: selected?.row ?? 0, series: visible[0] ?? 0 }
    const active = moveChartInspection({ chart, current, key: event.key, ...counts, visible })
    inspection = { active, keyboard: true, pointer: null }
  }
  function onFocus() {
    if (pointerMode === "down") return
    dismissed = false
    if (counts.rows > 0) inspection = { active: { row: 0, series: visible[0] ?? 0 }, keyboard: true, pointer: null }
  }
  function onBlur() {
    pointerMode = "mouse"
    if (!pinned) close()
  }
  function onPointermoveCapture(event: PointerEvent & { currentTarget: HTMLElement }) {
    pointerMode = event.pointerType === "touch" ? "touchmove" : "mouse"
    const position = { x: event.clientX, y: event.clientY }
    const bounds = event.currentTarget.getBoundingClientRect()
    anchor = { x: position.x - bounds.left, y: position.y - bounds.top }
    if (lastPointer?.x !== position.x || lastPointer.y !== position.y) {
      dismissed = false
      if (event.pointerType !== "touch") {
        const hit = isChartInspectionTarget(event.target)
        const current = inspection
        if (current.keyboard || (!hit && current.active)) inspection = { ...current, keyboard: false, active: hit ? current.active : null }
      }
    }
    lastPointer = position
  }
  function onPointerdownCapture(event: PointerEvent & { currentTarget: HTMLElement }) {
    pointerMode = "down"
    dismissed = false
    pressed = null
    const bounds = event.currentTarget.getBoundingClientRect()
    anchor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    const hit = isChartInspectionTarget(event.target)
    inspection = { ...inspection, keyboard: false, active: hit ? inspection.active : null }
  }
  function onPointerdown(event: PointerEvent) {
    if (event.pointerType !== "touch") return
    if (pinned || !pressed) close()
    else pinned = true
  }
  function onPointerleave() {
    if (!pinned && !inspection.keyboard) close()
  }
  const surfaceEvents = $derived(
    interactive
      ? {
          onkeydown: onKeydown,
          onfocus: onFocus,
          onblur: onBlur,
          onpointermovecapture: onPointermoveCapture,
          onpointerdowncapture: onPointerdownCapture,
          onpointerdown: onPointerdown,
          onpointerleave: onPointerleave,
        }
      : {},
  )

  // A press outside the chart closes the inspection.
  onMount(() => {
    const outside = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node) || figure?.contains(target)) return
      pinned = false
      inspection = { active: null, keyboard: false, pointer: null }
    }
    document.addEventListener("pointerdown", outside)
    return () => {
      document.removeEventListener("pointerdown", outside)
      clearTimeout(exitTimer)
    }
  })

  const active = $derived.by(() => {
    const current = inspection.active
    const { rows, columns: count } = counts
    return current && current.row < rows && current.series < count && (!isCartesian(chart) || !hidden.has(chart.series[current.series]?.id)) ? current : null
  })

  // The tooltip stays on screen through its exit animation, showing the mark it last showed.
  // svelte-ignore state_referenced_locally
  let previous = $state.raw<ChartActive | null>(active)
  let exitTimer: ReturnType<typeof setTimeout> | undefined
  $effect(() => {
    const value = active
    clearTimeout(exitTimer)
    // Removal fallback only: the visible duration comes from the exit animation token.
    if (value) previous = value
    else exitTimer = setTimeout(() => (previous = null), 1000)
  })
  const displayed = $derived(active ?? previous)
  const info = $derived(displayed ? chartInspection(effective, displayed, chartFormatter(effective), chartLabels(effective.labels)) : null)
  let tooltipPosition = $state({ left: 12, top: 12 })
  $effect(() => {
    const value = active
    void width
    void chart
    const pointer = inspection.pointer
    if (!value) return
    void tick().then(() => {
      untrack(() => {
        if (!pointer) revealChartInspection(surface, value)
        tooltipPosition = chartTooltipPosition(surface, tooltip, value, pointer)
      })
    })
  })
  const seriesIndex = (id: string) => (isCartesian(effective) ? effective.series.findIndex((entry) => entry.id === id) : -1)
  const activeSeriesId = $derived(isCartesian(effective) ? effective.series[active?.series ?? -1]?.id : undefined)

  const announcement = $derived.by(() => {
    const value = active
    if (!value || !inspection.keyboard) return ""
    const shown = effective
    const result = chartInspection(shown, value, chartFormatter(shown), chartLabels(shown.labels))
    const selectedId = isCartesian(shown) ? shown.series[value.series]?.id : undefined
    const entries = selectedId ? result.values.filter((entry) => entry.id === selectedId) : result.values
    return `${result.title}. ${entries.map((entry) => `${entry.label}: ${entry.value}`).join(". ")}`
  })

  const plot = $derived(
    ChartPlot({
      chart,
      width,
      height: plotHeight,
      uid,
      hidden,
      active: interactive ? active : null,
      keyboard: inspection.keyboard,
      onInspect: interactive ? inspect : () => {},
      format: chartFormatter(chart),
      labels,
    }),
  )

  // Legend: a toggle per series for line, area and bar, a list of keys for timeline, uptime and activity.
  const toggles = $derived(["line", "area", "bar", "sparkline"].includes(type))
  const legendItems = $derived.by(() => {
    const value = chart
    const items = chartLegend(value)
    const enabled = value.legend ?? (value.type !== "sparkline" && !compactBar && !(value.type === "bar" && value.series.length === 1))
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
  const markStyle = styleText(MARK_STYLE)
  const areaStyle = $derived([hatchedAreaStyle, `min-height:${plotHeight}px`].filter(Boolean).join(";"))

  // Data table: hidden by default, since a table opening in place pushes everything under the chart down.
  const tableMode = $derived(table ?? "hidden")
  let tableOpen = $state(false)
  const tableVisible = $derived(tableMode === "visible" || (tableMode === "toggle" && tableOpen))
  const tableData = $derived(chartTable(chart, chartFormatter(chart), labels))
</script>

{#snippet glyph(item: (typeof legendItems)[number])}
  {#if item.glyph.kind === "line"}
    <svg data-slot="chart-legend-glyph" aria-hidden="true" width="16" height="12" viewBox="0 0 16 12" class="shrink-0">
      <line x1="1" y1="6" x2="15" y2="6" stroke={item.glyph.color} stroke-width="2" stroke-linecap={item.glyph.dash ? "butt" : "round"} stroke-dasharray={item.glyph.dash} />
    </svg>
  {:else if item.glyph.kind === "swatch"}
    <svg data-slot="chart-legend-glyph" aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" class="shrink-0">
      {#if item.glyph.patterned}<ChartSvgNodes nodes={PatternDefs({ uid: item.glyph.uid })} />{/if}
      <rect width="10" height="10" style={markStyle} fill={item.glyph.fill} />
    </svg>
  {:else}
    <svg data-slot="chart-legend-glyph" aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" class="shrink-0">
      <rect x="1" y="1" width="12" height="12" style={markStyle} fill={item.glyph.fill} stroke={item.glyph.stroke} stroke-dasharray={item.glyph.dash} />
      <path d={item.glyph.cue} transform="translate(2 2)" fill="none" stroke={item.glyph.ink} stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  {/if}
{/snippet}

<figure
  {...figureAttrs}
  data-slot="chart"
  data-type={type}
  aria-labelledby={`${uid}title`}
  aria-describedby={describedBy}
  aria-busy={pending || undefined}
  class={cn(rootClassName, className)}
>
  <figcaption id={`${uid}title`} class={captionClass}>{caption}</figcaption>
  {#if description}<p id={`${uid}description`} class="text-sm text-text-secondary">{description}</p>{/if}
  {#if context}<p id={`${uid}context`} class="sr-only">{context}</p>{/if}
  <span role="status" class="sr-only">{pending ? labels.loading : ""}</span>
  {#if error}
    <p data-slot="chart-invalid" class="text-sm text-text-danger">{labels.invalid}: {error}</p>
  {:else}
    <div bind:this={figure} class="flex min-w-0 flex-col gap-md">
      <div data-slot="chart-plot" data-pending={pending || undefined} class={plotClassName}>
        {#if empty && pending}
          <div data-slot="chart-skeleton" aria-hidden="true" class={cn(hatchedAreaClassName, "motion-safe:animate-pulse")} style={areaStyle}></div>
        {:else if empty || allHidden}
          <div data-slot="chart-empty" class={cn(hatchedAreaClassName, "flex-col gap-md px-md py-lg text-text-secondary")} style={areaStyle}>
            <p class="m-0 rounded-full bg-background-raised px-md py-xs">{allHidden ? labels.noSeries : labels.empty}</p>
            {@render emptyAction?.()}
          </div>
        {:else}
          <!-- A group of marks that the arrow keys walk through, with a tooltip for the one in focus. -->
          <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
          <div
            bind:this={surface}
            data-slot="chart-surface"
            data-keyboard-focus={inspection.keyboard || undefined}
            role="group"
            aria-label={label}
            tabindex={interactive ? 0 : undefined}
            class={surfaceClassName}
            {...surfaceEvents}
          >
            <ChartNodes nodes={plot} />
            {#if interactive && displayed && info}
              <div
                bind:this={tooltip}
                id={`${uid}tooltip`}
                style={`left:${tooltipPosition.left}px;top:${tooltipPosition.top}px`}
                role={active ? "tooltip" : undefined}
                aria-hidden={!active || undefined}
                data-slot="chart-tooltip"
                data-state={active ? "open" : "closed"}
                class={cn(tooltipClassName, "data-[state=closed]:animate-exit-fade")}
                onanimationend={() => {
                  if (!active) previous = null
                }}
              >
                <div class="font-medium">{info.title}</div>
                <dl class="mt-xs grid gap-xs">
                  {#each info.values as entry, index (index)}
                    <div data-active={activeSeriesId === entry.id || undefined} class="flex flex-wrap items-baseline justify-between gap-x-lg gap-y-xs data-active:font-medium">
                      <dt class="flex items-center gap-sm text-text-inverse">
                        {#if seriesIndex(entry.id) >= 0}<svg aria-hidden="true" width="8" height="8"><circle cx="4" cy="4" r="4" fill={CHART_COLORS[seriesIndex(entry.id)]} /></svg>{/if}{entry.label}
                      </dt>
                      <dd class="font-mono tabular-nums">{entry.value}</dd>
                    </div>
                  {/each}
                </dl>
              </div>
            {/if}
          </div>
        {/if}
      </div>
      {#if legendItems.length}
        <div data-slot="chart-legend" role={toggles ? "group" : "list"} class="flex flex-wrap items-center gap-x-xs gap-y-md">
          {#each legendItems as item (item.id)}
            {#if toggles}
              <Button variant="ghost" size="sm" aria-pressed={!hidden.has(item.id)} onclick={() => toggle(item.id)}>
                {@render glyph(item)}
                <span class={hidden.has(item.id) ? "text-text-tertiary line-through" : "text-text-secondary"}>{item.label}</span>
              </Button>
            {:else}
              <span role="listitem" class="inline-flex items-center gap-sm pr-md text-sm text-text-secondary">{@render glyph(item)}{item.label}</span>
            {/if}
          {/each}
        </div>
      {/if}
      <span data-slot="chart-announcement" aria-live="polite" aria-atomic="true" class="sr-only">{announcement}</span>
      {#if tableMode === "toggle"}
        <Button data-slot="chart-data-toggle" variant="ghost" size="sm" aria-expanded={tableVisible} aria-controls={`${uid}data`} class="self-start" onclick={() => (tableOpen = !tableOpen)}>
          {tableVisible ? labels.hideData : labels.viewData}
        </Button>
      {/if}
      <div id={`${uid}data`} data-slot="chart-data" class={tableVisible ? "min-w-0" : "sr-only"}>
        <Table>
          <TableCaption>{label}</TableCaption>
          <TableHeader>
            <TableRow>
              {#each tableData.headers as header, index (index)}<TableHead>{header}</TableHead>{/each}
            </TableRow>
          </TableHeader>
          <TableBody>
            {#each tableData.rows as row (row.id)}
              <TableRow>
                {#each row.cells as cell, index (index)}
                  {#if index === 0}<th scope="row" class="px-md py-sm text-start font-medium">{cell}</th>{:else}<TableCell numeric>{cell}</TableCell>{/if}
                {/each}
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      </div>
    </div>
  {/if}
</figure>
