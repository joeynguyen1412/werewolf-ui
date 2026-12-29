import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, Directive, ElementRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, effect, inject, input, model, numberAttribute, output, signal, viewChild, viewChildren } from "@angular/core"

import { sliderControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Part, Rest, StyledPart } from "@/registry/werewolf/angular/lib/part"
import { tooltipContentClassName } from "@/registry/werewolf/angular/ui/tooltip"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/slider.spec.json. A flat rail: a 12px track in the soft gray fill with the accent
// range over it, neither with an inset shadow. The thumb is a raised knob (16px by 24px) with one 2px grip line,
// centered on the track. Disabled turns the range and the grip to the disabled icon color through bg-current, since
// a background class cannot take an icon token, and the knob lies flat.
//
// Geometry: the primitive measures the thumb and keeps it inside the track, so its center sits half a thumb (2 steps of
// the base spacing, 8px) from each end: a thumb at p (0 to 1) has its center at half + p * (100% - 2 * half). The root
// holds the two thumb centers as --slider-start and --slider-end, from the fractions it sets inline; the range and the
// ticks size themselves from the same half.
export const sliderClassName = [
  "group/slider relative flex shrink-0 touch-none items-center select-none",
  "data-[orientation=horizontal]:h-5 data-[orientation=horizontal]:w-full",
  "data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-5 data-[orientation=vertical]:flex-col",
  "[--slider-half:calc(var(--spacing)_*_2.5)]",
  "[--slider-inset:calc(var(--border-width)_+_var(--spacing-2xs))]",
  "[--slider-start:calc(var(--slider-half)_+_(100%_-_2_*_var(--slider-half))_*_var(--slider-low,0))]",
  "[--slider-end:calc(var(--slider-half)_+_(100%_-_2_*_var(--slider-half))_*_var(--slider-high,0))]",
  // A press or a key step glides the thumb to the new value; a drag follows the pointer with no lag. These sit on the
  // root so they outrank the parts' own transitions, and the range and the thumb move together. The Vue primitive
  // places the thumb itself (no wrapper), so the glide goes on the thumb and keeps the knob's own fades with it.
  "[&>span:has(>[role=slider])]:transition-none [&>span:has(>[role=slider])]:motion-safe:transition-[left,right,bottom] [&>span:has(>[role=slider])]:duration-medium [&>span:has(>[role=slider])]:ease-standard",
  "data-dragging:[&>span:has(>[role=slider])]:transition-none not-data-ready:[&>span:has(>[role=slider])]:transition-none",
].join(" ")

// A 12px recessed channel, like Progress and segmented Tabs. The range is a sibling, not a child: it is placed in the
// root's coordinates, the same ones the thumbs use, and inset by the channel's border and padding.
export const sliderTrackClassName = [
  "pointer-events-none absolute rounded-full border border-transparent bg-background-track shadow-inset",
  "group-data-[orientation=horizontal]/slider:inset-x-0 group-data-[orientation=horizontal]/slider:top-1/2 group-data-[orientation=horizontal]/slider:h-3 group-data-[orientation=horizontal]/slider:-translate-y-1/2",
  "group-data-[orientation=vertical]/slider:inset-y-0 group-data-[orientation=vertical]/slider:left-1/2 group-data-[orientation=vertical]/slider:w-3 group-data-[orientation=vertical]/slider:-translate-x-1/2",
].join(" ")

export const sliderRangeClassName = [
  "pointer-events-none absolute rounded-full surface-heat-track",
  "group-data-[orientation=horizontal]/slider:top-1/2 group-data-[orientation=horizontal]/slider:h-1.5 group-data-[orientation=horizontal]/slider:-translate-y-1/2",
  "group-data-[orientation=vertical]/slider:left-1/2 group-data-[orientation=vertical]/slider:w-1.5 group-data-[orientation=vertical]/slider:-translate-x-1/2",
  "in-data-disabled:bg-none in-data-disabled:bg-current in-data-disabled:text-icon-disabled",
  "transition-none motion-safe:transition-[inset-inline-start,width,bottom,height] duration-medium ease-seat group-data-dragging/slider:transition-none",
].join(" ")

// The range from the track's start (or the first thumb) to the last thumb's center.
export const rangeClassName = {
  horizontal: {
    single: "start-(--slider-inset) w-[calc(var(--slider-end)_-_var(--slider-inset))]",
    range: "start-[var(--slider-start)] w-[calc(var(--slider-end)_-_var(--slider-start))]",
  },
  vertical: {
    single: "bottom-(--slider-inset) h-[calc(var(--slider-end)_-_var(--slider-inset))]",
    range: "bottom-[var(--slider-start)] h-[calc(var(--slider-end)_-_var(--slider-start))]",
  },
} as const

