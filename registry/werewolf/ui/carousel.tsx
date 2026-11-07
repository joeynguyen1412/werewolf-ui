"use client"

import * as React from "react"
import { IconChevronLeft, IconChevronRight } from "@/registry/werewolf/lib/icons"

import { cn } from "@/registry/werewolf/lib/utils"

const carouselRootClassName = "relative isolate w-full min-w-0 max-w-full"

const carouselViewportClassName = "w-full overflow-hidden rounded-container touch-pan-y"

const carouselTrackClassName =
  "flex w-full transition-transform duration-medium ease-enter motion-reduce:transition-none"

const carouselItemClassName = "w-full min-w-0 shrink-0 overflow-hidden"

const carouselStepClassName = [
  "absolute top-1/2 z-sticky inline-flex h-element-md w-element-md -translate-y-1/2 items-center justify-center rounded-full material-thin text-icon-primary shadow-med",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "disabled:pointer-events-none disabled:bg-background-disabled disabled:text-icon-disabled disabled:shadow-none",
].join(" ")

const carouselPillClassName =
  "pointer-events-auto flex items-center gap-0 rounded-full material-thin px-sm py-xs shadow-med"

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
  labels?: CarouselLabels
  children?: React.ReactNode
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
  const drag = React.useRef<{ x: number; pointerId: number } | null>(null)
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
    setDirection(getComputedStyle(root).direction === "rtl" ? -1 : 1)
  }, [])

  function commit(next: number) {
    const value = clampIndex(next, count, loop)
    if (value === shown) return
    onIndexChange?.(value)
    if (indexProp === undefined) setUncontrolled(value)
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    drag.current = { x: event.clientX, pointerId: event.pointerId }
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const start = drag.current
    drag.current = null
    if (!start || start.pointerId !== event.pointerId) return
    const dx = event.clientX - start.x
    if (Math.abs(dx) < 48) return
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const forward = rtl ? dx > 0 : dx < 0
    commit(shown + (forward ? 1 : -1))
  }

  function onKey(event: React.KeyboardEvent<HTMLElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const target = event.target
    if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) return
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const forward = rtl ? "ArrowLeft" : "ArrowRight"
    const back = rtl ? "ArrowRight" : "ArrowLeft"
    if (event.key === forward) {
      event.preventDefault()
      commit(shown + 1)
    } else if (event.key === back) {
      event.preventDefault()
      commit(shown - 1)
    } else if (event.key === "Home") {
      event.preventDefault()
      commit(0)
    } else if (event.key === "End") {
      event.preventDefault()
      commit(count - 1)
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
        data-slot="carousel-viewport"
        className={carouselViewportClassName}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null
        }}
      >
        <div
          data-slot="carousel-track"
          className={carouselTrackClassName}
          style={{
            transform: `translate3d(${shown * direction * -100}%, 0, 0)`,
          }}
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
