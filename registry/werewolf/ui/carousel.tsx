"use client"

import * as React from "react"
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { moveIndex } from "@/registry/werewolf/lib/behaviors"

const carouselRootClassName = "relative isolate w-full min-w-0 max-w-full"

// touch-pan-y: the page still scrolls up and down over the slides, and a sideways drag comes to the carousel.
const carouselViewportClassName = "w-full overflow-hidden rounded-container touch-pan-y data-dragging:select-none"

// While a finger or the mouse drags, the track follows it with no transition; on release it eases to the slide.
const carouselTrackClassName =
  "flex w-full transition-transform duration-medium ease-enter motion-reduce:transition-none in-data-dragging:transition-none"

const carouselItemClassName = "w-full min-w-0 shrink-0 overflow-hidden"

// material-even-edge: on a circle the glass's lighter top border reads as a crescent with hard ends, so a round
// control keeps one edge color all the way around.
const carouselStepClassName = [
  "absolute top-1/2 z-sticky inline-flex h-element-md w-element-md -translate-y-1/2 items-center justify-center rounded-full material-thin material-even-edge text-icon-primary shadow-med",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "disabled:pointer-events-none disabled:bg-background-disabled disabled:text-icon-disabled disabled:shadow-none",
].join(" ")

const carouselPillClassName =
  "pointer-events-auto flex items-center gap-0 rounded-full material-thin material-even-edge px-sm py-xs shadow-med"

const carouselDotClassName = [
  "relative inline-flex size-4 items-center justify-center rounded-full",
  "outline-hidden focus-visible:focus-ring",
  "[&_svg]:size-2 [&_svg]:text-text-tertiary",
  "hover:[&_svg]:text-icon-primary data-current:[&_svg]:text-icon-primary",
].join(" ")

type CarouselLabels = {
  previous?: string
  next?: string
  indicators?: string
  slide?: (current: number, total: number) => string
  indicator?: (current: number) => string
}

type CarouselProps = Omit<React.ComponentProps<"section">, "children"> & {
  label: string
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  loop?: boolean
  showStepButtons?: boolean
  labels?: CarouselLabels
  children?: React.ReactNode
}

// A sideways drag this far, or a flick this fast, moves to the next slide. Below it the slide springs back.
const SWIPE_DISTANCE = 48
const SWIPE_FLICK_DISTANCE = 16
const SWIPE_FLICK_SPEED = 0.4 // px per ms
// Movement before the carousel decides whether a touch is a sideways drag or a page scroll.
const DRAG_SLOP = 8
// Past the first or the last slide, the track moves this share of the finger's distance.
const EDGE_RESISTANCE = 0.35

const EDITABLE = "input, textarea, select, [contenteditable='true'], [contenteditable='']"

const isEditable = (target: EventTarget | null) =>
  target instanceof Element && (Boolean(target.closest(EDITABLE)) || (target as HTMLElement).isContentEditable)

type Drag = { pointerId: number; x: number; y: number; time: number; locked: boolean }

function isRtl(element: Element) {
  const attr = element.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")
  return attr ? attr === "rtl" : getComputedStyle(element).direction === "rtl"
}

function clampIndex(index: number, count: number, loop: boolean) {
  if (count <= 0) return 0
  if (loop) return ((index % count) + count) % count
  return Math.min(Math.max(index, 0), count - 1)
}