// The thumb is a 20px circular knob with a centered pip that lights up on interaction. Its border-control ring keeps
// it 3:1 on every background, even where the knob fill matches the page (the default seed in dark).
export const sliderThumbClassName = [
  "group/thumb relative flex size-5 shrink-0 items-center justify-center rounded-full outline-hidden",
  "border border-border-control bg-background-knob shadow-med",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "focus-visible:focus-ring",
  "in-data-disabled:bg-background-disabled in-data-disabled:shadow-none",
].join(" ")

export const sliderGripClassName = [
  "pointer-events-none size-1.5 rounded-full bg-current text-text-tertiary",
  "transition-[color,box-shadow] duration-fast ease-standard",
  "group-hover/thumb:bg-accent-hot group-hover/thumb:glow-accent group-focus-visible/thumb:bg-accent-hot group-focus-visible/thumb:glow-accent group-data-pressing/slider:bg-accent-hot group-data-pressing/slider:glow-accent",
  "in-data-disabled:text-icon-disabled in-data-disabled:shadow-none in-data-disabled:group-hover/thumb:text-icon-disabled",
].join(" ")

// The value over a thumb while it is dragged or moved with the keyboard. It is Tooltip's surface (inverse fill, 14px
// text, duration-fast fade in), drawn inside the thumb so it follows it with no measuring. spacing-xs (4px) from the
// handle, like Tooltip's side offset: above a horizontal thumb, to the right of a vertical one. aria-hidden, since screen
// readers already read the thumb's aria-valuenow, or aria-valuetext with formatValue.
export const sliderValueClassName = [
  tooltipContentClassName,
  "pointer-events-none absolute whitespace-nowrap tabular-nums",
].join(" ")

export const sliderValuePlacement = {
  horizontal: "bottom-full left-1/2 mb-xs -translate-x-1/2",
  vertical: "top-1/2 left-full ml-xs -translate-y-1/2",
} as const

export const sliderReadoutClassName =
  "shrink-0 font-sans text-sm text-text-secondary tabular-nums"

export const sliderPositionClassName = "[--slider-pos:calc(var(--slider-half)_+_(100%_-_2_*_var(--slider-half))_*_var(--slider-at,0))] group-data-[orientation=horizontal]/slider:start-[var(--slider-pos)] group-data-[orientation=vertical]/slider:bottom-[var(--slider-pos)]"

export const sliderTickClassName = [
  sliderPositionClassName,
  "pointer-events-none absolute text-icon-secondary in-data-disabled:text-icon-disabled",
  "group-data-[orientation=horizontal]/slider:top-[calc(100%_+_var(--spacing-xs))] group-data-[orientation=horizontal]/slider:h-1.5 group-data-[orientation=horizontal]/slider:w-px group-data-[orientation=horizontal]/slider:-translate-x-1/2",
  "group-data-[orientation=vertical]/slider:left-[calc(100%_+_var(--spacing-xs))] group-data-[orientation=vertical]/slider:h-px group-data-[orientation=vertical]/slider:w-1.5 group-data-[orientation=vertical]/slider:translate-y-1/2",
].join(" ")

export const sliderTickRestClassName = "bg-current"

export const sliderTickActiveClassName = "bg-accent in-data-disabled:bg-current"

export const sliderMarkLabelClassName = [
  sliderPositionClassName,
  "pointer-events-none absolute font-sans text-sm text-text-secondary whitespace-nowrap tabular-nums",
  "group-data-[orientation=horizontal]/slider:top-[calc(100%_+_var(--spacing-xs)_*_2_+_var(--spacing)_*_1.5)] group-data-[orientation=horizontal]/slider:-translate-x-1/2",
  "group-data-[orientation=vertical]/slider:left-[calc(100%_+_var(--spacing-xs)_*_2_+_var(--spacing)_*_1.5)] group-data-[orientation=vertical]/slider:translate-y-1/2",
].join(" ")

export const sliderMarkLabelActiveClassName = "font-medium text-text-primary"

