"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/registry/werewolf/lib/utils"
import { tooltipContentClassName } from "@/registry/werewolf/ui/tooltip"

// Token bindings mirror components/slider.spec.json. The slider is one bar, as tall as a large control
// (size-element-lg), in the soft gray fill with radius-element. The range is a solid accent bar that sits inside it,
// spacing-xs from every edge, with shadow-low, so it reads as a raised piece laid in the bar. Its corners are concentric
// with the bar's: radius-element minus the spacing-xs gap (DESIGN.md 8), which is radius-inner with the default seed
// and stays right with every other radius preset. A label and the value can sit in the bar; where the range passes
// under them they turn to text-on-accent. While a thumb is dragged or moved with the keyboard, a tooltip shows its value.
//
// Geometry: the thumbs are 24px wide (w-6), so the primitive keeps their centers 12px (spacing-md) from each end. The
// track is the box those centers move in, inset spacing-md across and spacing-xs along. The range draws spacing-sm
// past each thumb center (-mx-sm), which puts its ends spacing-xs from the bar's edges at min and max.
const sliderClassName = [
  "group/slider relative flex shrink-0 touch-none items-center select-none",
  "h-element-lg w-full min-w-40 rounded-element bg-background-gray",
  "data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-element-lg data-[orientation=vertical]:min-w-0 data-[orientation=vertical]:flex-col",
  // The ring goes around the whole bar while a thumb has keyboard focus.
  "outline-hidden has-focus-visible:focus-ring",
  // A press or a key step glides the thumbs to the new value; a drag follows the pointer with no lag.
  "[&>span:has(>[role=slider])]:motion-safe:transition-[left,bottom] [&>span:has(>[role=slider])]:duration-medium [&>span:has(>[role=slider])]:ease-standard",
  // While dragging nothing glides, so the range, the text over it and the thumbs move together under the pointer.
  // These sit on the root so they outrank the parts' own transitions.
  "data-dragging:[&>span:has(>[role=slider])]:transition-none",
  "data-dragging:[&_[data-slot=slider-range]]:transition-[box-shadow]",
  "data-dragging:[&_[data-slot=slider-label-layer]]:transition-none",
].join(" ")

const sliderTrackClassName = [
  "absolute",
  "data-[orientation=horizontal]:inset-x-md data-[orientation=horizontal]:inset-y-xs",
  "data-[orientation=vertical]:inset-x-xs data-[orientation=vertical]:inset-y-md",
].join(" ")

const sliderRangeClassName = [
  "absolute rounded-[max(calc(var(--radius-element)_-_var(--spacing-xs)),0px)] bg-accent shadow-low",
  "data-[orientation=horizontal]:h-full data-[orientation=horizontal]:-mx-sm",
  "data-[orientation=vertical]:w-full data-[orientation=vertical]:-my-sm",
  "motion-safe:transition-[left,right,top,bottom,box-shadow] duration-medium ease-standard",
  "in-data-pressing:shadow-med",
  "in-data-disabled:bg-background-disabled in-data-disabled:shadow-none",
].join(" ")

// The thumb is a 24px strip across the bar with a short, rounded grip at its center, in the secondary icon color so it
// reads softer than the range. The whole bar takes presses, so the
// strip needs no hit area of its own. Its focus ring is drawn on the bar.
const sliderThumbClassName = [
  "relative flex shrink-0 items-center justify-center outline-hidden",
  "data-[orientation=horizontal]:h-element-lg data-[orientation=horizontal]:w-6",
  "data-[orientation=vertical]:h-6 data-[orientation=vertical]:w-element-lg",
].join(" ")

const sliderGripClassName = [
  "rounded-full bg-current text-icon-secondary",
  "motion-safe:transition-[width,height] duration-fast ease-standard",
  // Orientation is read on this slider's own root (the named group), never on any ancestor: a page container can carry
  // data-orientation too, and a vertical grip would then grow along the wrong axis.
  "group-data-[orientation=horizontal]/slider:h-3 group-data-[orientation=horizontal]/slider:w-1",
  "group-data-[orientation=vertical]/slider:h-1 group-data-[orientation=vertical]/slider:w-3",
  "group-hover/slider:group-data-[orientation=horizontal]/slider:h-4 group-hover/slider:group-data-[orientation=vertical]/slider:w-4",
  "group-data-pressing/slider:group-data-[orientation=horizontal]/slider:h-5 group-data-pressing/slider:group-data-[orientation=vertical]/slider:w-5",
  "in-data-disabled:hidden",
].join(" ")

// The label and the value in the bar. The layer is drawn twice: under the range in the label colors, and over it in
// text-on-accent, cut to the range's box with clip-path, so text the range passes under changes color exactly at its
// edge. Horizontal only: a vertical bar has no room for text.
const sliderLabelLayerClassName = [
  // spacing-xl at each end keeps the text clear of a grip parked at min or max (its center sits spacing-md in).
  "pointer-events-none absolute inset-0 flex items-center justify-between gap-sm px-xl whitespace-nowrap",
].join(" ")

