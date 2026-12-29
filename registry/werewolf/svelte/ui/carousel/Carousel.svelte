<script lang="ts" generics="T">
  import IconChevronLeft from "@tabler/icons-svelte-runes/icons/chevron-left"
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"

  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    CAROUSEL_DRAG_SLOP,
    CAROUSEL_EDGE_RESISTANCE,
    CAROUSEL_SWIPE_DISTANCE,
    CAROUSEL_SWIPE_FLICK_DISTANCE,
    CAROUSEL_SWIPE_FLICK_SPEED,
    carouselDotClassName,
    carouselItemClassName,
    carouselKeyTarget,
    carouselPillClassName,
    carouselRootClassName,
    carouselStepClassName,
    carouselTrackClassName,
    carouselViewportClassName,
    clampCarouselIndex,
    type CarouselProps,
  } from "."

  let {
    label,
    index = $bindable(),
    defaultIndex = 0,
    onIndexChange,
    loop = true,
    showStepButtons = true,
    labels,
    items,
    children,
    slides,
    class: className,
    onkeydown,
    ...rest
  }: CarouselProps<T> = $props()

  const EDITABLE = "input, textarea, select, [contenteditable='true'], [contenteditable='']"
  const isEditable = (target: EventTarget | null) =>
    target instanceof Element && (Boolean(target.closest(EDITABLE)) || (target as HTMLElement).isContentEditable)
  const isRtl = (el: Element) => {
    const attr = el.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")
    return attr ? attr === "rtl" : getComputedStyle(el).direction === "rtl"
  }

  // svelte-ignore state_referenced_locally
  let own = $state(defaultIndex)
  const count = $derived(slides?.length ?? items?.length ?? 0)
  const shown = $derived(clampCarouselIndex(index ?? own, count, loop))
  const words = $derived({
    previous: labels?.previous ?? "Previous slide",
    next: labels?.next ?? "Next slide",
    indicators: labels?.indicators ?? "Slides",
    slide: labels?.slide ?? ((current: number, total: number) => `${current} of ${total}`),
    indicator: labels?.indicator ?? ((current: number) => `Show slide ${current}`),
  })
  const atStart = $derived(!loop && shown <= 0)
  const atEnd = $derived(!loop && shown >= count - 1)

  let root = $state<HTMLElement | null>(null)
  let viewport = $state<HTMLDivElement | null>(null)
  let track = $state<HTMLDivElement | null>(null)
  let direction = $state(1)
  let focusDot = -1
  $effect(() => {
    if (!root) return
    const sync = () => {
      direction = isRtl(root!) ? -1 : 1
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(root.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
    return () => observer.disconnect()
  })
  $effect(() => {
    const value = shown
    if (focusDot !== value) return
    focusDot = -1
    root?.querySelectorAll<HTMLElement>('[data-slot="carousel-indicator"]')[value]?.focus()
  })

  function commit(next: number) {
    focusDot = -1
    const value = clampCarouselIndex(next, count, loop)
    if (value === shown) return
    own = value
    index = value
    onIndexChange?.(value)
    return value
  }

  const baseTransform = $derived(`translate3d(${shown * direction * -100}%, 0, 0)`)

  // The track follows the finger by writing its transform straight to the element, so a drag never re-renders.
  function placeTrack(dx: number) {
    if (!track) return
    track.style.transform = dx === 0 ? baseTransform : `translate3d(calc(${shown * direction * -100}% + ${dx}px), 0, 0)`
  }

  let drag: { pointerId: number; x: number; y: number; time: number; locked: boolean } | null = null
  // The browser still fires a click where a drag ends, and a link or button in the slide must not act on it.
  let suppressClick = false

  function endDrag(pointerId: number) {
    if (viewport?.hasPointerCapture?.(pointerId)) viewport.releasePointerCapture(pointerId)
    if (viewport) delete viewport.dataset.dragging
    drag = null
  }

  function onPointerdown(event: PointerEvent) {
    suppressClick = false
    if (drag || event.isPrimary === false || event.button !== 0 || count < 2) return
    if (isEditable(event.target)) return
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, locked: false }
  }

  function onPointermove(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    const current = drag
    if (!current || current.pointerId !== event.pointerId) return
    const dx = event.clientX - current.x
    if (!current.locked) {
      const dy = event.clientY - current.y
      if (Math.abs(dx) < CAROUSEL_DRAG_SLOP && Math.abs(dy) < CAROUSEL_DRAG_SLOP) return
      // A mostly vertical move belongs to the page.
      if (Math.abs(dy) > Math.abs(dx)) {
        drag = null
        return
      }
      current.locked = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
      event.currentTarget.dataset.dragging = ""
    }
    const forward = direction === -1 ? dx > 0 : dx < 0
    // Past the first or the last slide there is nothing to show, so the track gives way slowly.
    const pastEdge = forward ? shown >= count - 1 : shown <= 0
    placeTrack(pastEdge ? dx * CAROUSEL_EDGE_RESISTANCE : dx)
  }

  function onPointerup(event: PointerEvent) {
    const current = drag
    if (!current || current.pointerId !== event.pointerId) return
    endDrag(event.pointerId)
    if (!current.locked) return
    suppressClick = true
    const dx = event.clientX - current.x
    const elapsed = Math.max(event.timeStamp - current.time, 1)
    const flick = Math.abs(dx) >= CAROUSEL_SWIPE_FLICK_DISTANCE && Math.abs(dx) / elapsed >= CAROUSEL_SWIPE_FLICK_SPEED
    placeTrack(0)
    if (Math.abs(dx) < CAROUSEL_SWIPE_DISTANCE && !flick) return
    const forward = direction === -1 ? dx > 0 : dx < 0
    commit(shown + (forward ? 1 : -1))
  }

  function onPointercancel(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return
    endDrag(event.pointerId)
    placeTrack(0)
  }

  function onClickCapture(event: MouseEvent) {
    if (!suppressClick) return
    suppressClick = false
    event.preventDefault()
    event.stopPropagation()
  }

  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) {
    onkeydown?.(event)
    if (event.defaultPrevented) return
    const target = event.target
    if (isEditable(target)) return
    const next = carouselKeyTarget(shown, count, event.key, loop, isRtl(event.currentTarget))
    if (next === null) return
    event.preventDefault()
    const committed = commit(next)
    if (committed !== undefined && target instanceof Element && target.closest('[data-slot="carousel-indicator"]')) {
      focusDot = committed
    }
  }