// variant inline: one row with the name and the value printed inside the control, like a segmented Tabs list. The
// track is the recessed list (color-background-sunken, shadow-inset, spacing-2xs padding) and the fill is a raised
// seat (surface-seat, Tabs' selected seat) that holds the name and ends just past a 2px handle line. This is the one
// rail whose active part is a seat and not surface-heat-track: the fill carries text, so it takes the seat's text
// contrast (DESIGN.md, rule 32). Three columns: the name, the slider and the value. The slider's own box is the middle
// column, so the value maps across it. The seat is two pieces that meet where the slider column starts: the head fills
// the name's column and the fill grows from there. Nothing clips them, so the seat keeps its whole drop shadow.
// In a SliderGroup every row shares the group's columns (subgrid), so the names and the values line up.
export const sliderInlineClassName = [
  "group/inline grid h-element-xl w-full shrink-0 rounded-element border border-border bg-background-sunken p-2xs shadow-inset",
  "has-[[data-slot=slider-thumb]:focus-visible]:focus-ring",
  "in-data-[slot=slider-group]:col-span-full in-data-[slot=slider-group]:grid-cols-subgrid",
].join(" ")

export const sliderInlineInnerClassName = [
  "relative grid min-w-0 grid-cols-[max-content_minmax(0,1fr)_max-content] items-stretch",
  "in-data-[slot=slider-group]:col-span-full in-data-[slot=slider-group]:grid-cols-subgrid",
].join(" ")

// The handle is 2px wide, so its center runs from 1px to 1px short of the slider's end.
export const sliderInlineRootClassName = [
  "group/slider relative col-start-2 row-start-1 flex min-w-0 touch-none items-center select-none",
  "[--slider-half:calc(var(--spacing)_*_0.25)]",
  "[--slider-end:calc(var(--slider-half)_+_(100%_-_2_*_var(--slider-half))_*_var(--slider-high,0))]",
  "[&>span:has(>[role=slider])]:transition-none [&>span:has(>[role=slider])]:motion-safe:transition-[left] [&>span:has(>[role=slider])]:duration-medium [&>span:has(>[role=slider])]:ease-seat",
  "data-dragging:[&>span:has(>[role=slider])]:transition-none not-data-ready:[&>span:has(>[role=slider])]:transition-none",
].join(" ")

// The seat's head: the name's column, round at the start. It runs spacing-2xs on under the fill (past its own border,
// so its top light reaches the seam too), so no hairline shows there. Its own drop shadow is off: the shadow piece
// below draws it, cut exactly where the fill starts.
export const sliderInlineHeadClassName = [
  "pointer-events-none col-start-1 row-start-1 -me-2xs",
  "rounded-s-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] surface-seat [--werewolf-shadow-seat:0_0_transparent]",
  "group-hover/inline:overlay-hover group-data-pressing/inline:overlay-pressed",
  "transition-none motion-safe:transition-[--werewolf-overlay] duration-medium ease-seat",
  "in-data-disabled:bg-none in-data-disabled:bg-background-disabled in-data-disabled:shadow-none in-data-disabled:group-hover/inline:bg-none",
].join(" ")

// The head's drop shadow: it runs spacing-md on under the fill and is cut where the fill starts, so the shadow keeps
// its full strength up to the seam, where the fill's own shadow takes over.
export const sliderInlineHeadShadowClassName = [
  "pointer-events-none col-start-1 row-start-1 -me-md",
  "rounded-s-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] shadow-[var(--werewolf-shadow-seat)]",
  "[clip-path:inset(calc(-1*var(--spacing-xl))_var(--spacing-md)_calc(-1*var(--spacing-xl))_calc(-1*var(--spacing-xl)))]",
  "in-data-disabled:hidden",
].join(" ")

// The seat's fill shows from the start of the slider column to spacing-sm past the handle. It starts spacing-md early
// under the head and is cut at the seam, the same place as the head's shadow, so the shadow is never thinner or
// darker there.
export const sliderInlineFillClassName = [
  "pointer-events-none absolute inset-y-0 -start-md w-[calc(var(--slider-end)_+_var(--slider-half)_+_var(--spacing-sm)_+_var(--spacing-md))]",
  "[clip-path:inset(calc(-1*var(--spacing-xl))_calc(-1*var(--spacing-xl))_calc(-1*var(--spacing-xl))_var(--spacing-md))]",
  "rounded-e-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] surface-seat",
  "group-hover/inline:overlay-hover group-data-pressing/slider:overlay-pressed",
  "transition-none motion-safe:transition-[width,--werewolf-overlay] duration-medium ease-seat group-data-dragging/slider:transition-none",
  "in-data-disabled:bg-none in-data-disabled:bg-background-disabled in-data-disabled:shadow-none in-data-disabled:group-hover/inline:bg-none",
].join(" ")

