import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as Carousel } from "./Carousel.svelte"

// Token bindings mirror components/carousel.spec.json.
export const carouselRootClassName = "relative isolate w-full min-w-0 max-w-full"

// touch-pan-y: the page still scrolls up and down over the slides, and a sideways drag comes to the carousel.
export const carouselViewportClassName = "w-full overflow-hidden rounded-container touch-pan-y data-dragging:select-none"

// While a finger or the mouse drags, the track follows it with no transition; on release it eases to the slide.
export const carouselTrackClassName =
  "flex w-full transition-transform duration-medium ease-enter motion-reduce:transition-none in-data-dragging:transition-none"

export const carouselItemClassName = "w-full min-w-0 shrink-0 overflow-hidden"

// material-even-edge: on a circle the glass's lighter top border reads as a crescent with hard ends, so a round
// control keeps one edge color all the way around.
export const carouselStepClassName = [
  "absolute top-1/2 z-sticky inline-flex h-element-md w-element-md -translate-y-1/2 items-center justify-center rounded-full material-thin material-even-edge text-icon-primary shadow-med",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "disabled:pointer-events-none disabled:bg-background-disabled disabled:text-icon-disabled disabled:shadow-none",
].join(" ")

export const carouselPillClassName =
  "pointer-events-auto flex items-center gap-0 rounded-full material-thin material-even-edge px-sm py-xs shadow-med"

export const carouselDotClassName = [
  "relative inline-flex size-4 items-center justify-center rounded-full",
  "outline-hidden focus-visible:focus-ring",
  "[&_svg]:size-2 [&_svg]:text-text-tertiary",
  "hover:[&_svg]:text-icon-primary data-current:[&_svg]:text-icon-primary",
].join(" ")

export type CarouselLabels = {
  previous?: string
  next?: string
  indicators?: string
  slide?: (current: number, total: number) => string
  indicator?: (current: number) => string
}

// A sideways drag this far, or a flick this fast, moves to the next slide. Below it the slide springs back.
export const CAROUSEL_SWIPE_DISTANCE = 48
export const CAROUSEL_SWIPE_FLICK_DISTANCE = 16
export const CAROUSEL_SWIPE_FLICK_SPEED = 0.4 // px per ms
// Movement before the carousel decides whether a touch is a sideways drag or a page scroll.
export const CAROUSEL_DRAG_SLOP = 8
// Past the first or the last slide, the track moves this share of the finger's distance.
export const CAROUSEL_EDGE_RESISTANCE = 0.35

export function clampCarouselIndex(index: number, count: number, loop: boolean) {
  if (count <= 0) return 0
  if (loop) return ((index % count) + count) % count
  return Math.min(Math.max(index, 0), count - 1)
}

/** The slide an arrow, Home or End key moves to, or null for any other key. */
export function carouselKeyTarget(current: number, count: number, key: string, loop: boolean, rtl: boolean): number | null {
  if (count <= 0) return null
  if (key === "Home") return 0
  if (key === "End") return count - 1
  const step = key === "ArrowRight" ? (rtl ? -1 : 1) : key === "ArrowLeft" ? (rtl ? 1 : -1) : null
  if (step === null) return null
  return loop ? (current + step + count) % count : Math.min(Math.max(current + step, 0), count - 1)
}

// A Svelte component can't count its children, so the slides come as a list: items with a children snippet that draws
// each one, or slides, a list of snippets for slides that differ.
export type CarouselProps<T = unknown> = {
  label: string
  /** The slide shown: bind it with bind:index, or pass it with onIndexChange. */
  index?: number
  /** The slide shown at first, when nothing binds index. */
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  loop?: boolean
  showStepButtons?: boolean
  labels?: CarouselLabels
  /** One slide for each item, drawn by children: {#snippet children(photo, index)}...{/snippet}. */
  items?: readonly T[]
  children?: Snippet<[T, number]>
  /** One snippet for each slide, for slides that differ. */
  slides?: readonly Snippet[]
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLElement>, "class" | "children">
