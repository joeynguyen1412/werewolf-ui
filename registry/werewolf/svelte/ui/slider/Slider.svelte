<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { sliderControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import SliderThumb from "./SliderThumb.svelte"
  import {
    rangeClassName,
    sliderClassName,
    sliderInlineClassName,
    sliderInlineFillAloneClassName,
    sliderInlineFillClassName,
    sliderInlineHeadClassName,
    sliderInlineHeadShadowClassName,
    sliderInlineInnerClassName,
    sliderInlineLabelClassName,
    sliderInlineRootClassName,
    sliderInlineValueClassName,
    sliderMarkLabelActiveClassName,
    sliderMarkLabelClassName,
    sliderRangeClassName,
    sliderReadoutClassName,
    sliderTickActiveClassName,
    sliderTickClassName,
    sliderTickRestClassName,
    sliderTrackClassName,
    stepNotches,
    type SliderProps,
  } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    onValueCommit,
    min = 0,
    max = 100,
    step,
    orientation: orientationProp = "horizontal",
    disabled = false,
    inverted = false,
    minStepsBetweenThumbs = 0,
    name,
    dir,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    thumbLabels,
    variant = "default",
    label,
    marks,
    showValue = false,
    formatValue,
    class: className,
    style,
    role,
    onpointerdown,
    ...rest
  }: SliderProps = $props()
  // The values on screen: the bound ones, or our copy of the uncontrolled ones, for the track and the tooltip.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue ?? [min])
  const values = $derived(value ?? own)

  const inline = $derived(variant === "inline")
  const orientation = $derived(inline ? "horizontal" : orientationProp)
  const resolvedStep = $derived(step ?? (variant === "steps" && max > min ? (max - min) / 4 : 1))
  const fraction = (v: number) => (max === min ? 0 : Math.min(1, Math.max(0, (v - min) / (max - min))))
  // One thumb per value, so a range is two values. Without a value, one thumb at min.
  const range = $derived(values.length > 1)
  const low = $derived(range ? fraction(Math.min(...values)) : 0)
  const high = $derived(values.length > 0 ? fraction(Math.max(...values)) : 0)
  const ticks = $derived.by(() => {
    if (inline) return []
    const notches = variant === "steps" ? stepNotches(min, max, resolvedStep) : []
    return [...new Set([...notches, ...(marks ?? []).map((mark) => mark.value)])]
  })
  const text = (current: number, index: number) => (formatValue ? formatValue(current, index) : String(current))
  const readout = $derived(values.map(text).join(", "))

  // Which way the value grows: from the start of the row in reading order, or from the bottom.
  let root = $state<HTMLSpanElement | null>(null)
  let readDir = $state<"ltr" | "rtl">("ltr")
  const readElementDir = () => {
    if (dir) return dir
    const attr = root!.parentElement?.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")
    return attr === "rtl" || attr === "ltr" ? attr : getComputedStyle(root!).direction === "rtl" ? "rtl" : "ltr"
  }
  $effect(() => {
    if (!root) return
    readDir = readElementDir()
    if (dir) return
    const observer = new MutationObserver(() => (readDir = readElementDir()))
    observer.observe(root.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
    return () => observer.disconnect()
  })
  const reversed = $derived(orientation === "vertical" ? inverted : (readDir === "rtl") !== inverted)

  function setValues(next: number[], commit: boolean) {
    const changed = next.some((v, i) => v !== values[i]) || next.length !== values.length
    if (changed) {
      own = next
      value = next
      onValueChange?.(next)
    }
    if (commit) onValueCommit?.(next)
  }
  useAgentControl(() =>
    sliderControl({
      element: () => root,
      values,
      min,
      max,
      step: resolvedStep,
      orientation,
      minStepsBetweenThumbs,
      onCommit: (next) => setValues(next, true),
    }),
  )
  function snap(raw: number) {
    const stepped = Math.round((raw - min) / resolvedStep) * resolvedStep + min
    const decimals = (String(resolvedStep).split(".")[1] ?? "").length
    return Math.min(max, Math.max(min, Number(stepped.toFixed(decimals))))
  }
  // Moves one thumb, keeps the values in order and at least minStepsBetweenThumbs steps apart, and returns the index the
  // moved value lands on.
  function update(raw: number, index: number, commit: boolean) {
    const next = [...values]
    next[index] = snap(raw)
    const sorted = [...next].sort((a, b) => a - b)
    const gap = minStepsBetweenThumbs * resolvedStep
    if (sorted.slice(1).some((v, i) => v - sorted[i] < gap)) return index
    setValues(sorted, commit)
    return sorted.indexOf(next[index])
  }

  let grabOffset = 0
  function valueAt(event: PointerEvent) {
    const rect = root!.getBoundingClientRect()
    // A slider with no size yet (hidden, or not laid out) keeps the value it has.
    if (!rect.width || !rect.height) return values[active] ?? min
    const share = orientation === "vertical"
      ? (rect.bottom - (event.clientY - grabOffset)) / rect.height
      : (event.clientX - grabOffset - rect.left) / rect.width
    const along = reversed ? 1 - share : share
    return min + Math.min(1, Math.max(0, along)) * (max - min)
  }
  const thumbs: (HTMLElement | null)[] = []
  let active = 0

  // pressing: from a press on the slider until the pointer is let go anywhere. dragging: the pointer has moved since,
  // so everything follows it with no transition.
  let pressing = $state(false)
  let dragging = $state(false)
  let before: readonly number[] | null = null
  // The thumbs find their place after the first render, so they start to glide only once it has shown.
  let ready = $state(false)
  $effect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => (ready = true))
    })
    return () => cancelAnimationFrame(frame)
  })
  const stop = () => {
    // A press that leaves the values as they were commits nothing.
    if (before && values.some((v, i) => v !== before![i])) onValueCommit?.(values)
    before = null
    grabOffset = 0
    pressing = false
    dragging = false
  }
  $effect(() => {
    if (!pressing || disabled) {
      if (disabled && pressing) stop()
      return
    }
    const move = (event: PointerEvent) => {
      dragging = true
      if (root && !disabled) active = update(valueAt(event), active, false)
    }
    document.addEventListener("pointermove", move)
    document.addEventListener("pointerup", stop)
    document.addEventListener("pointercancel", stop)
    return () => {
      document.removeEventListener("pointermove", move)
      document.removeEventListener("pointerup", stop)
      document.removeEventListener("pointercancel", stop)
    }
  })
  function press(event: PointerEvent & { currentTarget: EventTarget & HTMLSpanElement }) {
    onpointerdown?.(event)
    if (disabled || event.button !== 0) return
    before = [...values]
    pressing = true
    const hit = thumbs.indexOf(event.target as HTMLElement)
    if (hit !== -1) {
      const box = thumbs[hit]!.getBoundingClientRect()
      grabOffset = orientation === "vertical" ? event.clientY - (box.top + box.height / 2) : event.clientX - (box.left + box.width / 2)
      active = hit
    } else {
      grabOffset = 0
      const raw = valueAt(event)
      // The thumb nearest the press moves to it and takes focus.
      const distances = values.map((v) => Math.abs(v - raw))
      active = update(raw, distances.indexOf(Math.min(...distances)), false)
    }
    event.preventDefault()
    queueMicrotask(() => thumbs[active]?.focus())
  }

  const BACK = { horizontal: ["ArrowLeft", "ArrowDown"], vertical: ["ArrowDown", "ArrowLeft"] }
  function key(index: number, event: KeyboardEvent) {
    if (disabled) return
    if (event.key === "Home") active = update(min, 0, true)
    else if (event.key === "End") active = update(max, values.length - 1, true)
    else {
      const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"]
      if (!arrows.includes(event.key)) return
      const big = event.shiftKey || event.key.startsWith("Page")
      // Left goes back on a row read left to right; up goes forward on either axis.
      let back = event.key === "PageDown" || BACK[orientation].includes(event.key)
      if (orientation === "horizontal" && event.key.startsWith("Arrow") && !["ArrowUp", "ArrowDown"].includes(event.key) && reversed) back = !back
      if (orientation === "vertical" && inverted && event.key.startsWith("Arrow")) back = !back
      active = update(values[index] + (back ? -1 : 1) * resolvedStep * (big ? 10 : 1), index, true)
    }
    event.preventDefault()
    thumbs[active]?.focus()
  }

  // Each thumb's size keeps it inside the track at either end, as React's primitive does.
  let sizes = $state<number[]>([])
  const measureAt = (index: number) => (element: HTMLElement) => {
    thumbs[index] = element
    const read = () => (sizes[index] = orientation === "vertical" ? element.offsetHeight : element.offsetWidth)
    read()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read)
    observer?.observe(element)
    return () => {
      observer?.disconnect()
      if (thumbs[index] === element) thumbs[index] = null
    }
  }
  const percent = (v: number) => fraction(v) * 100
  const inBounds = (index: number, at: number) => ((sizes[index] ?? 0) / 2) * (1 - at / 50)