// With no name the fill is the whole seat: it starts at the slider column, round at both ends, and nothing is cut.
export const sliderInlineFillAloneClassName =
  "start-0 w-[calc(var(--slider-end)_+_var(--slider-half)_+_var(--spacing-sm))] [clip-path:none] rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]"

// A 2px by 16px line: tertiary at rest, glowing accent-hot while the row is hovered, focused or pressed. Its hit
// area is at least size-target-min, and a press anywhere on the slider column moves it there. Full-width rows keep a
// color-only press (DESIGN.md 11), so neither the fill nor the handle scales.
export const sliderInlineThumbClassName = [
  "relative block h-4 w-0.5 shrink-0 rounded-full bg-current text-text-tertiary outline-hidden",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-[color,box-shadow] duration-fast ease-standard",
  "group-hover/inline:bg-accent-hot group-hover/inline:glow-accent focus-visible:bg-accent-hot focus-visible:glow-accent group-data-pressing/slider:bg-accent-hot group-data-pressing/slider:glow-accent",
  "in-data-disabled:text-icon-disabled in-data-disabled:shadow-none in-data-disabled:group-hover/inline:bg-current in-data-disabled:group-hover/inline:shadow-none",
].join(" ")

// The name, in the seat: 14px secondary text, spacing-md from the start and from the slider column.
export const sliderInlineLabelClassName = [
  "pointer-events-none relative col-start-1 row-start-1 flex items-center px-md",
  "font-sans text-sm text-text-secondary whitespace-nowrap",
  "in-data-disabled:text-text-disabled",
].join(" ")

// The value, at the end: 14px medium primary text with tabular figures. The column is as wide as the widest value
// (min and max are measured), so the slider never shifts while the value changes. aria-hidden: screen readers read the
// thumb's aria-valuenow, or aria-valuetext with formatValue.
export const sliderInlineValueClassName = [
  "pointer-events-none relative col-start-3 row-start-1 grid items-center justify-items-end ps-xl pe-md",
  "font-sans text-sm font-medium text-text-primary whitespace-nowrap tabular-nums",
  "in-data-disabled:text-text-disabled",
].join(" ")

// Lines up the names and the values of the inline sliders inside it: every row takes its three columns.
export const sliderGroupClassName = "grid w-full grid-cols-[max-content_minmax(0,1fr)_max-content] gap-y-sm"

export function matchesFocusVisible(element: Element) {
  try {
    return element.matches(":focus-visible")
  } catch {
    return false
  }
}

// The values a steps slider draws a tick at: at most 21, or none.
export function stepNotches(min: number, max: number, step: number) {
  if (!(step > 0) || !(max > min)) return []
  const count = Math.round((max - min) / step)
  if (count < 1 || count > 20) return []
  return Array.from({ length: count + 1 }, (_, i) =>
    i === count ? max : min + i * step,
  )
}

const BACK = { horizontal: ["ArrowLeft", "ArrowDown"], vertical: ["ArrowDown", "ArrowLeft"] }
const MOVE_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"]