</script>

<!-- React names the region with role too, so the markup matches. -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<section
  bind:this={root}
  data-slot="carousel"
  {...rest}
  role="region"
  aria-roledescription="carousel"
  aria-label={label}
  class={cn(carouselRootClassName, className)}
  onkeydown={keydown}
>
  {#if count > 0}<p class="sr-only" aria-live="polite" aria-atomic="true">{words.slide(shown + 1, count)}</p>{/if}
  <!-- A mouse drag on a photo would start the browser's own image drag instead of moving the slides. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={viewport}
    data-slot="carousel-viewport"
    class={carouselViewportClassName}
    onpointerdown={onPointerdown}
    onpointermove={onPointermove}
    onpointerup={onPointerup}
    onpointercancel={onPointercancel}
    onclickcapture={onClickCapture}
    ondragstart={(event) => event.preventDefault()}
  >
    <div bind:this={track} data-slot="carousel-track" class={carouselTrackClassName} style:transform={baseTransform}>
      {#each Array.from({ length: count }, (_, i) => i) as i (i)}
        <div
          data-slot="carousel-item"
          role="group"
          aria-roledescription="slide"
          aria-label={words.slide(i + 1, count)}
          aria-hidden={i === shown ? undefined : true}
          inert={i === shown ? undefined : true}
          class={carouselItemClassName}
        >
          {#if slides}{@render slides[i]()}{:else if items}{@render children?.(items[i], i)}{/if}
        </div>
      {/each}
    </div>
  </div>
  {#if count > 1}
    {#if showStepButtons}
      <button type="button" data-slot="carousel-previous" class={cn(carouselStepClassName, "start-sm")} aria-label={words.previous} disabled={atStart} onclick={() => commit(shown - 1)}>
        <IconChevronLeft size={16} class="rtl:rotate-180" />
      </button>
      <button type="button" data-slot="carousel-next" class={cn(carouselStepClassName, "end-sm")} aria-label={words.next} disabled={atEnd} onclick={() => commit(shown + 1)}>
        <IconChevronRight size={16} class="rtl:rotate-180" />
      </button>
    {/if}
    <div class="pointer-events-none absolute inset-x-0 bottom-sm flex justify-center">
      <div data-slot="carousel-indicators" class={carouselPillClassName} role="group" aria-label={words.indicators}>
        {#each Array.from({ length: count }, (_, i) => i) as i (i)}
          <button
            type="button"
            data-slot="carousel-indicator"
            data-current={i === shown ? "" : undefined}
            class={carouselDotClassName}
            aria-label={words.indicator(i + 1)}
            aria-current={i === shown ? "true" : undefined}
            tabindex={i === shown ? 0 : -1}
            onclick={() => commit(i)}
          >
            <svg viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="currentColor" /></svg>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</section>
