import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"
import { tooltipContentClassName } from "@/registry/werewolf/svelte/ui/tooltip"

export { default as Slider } from "./Slider.svelte"
export { default as SliderGroup } from "./SliderGroup.svelte"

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

// Every thumb is named: by aria-label or aria-labelledby on the slider, which each thumb takes, by label, or one name
// per thumb in a range (thumbLabels).
export interface SliderProps extends Omit<HTMLAttributes<HTMLSpanElement>, "class" | "style" | "children" | "dir"> {
  /** The values, one per thumb, with bind:value; leave it out and the slider keeps its own from defaultValue. */
  value?: number[]
  defaultValue?: number[]
  onValueChange?: (value: number[]) => void
  /** Called once a drag or a key press ends, with the values it left. */
  onValueCommit?: (value: number[]) => void
  min?: number
  max?: number
  step?: number
  orientation?: "horizontal" | "vertical"
  disabled?: boolean
  inverted?: boolean
  minStepsBetweenThumbs?: number
  name?: string
  dir?: "ltr" | "rtl"
  "aria-label"?: string
  "aria-labelledby"?: string
  /** One name per thumb in a range, in order: ["Minimum price", "Maximum price"]. */
  thumbLabels?: string[]
  /**
   * default is a smooth track. steps draws a tick at each step, and the thumb lands on those ticks. inline is one
   * row with label and the value printed inside it, for a group of settings (SliderGroup); one value, horizontal.
   */
  variant?: "default" | "steps" | "inline"
  /** The name: the thumb's accessible name when there is no aria-label or aria-labelledby. inline prints it. */
  label?: string
  /** A tick and a label beside the track at each value. Labels are decoration: screen readers read the value. */
  marks?: { value: number; label: string }[]
  showValue?: boolean
  /** Writes a value for the tooltip, the printed value and screen readers (aria-valuetext): (value) => `$${value}`. */
  formatValue?: (value: number, index: number) => string
  class?: ClassValue
  style?: string
}

export interface SliderGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> {
  class?: ClassValue
  children?: Snippet
}