const sliderLabelClassName = "min-w-0 truncate text-sm text-text-secondary in-data-disabled:text-text-disabled"

const sliderValueClassName = "shrink-0 font-mono text-xs tabular-nums text-text-primary in-data-disabled:text-text-disabled"

const sliderLabelLayerOnRangeClassName = [
  sliderLabelLayerClassName,
  "motion-safe:transition-[clip-path] duration-medium ease-standard",
].join(" ")

// The same label and value over the range: text-on-accent, the only text color on an accent fill.
const sliderLabelOnRangeClassName = "min-w-0 truncate text-sm text-text-on-accent in-data-disabled:text-text-disabled"

const sliderValueOnRangeClassName = "shrink-0 font-mono text-xs tabular-nums text-text-on-accent in-data-disabled:text-text-disabled"

// Every thumb is named: by aria-label or aria-labelledby on the slider, which each thumb takes, by the label shown in
// the bar, or one name per thumb in a range (thumbLabels).
type SliderName =
  | {
      "aria-label": string
      label?: React.ReactNode
    }
  | {
      "aria-labelledby": string
      label?: React.ReactNode
    }
  | {
      label: React.ReactNode
    }

type AriaNames = {
  "aria-label": string | undefined
  "aria-labelledby": string | undefined
}

type SliderProps = Omit<React.ComponentProps<typeof SliderPrimitive.Root>, keyof AriaNames> &
  SliderName & {
    /** One name per thumb in a range, in order: ["Minimum price", "Maximum price"]. */
    thumbLabels?: string[]
    /** Shows the value at the end of the bar. Horizontal only. */
    showValue?: boolean
    /** Shows the value in a tooltip over the thumb while it is dragged or moved with the keyboard. */
    showTooltip?: boolean
    /** Writes a value for the bar, the tooltip and screen readers (aria-valuetext): (value) => `$${value}`. */
    formatValue?: (value: number, index: number) => string
  }

// The tooltip over a thumb: Tooltip's surface (inverse fill, 14px text, duration-fast fade in), drawn inside the thumb
// so it follows it with no measuring. spacing-xs from the bar, like Tooltip's side offset: above a horizontal bar, to
// the right of a vertical one. aria-hidden, since screen readers already read aria-valuenow or aria-valuetext.
const sliderTooltipClassName = [
  tooltipContentClassName,
  "pointer-events-none absolute whitespace-nowrap tabular-nums",
].join(" ")

const sliderTooltipPlacement = {
  horizontal: "bottom-full left-1/2 mb-xs -translate-x-1/2",
  vertical: "top-1/2 left-full ml-xs -translate-y-1/2",
} as const

type SliderThumbProps = {
  label?: string
  labelledby?: string
  valueText?: string
  /** True with formatValue: screen readers read valueText instead of the bare number. */
  announceValueText: boolean
  orientation: "horizontal" | "vertical"
  showTooltip: boolean
  pressing: boolean
  /** True from a press on the slider until it is let go, read during the focus the press causes. */
  pressed: React.RefObject<boolean>
}

function SliderThumb({ label, labelledby, valueText, announceValueText, orientation, showTooltip, pressing, pressed }: SliderThumbProps) {
  const [focused, setFocused] = React.useState(false)
  // True after a keyboard move, or a keyboard focus (focus-visible); a pointer press turns it off.
  const [keyboard, setKeyboard] = React.useState(false)
  const open = showTooltip && focused && (pressing || keyboard)
  return (
    <SliderPrimitive.Thumb
      data-slot="slider-thumb"
      aria-label={label}
      aria-labelledby={labelledby}
      aria-valuetext={announceValueText ? valueText : undefined}
      className={sliderThumbClassName}
      onFocus={(event) => {
        setFocused(true)
        // A press moves focus to the nearest thumb; that focus is not a keyboard one.
        setKeyboard(!pressed.current && matchesFocusVisible(event.currentTarget))
      }}
      onBlur={() => {
        setFocused(false)
        setKeyboard(false)
      }}
      onKeyDown={() => setKeyboard(true)}
      onPointerDown={() => setKeyboard(false)}
    >
      <span data-slot="slider-grip" className={sliderGripClassName} />
      {open && valueText !== undefined ? (
        <span data-slot="slider-tooltip" aria-hidden="true" className={cn(sliderTooltipClassName, sliderTooltipPlacement[orientation])}>
          {valueText}
        </span>
      ) : null}
    </SliderPrimitive.Thumb>
  )
}

function matchesFocusVisible(element: Element) {
  try {
    return element.matches(":focus-visible")
  } catch {
    return false
  }
}