</script>

{#snippet control()}
  <span
    {...rest}
    bind:this={root}
    data-slot="slider"
    data-pressing={pressing ? "" : undefined}
    data-dragging={dragging ? "" : undefined}
    data-ready={ready ? "" : undefined}
    {...dir ? { dir } : {}}
    aria-disabled={disabled || undefined}
    data-disabled={disabled ? "" : undefined}
    data-orientation={orientation}
    role={range ? "group" : role}
    aria-label={range ? ariaLabel : undefined}
    aria-labelledby={range ? ariaLabelledby : undefined}
    class={inline
      ? sliderInlineRootClassName
      : cn(sliderClassName, marks?.length && "data-[orientation=horizontal]:mb-2xl data-[orientation=vertical]:me-3xl", showValue ? "min-w-0 flex-1" : className)}
    style={inline ? undefined : style}
    style:--slider-low={low}
    style:--slider-high={high}
    onpointerdown={press}
  >
    {#if inline}
      <span data-slot="slider-range" aria-hidden="true" class={cn(sliderInlineFillClassName, !label && sliderInlineFillAloneClassName)}></span>
    {:else}
      <span data-slot="slider-track" aria-hidden="true" class={sliderTrackClassName}></span>
      <span data-slot="slider-range" aria-hidden="true" class={cn(sliderRangeClassName, range ? rangeClassName[orientation].range : rangeClassName[orientation].single)}></span>
    {/if}
    {#each ticks as tick (tick)}
      <span
        data-slot="slider-step"
        aria-hidden="true"
        class={cn(sliderTickClassName, values.includes(tick) ? sliderTickActiveClassName : sliderTickRestClassName)}
        style:--slider-at={fraction(tick)}
      ></span>
    {/each}
    {#if !inline}
      {#each marks ?? [] as mark (mark.value)}
        <span
          data-slot="slider-mark"
          aria-hidden="true"
          class={cn(sliderMarkLabelClassName, values.includes(mark.value) && sliderMarkLabelActiveClassName)}
          style:--slider-at={fraction(mark.value)}>{mark.label}</span
        >
      {/each}
    {/if}
    {#each values as current, index (index)}
      <SliderThumb
        value={current}
        {min}
        {max}
        {disabled}
        {orientation}
        position={reversed ? 100 - percent(current) : percent(current)}
        offset={inBounds(index, reversed ? 100 - percent(current) : percent(current))}
        label={thumbLabels?.[index] ?? ariaLabel ?? (ariaLabelledby ? undefined : label)}
        labelledby={thumbLabels?.[index] ? undefined : ariaLabelledby}
        valueText={text(current, index)}
        announceValueText={formatValue !== undefined}
        {pressing}
        pressed={() => before !== null}
        {inline}
        onkeydown={(event) => key(index, event)}
        onfocusthumb={() => (active = index)}
        measure={measureAt(index)}
      />
      {#if name}<input type="hidden" name={values.length > 1 ? `${name}[]` : name} value={current} />{/if}
    {/each}
  </span>
{/snippet}

{#if inline}
  <div data-slot="slider-inline" data-disabled={disabled ? "" : undefined} data-pressing={pressing ? "" : undefined} class={cn(sliderInlineClassName, className)} {style}>
    <div class={sliderInlineInnerClassName}>
      <span aria-hidden="true" class={sliderInlineHeadShadowClassName}></span>
      <span data-slot="slider-seat" aria-hidden="true" class={sliderInlineHeadClassName}></span>
      {@render control()}
      {#if label}<span data-slot="slider-label" aria-hidden="true" class={sliderInlineLabelClassName}>{label}</span>{/if}
      <span data-slot="slider-readout" aria-hidden="true" class={sliderInlineValueClassName}>
        <span class="invisible col-start-1 row-start-1">{text(min, 0)}</span>
        <span class="invisible col-start-1 row-start-1">{text(max, 0)}</span>
        <span class="col-start-1 row-start-1">{values[0] === undefined ? "" : text(values[0], 0)}</span>
      </span>
    </div>
  </div>
{:else if showValue}
  <div data-slot="slider-field" class={cn("flex w-full gap-sm", orientation === "vertical" ? "h-full min-h-0 flex-col items-center" : "items-center", className)}>
    {@render control()}
    <span data-slot="slider-readout" aria-hidden="true" class={sliderReadoutClassName}>{readout}</span>
  </div>
{:else}
  {@render control()}
{/if}