/** One value, or a range with a thumb for each end: `<ww-slider aria-label="Volume" [(value)]="volume" />`, where volume is `[40]`. */
@Component({
  selector: "ww-slider",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <ng-template #control>
      <span
        #root
        data-slot="slider"
        [attr.data-pressing]="pressing() ? '' : null"
        [attr.data-dragging]="dragging() ? '' : null"
        [attr.data-ready]="ready() ? '' : null"
        [attr.dir]="dir()"
        [attr.aria-disabled]="disabled() || null"
        [attr.data-disabled]="disabled() ? '' : null"
        [attr.data-orientation]="axis()"
        [attr.role]="range() ? 'group' : null"
        [attr.aria-label]="range() ? ariaLabel() : null"
        [attr.aria-labelledby]="range() ? ariaLabelledby() : null"
        [class]="rootClasses()"
        [style.--slider-low]="low()"
        [style.--slider-high]="high()"
        [wwRest]="inline() ? unstyled : rest"
        (pointerdown)="press($event)"
      >
        @if (inline()) {
          <span data-slot="slider-range" aria-hidden="true" [class]="fillClasses()"></span>
        } @else {
          <span data-slot="slider-track" aria-hidden="true" [class]="trackClasses"></span>
          <span data-slot="slider-range" aria-hidden="true" [class]="rangeClasses()"></span>
        }
        @for (tick of ticks(); track tick) {
          <span data-slot="slider-step" aria-hidden="true" [class]="tickClasses(tick)" [style.--slider-at]="fraction(tick)"></span>
        }
        @if (!inline()) {
          @for (mark of marks(); track mark.value) {
            <span data-slot="slider-mark" aria-hidden="true" [class]="markClasses(mark.value)" [style.--slider-at]="fraction(mark.value)">{{ mark.label }}</span>
          }
        }
        @for (thumb of thumbs(); track $index; let index = $index) {
          <!-- A wrapper placed along the track, in from either end so the thumb stays inside it. -->
          <span style="position: absolute" [style.transform]="axis() === 'vertical' ? 'translateY(50%)' : 'translateX(-50%)'" [style.left]="axis() === 'vertical' ? null : thumb.at" [style.bottom]="axis() === 'vertical' ? thumb.at : null">
            <span
              #thumbElement
              role="slider"
              data-slot="slider-thumb"
              [attr.aria-label]="thumb.label"
              [attr.aria-labelledby]="thumb.labelledby"
              [attr.aria-valuemin]="min()"
              [attr.aria-valuemax]="max()"
              [attr.aria-valuenow]="thumb.value"
              [attr.aria-valuetext]="formatValue() ? thumb.text : null"
              [attr.aria-orientation]="axis()"
              [attr.data-orientation]="axis()"
              [attr.data-disabled]="disabled() ? '' : null"
              [attr.tabindex]="disabled() ? null : 0"
              [class]="thumbClasses()"
              (focus)="focused(index, $event)"
              (blur)="blurred()"
              (keydown)="key(index, $event)"
              (pointerdown)="keyboard.set(false)"
            >
              @if (!inline()) {<span aria-hidden="true" data-slot="slider-grip" [class]="gripClasses"></span>}
              @if (!inline() && focusedThumb() === index && (pressing() || keyboard())) {<span data-slot="slider-value" aria-hidden="true" [class]="valueClasses()">{{ thumb.text }}</span>}
            </span>
          </span>
          @if (name()) {<input type="hidden" [attr.name]="range() ? name() + '[]' : name()" [value]="thumb.value" />}
        }
      </span>
    </ng-template>
    @if (inline()) {
      <div data-slot="slider-inline" [attr.data-disabled]="disabled() ? '' : null" [attr.data-pressing]="pressing() ? '' : null" [class]="inlineClasses()" [wwRest]="styles">
        <div [class]="innerClasses">
          <span aria-hidden="true" [class]="headShadowClasses"></span>
          <span data-slot="slider-seat" aria-hidden="true" [class]="headClasses"></span>
          <ng-container [ngTemplateOutlet]="control" />
          @if (label()) {<span data-slot="slider-label" aria-hidden="true" [class]="labelClasses">{{ label() }}</span>}
          <!-- The two ends keep their room, so the printed value never moves what is beside it. -->
          <span data-slot="slider-readout" aria-hidden="true" [class]="inlineValueClasses">
            <span class="invisible col-start-1 row-start-1">{{ text(min(), 0) }}</span>
            <span class="invisible col-start-1 row-start-1">{{ text(max(), 0) }}</span>
            <span class="col-start-1 row-start-1">{{ thumbs()[0]?.text }}</span>
          </span>
        </div>
      </div>
    } @else if (showValue()) {
      <div data-slot="slider-field" [class]="fieldClasses()">
        <ng-container [ngTemplateOutlet]="control" />
        <span data-slot="slider-readout" aria-hidden="true" [class]="readoutClasses">{{ readout() }}</span>
      </div>
    } @else {
      <ng-container [ngTemplateOutlet]="control" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Slider extends Part {
  /** The values, one per thumb: bind them with [(value)]. One thumb at min until there is a value. */
  readonly value = model<number[]>()
  readonly min = input(0, { transform: numberAttribute })
  readonly max = input(100, { transform: numberAttribute })
  readonly step = input<number | string>()
  readonly orientation = input<"horizontal" | "vertical">("horizontal")
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly inverted = input(false, { transform: booleanAttribute })
  readonly minStepsBetweenThumbs = input(0, { transform: numberAttribute })
  readonly name = input<string>()
  readonly dir = input<"ltr" | "rtl">()
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaLabelledby = input<string | null>(null, { alias: "aria-labelledby" })
  /** One name per thumb in a range, in order: ["Minimum price", "Maximum price"]. */
  readonly thumbLabels = input<readonly string[]>()
  /**
   * default is a smooth track. steps draws a tick at each step, and the thumb lands on those ticks. inline is one
   * row with label and the value printed inside it, for a group of settings (SliderGroup); one value, horizontal.
   */
  readonly variant = input<"default" | "steps" | "inline">("default")
  /** The name: the thumb's accessible name when there is no aria-label or aria-labelledby. inline prints it. */
  readonly label = input<string>()
  /** A tick and a label beside the track at each value. Labels are decoration: screen readers read the value. */
  readonly marks = input<readonly { value: number; label: string }[]>([])
  readonly showValue = input(false, { transform: booleanAttribute })
  /** Writes a value for the tooltip, the printed value and screen readers (aria-valuetext): (value) => `$${value}`. */
  readonly formatValue = input<(value: number, index: number) => string>()
  /** A drag or a key press ended, with the values it left. */
  readonly valueCommit = output<number[]>()

  private readonly root = viewChild<ElementRef<HTMLElement>>("root")
  private readonly thumbElements = viewChildren<ElementRef<HTMLElement>>("thumbElement")
  private readonly page = inject(DOCUMENT)
  protected readonly values = computed(() => this.value() ?? [this.min()])
  protected readonly inline = computed(() => this.variant() === "inline")
  protected readonly axis = computed(() => (this.inline() ? "horizontal" : this.orientation()))
  private readonly stepSize = computed(() => {
    const [min, max] = [this.min(), this.max()]
    const step = this.step()
    return step !== undefined ? Number(step) : this.variant() === "steps" && max > min ? (max - min) / 4 : 1
  })
  // One thumb per value, so a range is two values.
  protected readonly range = computed(() => this.values().length > 1)
  protected readonly low = computed(() => (this.range() ? this.fraction(Math.min(...this.values())) : 0))
  protected readonly high = computed(() => (this.values().length > 0 ? this.fraction(Math.max(...this.values())) : 0))
  protected readonly ticks = computed(() => {
    if (this.inline()) return []
    const notches = this.variant() === "steps" ? stepNotches(this.min(), this.max(), this.stepSize()) : []
    return [...new Set([...notches, ...this.marks().map((mark) => mark.value)])]
  })

  // Which way the value grows: from the start of the row in reading order, or from the bottom.
  private readonly pageDir = signal<"ltr" | "rtl">("ltr")
  private readonly reversed = computed(() => (this.axis() === "vertical" ? this.inverted() : ((this.dir() ?? this.pageDir()) === "rtl") !== this.inverted()))
  // Each thumb's size keeps it inside the track at either end, as React's primitive does.
  private readonly sizes = signal<readonly number[]>([])
  protected readonly thumbs = computed(() =>
    this.values().map((value, index) => {
      const along = this.fraction(value) * 100
      const position = this.reversed() ? 100 - along : along
      const offset = ((this.sizes()[index] ?? 0) / 2) * (1 - position / 50)
      const own = this.thumbLabels()?.[index]
      return {
        value,
        at: `calc(${position}% + ${offset}px)`,
        text: this.text(value, index),
        label: own ?? this.ariaLabel() ?? (this.ariaLabelledby() ? null : this.label()),
        labelledby: own ? null : this.ariaLabelledby(),
      }
    }),
  )
  protected readonly readout = computed(() => this.thumbs().map((thumb) => thumb.text).join(", "))

  // pressing: from a press on the slider until the pointer is let go anywhere. dragging: the pointer has moved since, so
  // everything follows it with no transition.
  protected readonly pressing = signal(false)
  protected readonly dragging = signal(false)
  // The thumbs find their place after the first render, so they start to glide only once it has shown.
  protected readonly ready = signal(false)
  protected readonly focusedThumb = signal<number | null>(null)
  // True after a keyboard move, or a keyboard focus (focus-visible); a pointer press turns it off.
  protected readonly keyboard = signal(false)
  private active = 0
  private grabOffset = 0
  private stopPress: AbortController | null = null

  protected readonly unstyled: Record<string, string>
  protected readonly styles: Record<string, string>
  protected readonly rootClasses = computed(() =>
    this.inline()
      ? sliderInlineRootClassName
      : cn(sliderClassName, this.marks().length > 0 && "data-[orientation=horizontal]:mb-2xl data-[orientation=vertical]:me-3xl", this.showValue() ? "min-w-0 flex-1" : this.class()),
  )
  protected readonly inlineClasses = computed(() => cn(sliderInlineClassName, this.class()))
  protected readonly fieldClasses = computed(() => cn("flex w-full gap-sm", this.axis() === "vertical" ? "h-full min-h-0 flex-col items-center" : "items-center", this.class()))
  protected readonly fillClasses = computed(() => cn(sliderInlineFillClassName, !this.label() && sliderInlineFillAloneClassName))
  protected readonly rangeClasses = computed(() => cn(sliderRangeClassName, rangeClassName[this.axis()][this.range() ? "range" : "single"]))
  protected readonly thumbClasses = computed(() => (this.inline() ? sliderInlineThumbClassName : sliderThumbClassName))
  protected readonly valueClasses = computed(() => cn(sliderValueClassName, sliderValuePlacement[this.axis()]))
  protected readonly trackClasses = sliderTrackClassName
  protected readonly gripClasses = sliderGripClassName
  protected readonly readoutClasses = sliderReadoutClassName
  protected readonly innerClasses = sliderInlineInnerClassName
  protected readonly headShadowClasses = sliderInlineHeadShadowClassName
  protected readonly headClasses = sliderInlineHeadClassName
  protected readonly labelClasses = sliderInlineLabelClassName
  protected readonly inlineValueClasses = sliderInlineValueClassName

  constructor() {
    super()
    const { style, ...unstyled } = this.rest
    this.unstyled = unstyled
    this.styles = style ? { style } : {}
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const root = this.root()!.nativeElement
      const read = () => {
        const attr = root.parentElement?.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")
        this.pageDir.set(attr === "rtl" || attr === "ltr" ? attr : getComputedStyle(root).direction === "rtl" ? "rtl" : "ltr")
      }
      read()
      const observer = new MutationObserver(read)
      observer.observe(root.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => this.ready.set(true))
      })
      destroyRef.onDestroy(() => {
        observer.disconnect()
        cancelAnimationFrame(frame)
      })
    })
    effect(() => {
      if (this.disabled() && this.pressing()) {
        this.stopPress?.abort()
        this.stopPress = null
        this.grabOffset = 0
        this.pressing.set(false)
        this.dragging.set(false)
      }
    })
    afterRenderEffect((onCleanup) => {
      const thumbs = this.thumbElements().map((thumb) => thumb.nativeElement)
      const vertical = this.axis() === "vertical"
      const measure = () => this.sizes.set(thumbs.map((thumb) => (vertical ? thumb.offsetHeight : thumb.offsetWidth)))
      measure()
      if (typeof ResizeObserver === "undefined") return
      const observer = new ResizeObserver(measure)
      for (const thumb of thumbs) observer.observe(thumb)
      onCleanup(() => observer.disconnect())
    })
    destroyRef.onDestroy(() => this.stopPress?.abort())
    useAgentControl(() =>
      sliderControl({
        element: () => this.root()?.nativeElement ?? null,
        values: this.values(),
        min: this.min(),
        max: this.max(),
        step: this.stepSize(),
        orientation: this.axis(),
        minStepsBetweenThumbs: this.minStepsBetweenThumbs(),
        onCommit: (next) => this.setValues(next, true),
      }),
    )
  }

  protected fraction(value: number) {
    const [min, max] = [this.min(), this.max()]
    return max === min ? 0 : Math.min(1, Math.max(0, (value - min) / (max - min)))
  }
  protected text(value: number, index: number) {
    return this.formatValue()?.(value, index) ?? String(value)
  }
  protected tickClasses(tick: number) {
    return cn(sliderTickClassName, this.values().includes(tick) ? sliderTickActiveClassName : sliderTickRestClassName)
  }
  protected markClasses(value: number) {
    return cn(sliderMarkLabelClassName, this.values().includes(value) && sliderMarkLabelActiveClassName)
  }

  private setValues(next: number[], commit: boolean) {
    const values = this.values()
    if (next.length !== values.length || next.some((value, index) => value !== values[index])) this.value.set(next)
    if (commit) this.valueCommit.emit(next)
  }
  private snap(raw: number) {
    const [min, step] = [this.min(), this.stepSize()]
    const stepped = Math.round((raw - min) / step) * step + min
    const decimals = (String(step).split(".")[1] ?? "").length
    return Math.min(this.max(), Math.max(min, Number(stepped.toFixed(decimals))))
  }
  // Moves one thumb, keeps the values in order and at least minStepsBetweenThumbs steps apart, and returns the index the
  // moved value lands on.
  private move(raw: number, index: number, commit: boolean) {
    const next = [...this.values()]
    next[index] = this.snap(raw)
    const sorted = [...next].sort((a, b) => a - b)
    const gap = this.minStepsBetweenThumbs() * this.stepSize()
    if (sorted.slice(1).some((value, at) => value - sorted[at] < gap)) return index
    this.setValues(sorted, commit)
    return sorted.indexOf(next[index])
  }
  private valueAt(event: PointerEvent) {
    const rect = this.root()!.nativeElement.getBoundingClientRect()
    const min = this.min()
    // A slider with no size yet (hidden, or not laid out) keeps the value it has.
    if (!rect.width || !rect.height) return this.values()[this.active] ?? min
    const share = this.axis() === "vertical"
      ? (rect.bottom - (event.clientY - this.grabOffset)) / rect.height
      : (event.clientX - this.grabOffset - rect.left) / rect.width
    const along = this.reversed() ? 1 - share : share
    return min + Math.min(1, Math.max(0, along)) * (this.max() - min)
  }

  protected press(event: PointerEvent) {
    if (this.disabled() || event.button !== 0) return
    const before = [...this.values()]
    this.stopPress?.abort()
    const stopPress = (this.stopPress = new AbortController())
    const { signal } = stopPress
    this.pressing.set(true)
    this.page.addEventListener(
      "pointermove",
      (move) => {
        if (this.disabled()) return
        this.dragging.set(true)
        this.active = this.move(this.valueAt(move), this.active, false)
      },
      { signal },
    )
    const stop = () => {
      stopPress.abort()
      this.stopPress = null
      this.grabOffset = 0
      this.pressing.set(false)
      this.dragging.set(false)
      // A press that leaves the values as they were commits nothing.
      const values = this.values()
      if (values.some((value, index) => value !== before[index])) this.valueCommit.emit(values)
    }
    this.page.addEventListener("pointerup", stop, { signal })
    this.page.addEventListener("pointercancel", stop, { signal })

    const thumbs = this.thumbElements()
    const hit = thumbs.findIndex((thumb) => thumb.nativeElement === event.target)
    if (hit !== -1) {
      const box = thumbs[hit]!.nativeElement.getBoundingClientRect()
      this.grabOffset = this.axis() === "vertical" ? event.clientY - (box.top + box.height / 2) : event.clientX - (box.left + box.width / 2)
      this.active = hit
    } else {
      this.grabOffset = 0
      // The thumb nearest the press moves to it and takes focus.
      const raw = this.valueAt(event)
      const distances = before.map((value) => Math.abs(value - raw))
      this.active = this.move(raw, distances.indexOf(Math.min(...distances)), false)
    }
    event.preventDefault()
    this.thumbElements()[this.active]?.nativeElement.focus()
  }

  protected key(index: number, event: KeyboardEvent) {
    this.keyboard.set(true)
    if (this.disabled()) return
    const values = this.values()
    if (event.key === "Home") this.active = this.move(this.min(), 0, true)
    else if (event.key === "End") this.active = this.move(this.max(), values.length - 1, true)
    else {
      if (!MOVE_KEYS.includes(event.key)) return
      const arrow = event.key.startsWith("Arrow")
      const big = event.shiftKey || !arrow
      // Left goes back on a row read left to right; up goes forward on either axis.
      let back = event.key === "PageDown" || BACK[this.axis()].includes(event.key)
      if (this.axis() === "vertical" ? arrow && this.inverted() : (event.key === "ArrowLeft" || event.key === "ArrowRight") && this.reversed()) back = !back
      this.active = this.move(values[index] + (back ? -1 : 1) * this.stepSize() * (big ? 10 : 1), index, true)
    }
    event.preventDefault()
    this.thumbElements()[this.active]?.nativeElement.focus()
  }

  protected focused(index: number, event: FocusEvent) {
    this.focusedThumb.set(index)
    this.active = index
    // A press moves focus to the nearest thumb; that focus is not a keyboard one.
    this.keyboard.set(!this.pressing() && matchesFocusVisible(event.target as Element))
  }
  protected blurred() {
    this.focusedThumb.set(null)
    this.keyboard.set(false)
  }
}

/** Lines up the names and the values of the inline sliders inside it. */
@Directive({ selector: "[wwSliderGroup]", host: { "data-slot": "slider-group", role: "group" } })
export class SliderGroup extends StyledPart {
  protected readonly base = sliderGroupClassName
}
