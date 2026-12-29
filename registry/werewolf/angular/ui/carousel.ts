import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, TemplateRef, afterNextRender, booleanAttribute, computed, contentChildren, inject, input, model, signal, viewChild, viewChildren } from "@angular/core"
import IconChevronLeft from "@tabler/icons-angular/icons/IconChevronLeft"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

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

export const CAROUSEL_SWIPE_FLICK_SPEED = 0.4

 // px per ms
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

type Drag = { pointerId: number; x: number; y: number; time: number; locked: boolean }
const EDITABLE = "input, textarea, select, [contenteditable='true'], [contenteditable='']"
const isEditable = (target: EventTarget | null) =>
  target instanceof Element && (Boolean(target.closest(EDITABLE)) || (target as HTMLElement).isContentEditable)

/** One slide. In an `@for` it makes a slide for each item of a list. */
@Directive({ selector: "ng-template[wwCarouselSlide]" })
export class CarouselSlide {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef)
}

/**
 * Slides moved with buttons, dots, arrow keys or a swipe:
 * `<ww-carousel label="Photos" [(index)]="shown"><ng-template wwCarouselSlide><img … /></ng-template></ww-carousel>`.
 */
@Component({
  selector: "ww-carousel",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    <section data-slot="carousel" role="region" aria-roledescription="carousel" [attr.aria-label]="label()" [class]="classes()" [wwRest]="rest">
      @if (count() > 0) {<p class="sr-only" aria-live="polite" aria-atomic="true">{{ words().slide(shown() + 1, count()) }}</p>}
      <!-- A mouse drag on a photo would start the browser's own image drag instead of moving the slides. -->
      <div
        #viewport
        data-slot="carousel-viewport"
        [class]="viewportClasses"
        (pointerdown)="pointerdown($event)"
        (pointermove)="pointermove($event)"
        (pointerup)="pointerup($event)"
        (pointercancel)="pointercancel($event)"
        (dragstart)="$event.preventDefault()"
      >
        <div #track data-slot="carousel-track" [class]="trackClasses" [style.transform]="transform()">
          @for (slide of slides(); track slide; let i = $index) {
            <div
              data-slot="carousel-item"
              role="group"
              aria-roledescription="slide"
              [attr.aria-label]="words().slide(i + 1, count())"
              [attr.aria-hidden]="i !== shown() || null"
              [attr.inert]="i === shown() ? null : ''"
              [class]="itemClasses"
            ><ng-container [ngTemplateOutlet]="slide.template" /></div>
          }
        </div>
      </div>
      @if (count() > 1) {
        @if (showStepButtons()) {
          <button type="button" data-slot="carousel-previous" [class]="previousClasses" [attr.aria-label]="words().previous" [disabled]="atStart()" (click)="commit(shown() - 1)">
            <svg [wwIcon]="IconChevronLeft" size="16" class="rtl:rotate-180"></svg>
          </button>
          <button type="button" data-slot="carousel-next" [class]="nextClasses" [attr.aria-label]="words().next" [disabled]="atEnd()" (click)="commit(shown() + 1)">
            <svg [wwIcon]="IconChevronRight" size="16" class="rtl:rotate-180"></svg>
          </button>
        }
        <div class="pointer-events-none absolute inset-x-0 bottom-sm flex justify-center">
          <div data-slot="carousel-indicators" role="group" [attr.aria-label]="words().indicators" [class]="pillClasses">
            @for (slide of slides(); track slide; let i = $index) {
              <button
                #dot
                type="button"
                data-slot="carousel-indicator"
                [attr.data-current]="i === shown() ? '' : null"
                [attr.aria-label]="words().indicator(i + 1)"
                [attr.aria-current]="i === shown() || null"
                [attr.tabindex]="i === shown() ? 0 : -1"
                [class]="dotClasses"
                (click)="commit(i)"
              ><svg viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="currentColor" /></svg></button>
            }
          </div>
        </div>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Carousel extends Part {
  /** Names the carousel for screen readers. */
  readonly label = input.required<string>()
  /** The slide shown, from 0: bind it with [(index)]. */
  readonly index = model(0)
  /** Goes from the last slide back to the first. */
  readonly loop = input(true, { transform: booleanAttribute })
  readonly showStepButtons = input(true, { transform: booleanAttribute })
  readonly labels = input<CarouselLabels>()

  protected readonly slides = contentChildren(CarouselSlide)
  protected readonly count = computed(() => this.slides().length)
  protected readonly shown = computed(() => clampCarouselIndex(this.index(), this.count(), this.loop()))
  protected readonly words = computed(() => ({
    previous: "Previous slide",
    next: "Next slide",
    indicators: "Slides",
    slide: (current: number, total: number) => `${current} of ${total}`,
    indicator: (current: number) => `Show slide ${current}`,
    ...this.labels(),
  }))
  protected readonly atStart = computed(() => !this.loop() && this.shown() <= 0)
  protected readonly atEnd = computed(() => !this.loop() && this.shown() >= this.count() - 1)

  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>("viewport")
  private readonly track = viewChild.required<ElementRef<HTMLElement>>("track")
  private readonly dots = viewChildren<ElementRef<HTMLButtonElement>>("dot")
  private readonly direction = signal(1)
  protected readonly transform = computed(() => `translate3d(${this.shown() * this.direction() * -100}%, 0, 0)`)

  private drag: Drag | null = null
  // The browser still fires a click where a drag ends, and a link or button in the slide must not act on it.
  private suppressClick = false

  protected readonly classes = computed(() => cn(carouselRootClassName, this.class()))
  protected readonly viewportClasses = carouselViewportClassName
  protected readonly trackClasses = carouselTrackClassName
  protected readonly itemClasses = carouselItemClassName
  protected readonly previousClasses = cn(carouselStepClassName, "start-sm")
  protected readonly nextClasses = cn(carouselStepClassName, "end-sm")
  protected readonly pillClasses = carouselPillClassName
  protected readonly dotClasses = carouselDotClassName
  protected readonly IconChevronLeft = IconChevronLeft
  protected readonly IconChevronRight = IconChevronRight

  constructor() {
    super()
    const destroyRef = inject(DestroyRef)
    listenAfterApp("keydown", (event) => this.keydown(event))
    afterNextRender(() => {
      const viewport = this.viewport().nativeElement
      const sync = () => this.direction.set(this.rtl() ? -1 : 1)
      sync()
      const observer = new MutationObserver(sync)
      observer.observe(viewport.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
      destroyRef.onDestroy(() => observer.disconnect())
      viewport.addEventListener(
        "click",
        (event) => {
          if (!this.suppressClick) return
          this.suppressClick = false
          event.preventDefault()
          event.stopPropagation()
        },
        { capture: true },
      )
    })
  }

  private rtl() {
    const el = this.viewport().nativeElement
    const attr = el.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")
    return attr ? attr === "rtl" : getComputedStyle(el).direction === "rtl"
  }

  protected commit(next: number) {
    const value = clampCarouselIndex(next, this.count(), this.loop())
    if (value !== this.shown()) {
      this.index.set(value)
      return value
    }
    return undefined
  }

  // The track follows the finger by writing its transform straight to the element, so a drag never re-renders.
  private placeTrack(dx: number) {
    this.track().nativeElement.style.transform = dx === 0 ? this.transform() : `translate3d(calc(${this.shown() * this.direction() * -100}% + ${dx}px), 0, 0)`
  }
  private endDrag(pointerId: number) {
    const viewport = this.viewport().nativeElement
    if (viewport.hasPointerCapture?.(pointerId)) viewport.releasePointerCapture(pointerId)
    delete viewport.dataset["dragging"]
    this.drag = null
  }

  protected pointerdown(event: PointerEvent) {
    this.suppressClick = false
    if (this.drag || event.isPrimary === false || event.button !== 0 || this.count() < 2) return
    if (isEditable(event.target)) return
    this.drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, locked: false }
  }
  protected pointermove(event: PointerEvent) {
    const { drag } = this
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.x
    if (!drag.locked) {
      const dy = event.clientY - drag.y
      if (Math.abs(dx) < CAROUSEL_DRAG_SLOP && Math.abs(dy) < CAROUSEL_DRAG_SLOP) return
      // A mostly vertical move belongs to the page.
      if (Math.abs(dy) > Math.abs(dx)) {
        this.drag = null
        return
      }
      drag.locked = true
      const viewport = this.viewport().nativeElement
      viewport.setPointerCapture?.(event.pointerId)
      viewport.dataset["dragging"] = ""
    }
    const forward = this.direction() === -1 ? dx > 0 : dx < 0
    // Past the first or the last slide there is nothing to show, so the track gives way slowly.
    const pastEdge = forward ? this.shown() >= this.count() - 1 : this.shown() <= 0
    this.placeTrack(pastEdge ? dx * CAROUSEL_EDGE_RESISTANCE : dx)
  }
  protected pointerup(event: PointerEvent) {
    const { drag } = this
    if (!drag || drag.pointerId !== event.pointerId) return
    this.endDrag(event.pointerId)
    if (!drag.locked) return
    this.suppressClick = true
    const dx = event.clientX - drag.x
    const elapsed = Math.max(event.timeStamp - drag.time, 1)
    const flick = Math.abs(dx) >= CAROUSEL_SWIPE_FLICK_DISTANCE && Math.abs(dx) / elapsed >= CAROUSEL_SWIPE_FLICK_SPEED
    this.placeTrack(0)
    if (Math.abs(dx) < CAROUSEL_SWIPE_DISTANCE && !flick) return
    const forward = this.direction() === -1 ? dx > 0 : dx < 0
    this.commit(this.shown() + (forward ? 1 : -1))
  }
  protected pointercancel(event: PointerEvent) {
    if (this.drag?.pointerId !== event.pointerId) return
    this.endDrag(event.pointerId)
    this.placeTrack(0)
  }

  private keydown(event: KeyboardEvent) {
    const target = event.target
    if (isEditable(target)) return
    const next = carouselKeyTarget(this.shown(), this.count(), event.key, this.loop(), this.rtl())
    if (next === null) return
    event.preventDefault()
    const committed = this.commit(next)
    if (committed !== undefined && target instanceof Element && target.closest('[data-slot="carousel-indicator"]')) {
      this.dots()[committed]?.nativeElement.focus()
    }
  }
}