function Carousel({
  label,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  loop = true,
  showStepButtons = true,
  labels,
  className,
  children,
  onKeyDown,
  ...props
}: CarouselProps) {
  const slides = React.Children.toArray(children)
  const count = slides.length
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex)
  const [direction, setDirection] = React.useState(1)
  const rootRef = React.useRef<HTMLElement>(null)
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<Drag | null>(null)
  // The browser still fires a click where a drag ends, and a link or button in the slide must not act on it.
  const suppressClick = React.useRef(false)
  const focusDot = React.useRef(-1)
  const raw = indexProp ?? uncontrolled
  const shown = clampIndex(raw, count, loop)
  const words = {
    previous: labels?.previous ?? "Previous slide",
    next: labels?.next ?? "Next slide",
    indicators: labels?.indicators ?? "Slides",
    slide: labels?.slide ?? ((current: number, total: number) => `${current} of ${total}`),
    indicator: labels?.indicator ?? ((current: number) => `Show slide ${current}`),
  }
  const atStart = !loop && shown <= 0
  const atEnd = !loop && shown >= count - 1

  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const sync = () => setDirection(isRtl(root) ? -1 : 1)
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(root.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    if (focusDot.current !== shown) return
    focusDot.current = -1
    rootRef.current?.querySelectorAll<HTMLElement>('[data-slot="carousel-indicator"]')[shown]?.focus()
  }, [shown])

  function commit(next: number) {
    focusDot.current = -1
    const value = clampIndex(next, count, loop)
    if (value === shown) return
    onIndexChange?.(value)
    if (indexProp === undefined) setUncontrolled(value)
    return value
  }

  const baseTransform = `translate3d(${shown * direction * -100}%, 0, 0)`

  // The track follows the finger by writing its transform straight to the element, so a drag never re-renders.
  function placeTrack(dx: number) {
    const track = trackRef.current
    if (!track) return
    track.style.transform = dx === 0 ? baseTransform : `translate3d(calc(${shown * direction * -100}% + ${dx}px), 0, 0)`
  }

  function endDrag(pointerId: number) {
    const viewport = viewportRef.current
    if (viewport?.hasPointerCapture?.(pointerId)) viewport.releasePointerCapture(pointerId)
    if (viewport) delete viewport.dataset.dragging
    drag.current = null
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    suppressClick.current = false
    if (drag.current || event.isPrimary === false || event.button !== 0 || count < 2) return
    if (isEditable(event.target)) return
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, locked: false }
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointerId !== event.pointerId) return
    const dx = event.clientX - state.x
    if (!state.locked) {
      const dy = event.clientY - state.y
      if (Math.abs(dx) < DRAG_SLOP && Math.abs(dy) < DRAG_SLOP) return
      // A mostly vertical move belongs to the page.
      if (Math.abs(dy) > Math.abs(dx)) {
        drag.current = null
        return
      }
      state.locked = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
      event.currentTarget.dataset.dragging = ""
    }
    const forward = direction === -1 ? dx > 0 : dx < 0
    // Past the first or the last slide there is nothing to show, so the track gives way slowly.
    const pastEdge = forward ? shown >= count - 1 : shown <= 0
    placeTrack(pastEdge ? dx * EDGE_RESISTANCE : dx)
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointerId !== event.pointerId) return
    endDrag(event.pointerId)
    if (!state.locked) return
    suppressClick.current = true
    const dx = event.clientX - state.x
    const elapsed = Math.max(event.timeStamp - state.time, 1)
    const flick = Math.abs(dx) >= SWIPE_FLICK_DISTANCE && Math.abs(dx) / elapsed >= SWIPE_FLICK_SPEED
    placeTrack(0)
    if (Math.abs(dx) < SWIPE_DISTANCE && !flick) return
    const forward = direction === -1 ? dx > 0 : dx < 0
    commit(shown + (forward ? 1 : -1))
  }

  function onPointerCancel(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointerId !== event.pointerId) return
    endDrag(event.pointerId)
    placeTrack(0)
  }

  function onClickCapture(event: React.MouseEvent<HTMLDivElement>) {
    if (!suppressClick.current) return
    suppressClick.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  function onKey(event: React.KeyboardEvent<HTMLElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const target = event.target
    if (isEditable(target)) return
    const next = moveIndex(shown, count, event.key, { orientation: "horizontal", loop, dir: isRtl(event.currentTarget) ? "rtl" : "ltr" })
    if (next === null) return
    event.preventDefault()
    const committed = commit(next)
    if (committed !== undefined && target instanceof Element && target.closest('[data-slot="carousel-indicator"]')) {
      focusDot.current = committed
    }
  }

  return (
    <section
      ref={rootRef}
      data-slot="carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn(carouselRootClassName, className)}
      onKeyDown={onKey}
      {...props}
    >
      {count > 0 && (
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {words.slide(shown + 1, count)}
        </p>
      )}
      <div
        ref={viewportRef}
        data-slot="carousel-viewport"
        className={carouselViewportClassName}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={onClickCapture}
        onDragStart={(event) => {
          // A mouse drag on a photo would start the browser's own image drag instead of moving the slides.
          event.preventDefault()
        }}
      >
        <div
          ref={trackRef}
          data-slot="carousel-track"
          className={carouselTrackClassName}
          style={{ transform: baseTransform }}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              data-slot="carousel-item"
              role="group"
              aria-roledescription="slide"
              aria-label={words.slide(i + 1, count)}
              aria-hidden={i === shown ? undefined : true}
              inert={i === shown ? undefined : true}
              className={carouselItemClassName}
            >
              {slide}
            </div>
          ))}
        </div>
      </div>
      {count > 1 && (
        <>
          {showStepButtons && (
            <>
              <button
                type="button"
                data-slot="carousel-previous"
                className={cn(carouselStepClassName, "start-sm")}
                aria-label={words.previous}
                disabled={atStart}
                onClick={() => commit(shown - 1)}
              >
                <IconChevronLeft size={16} className="rtl:rotate-180" />
              </button>
              <button
                type="button"
                data-slot="carousel-next"
                className={cn(carouselStepClassName, "end-sm")}
                aria-label={words.next}
                disabled={atEnd}
                onClick={() => commit(shown + 1)}
              >
                <IconChevronRight size={16} className="rtl:rotate-180" />
              </button>
            </>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-sm flex justify-center">
            <div
              data-slot="carousel-indicators"
              className={carouselPillClassName}
              role="group"
              aria-label={words.indicators}
            >
              {slides.map((_, i) => {
                const current = i === shown
                return (
                  <button
                    key={i}
                    type="button"
                    data-slot="carousel-indicator"
                    data-current={current ? "" : undefined}
                    className={carouselDotClassName}
                    aria-label={words.indicator(i + 1)}
                    aria-current={current ? "true" : undefined}
                    tabIndex={current ? 0 : -1}
                    onClick={() => commit(i)}
                  >
                    <svg viewBox="0 0 8 8" aria-hidden="true">
                      <circle cx="4" cy="4" r="4" fill="currentColor" />
                    </svg>
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </section>
  )
}

export {
  Carousel,
  carouselDotClassName,
  carouselItemClassName,
  carouselPillClassName,
  carouselRootClassName,
  carouselStepClassName,
  carouselTrackClassName,
  carouselViewportClassName,
  type CarouselLabels,
  type CarouselProps,
}