function Slider({
  className,
  value,
  defaultValue,
  min = 0,
  max = 100,
  orientation = "horizontal",
  label,
  thumbLabels,
  showValue = true,
  showTooltip = true,
  formatValue,
  onValueChange,
  onPointerDown,
  ...props
}: SliderProps) {
  const {
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    ...rootProps
  } = props as typeof props & AriaNames
  const labelId = React.useId()

  // The values on screen: the controlled ones, or our copy of the uncontrolled ones, for the text in the bar.
  const [uncontrolled, setUncontrolled] = React.useState(() => defaultValue ?? [min])
  const values = value ?? uncontrolled
  // One thumb per value, so a range is two values. Without a value, one thumb at min.
  const count = values.length

  // pressing: from a press on the slider until the pointer is let go anywhere. dragging: the pointer has moved since,
  // so the thumbs follow it with no transition.
  const [pressing, setPressing] = React.useState(false)
  const [dragging, setDragging] = React.useState(false)
  const pressed = React.useRef(false)
  React.useEffect(() => {
    if (!pressing) return
    const move = () => setDragging(true)
    const stop = () => {
      pressed.current = false
      setPressing(false)
      setDragging(false)
    }
    document.addEventListener("pointermove", move)
    document.addEventListener("pointerup", stop)
    document.addEventListener("pointercancel", stop)
    return () => {
      document.removeEventListener("pointermove", move)
      document.removeEventListener("pointerup", stop)
      document.removeEventListener("pointercancel", stop)
    }
  }, [pressing])

  const text = (current: number, i: number) => (formatValue ? formatValue(current, i) : String(current))
  const valueText = values.map(text).join(" – ")
  const horizontal = orientation === "horizontal"
  const showText = horizontal && (label !== undefined || (showValue && count > 0))
  const percent = (v: number) => (max === min ? 0 : ((v - min) / (max - min)) * 100)
  const start = count > 1 ? percent(Math.min(...values)) : 0
  const end = count > 0 ? percent(Math.max(...values)) : 0

  const layer = (onRange: boolean) => (
    <span
      data-slot="slider-label-layer"
      data-on-range={onRange || undefined}
      aria-hidden={onRange || undefined}
      className={onRange ? sliderLabelLayerOnRangeClassName : sliderLabelLayerClassName}
      // The range's box in the bar's own coordinates: inset(top right bottom left). A thumb center at p% sits 12px +
      // p% of (width - 24px) from the start; the range reaches 8px past it, so its edges are 4px + p% of (width - 24px).
      style={{
        clipPath: onRange
          ? `inset(var(--spacing-xs) calc(100% - var(--spacing-md) - var(--spacing-sm) - (100% - 2 * var(--spacing-md)) * ${end / 100}) var(--spacing-xs) calc(var(--spacing-md) - var(--spacing-sm) + (100% - 2 * var(--spacing-md)) * ${start / 100}) round max(calc(var(--radius-element) - var(--spacing-xs)), 0px))`
          : undefined,
      }}
    >
      {label !== undefined ? (
        <span data-slot="slider-label" id={onRange ? undefined : labelId} className={onRange ? sliderLabelOnRangeClassName : sliderLabelClassName}>
          {label}
        </span>
      ) : (
        <span />
      )}
      {showValue && count > 0 ? (
        <span data-slot="slider-value" aria-hidden="true" className={onRange ? sliderValueOnRangeClassName : sliderValueClassName}>
          {valueText}
        </span>
      ) : null}
    </span>
  )

  // A label in the bar names the thumbs when nothing else does.
  const labelledby = ariaLabelledby ?? (ariaLabel === undefined && label !== undefined && horizontal ? labelId : undefined)

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      data-pressing={pressing ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      value={value}
      defaultValue={defaultValue}
      min={min}
      max={max}
      orientation={orientation}
      className={cn(sliderClassName, className)}
      onValueChange={(next) => {
        if (value === undefined) setUncontrolled(next)
        onValueChange?.(next)
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (rootProps.disabled) return
        pressed.current = true
        setPressing(true)
      }}
      {...rootProps}
    >
      {showText ? layer(false) : null}
      <SliderPrimitive.Track data-slot="slider-track" className={sliderTrackClassName}>
        <SliderPrimitive.Range data-slot="slider-range" className={sliderRangeClassName} />
      </SliderPrimitive.Track>
      {showText ? layer(true) : null}
      {Array.from({ length: count }, (_, i) => {
        const current = values[i]
        const name = thumbLabels?.[i]
        return (
          <SliderThumb
            key={i}
            label={name ?? ariaLabel}
            labelledby={name ? undefined : labelledby}
            valueText={current === undefined ? undefined : text(current, i)}
            announceValueText={formatValue !== undefined}
            orientation={orientation}
            showTooltip={showTooltip}
            pressing={pressing}
            pressed={pressed}
          />
        )
      })}
    </SliderPrimitive.Root>
  )
}

export {
  Slider,
  sliderClassName,
  sliderGripClassName,
  sliderLabelClassName,
  sliderLabelLayerClassName,
  sliderLabelLayerOnRangeClassName,
  sliderLabelOnRangeClassName,
  sliderRangeClassName,
  sliderThumbClassName,
  sliderTooltipClassName,
  sliderTrackClassName,
  sliderValueClassName,
  sliderValueOnRangeClassName,
  type SliderProps,
}
