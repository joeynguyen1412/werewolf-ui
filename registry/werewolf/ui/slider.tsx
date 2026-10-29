"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/registry/werewolf/lib/utils"
import { tooltipContentClassName } from "@/registry/werewolf/ui/tooltip"

// Token bindings mirror components/slider.spec.json. A split track: a 12px bar that parts around each thumb. The part
// before the thumb (the range) is the accent fill, the part after it the soft gray fill, and each ends in a small stop
// dot at the track's end. The thumb is a 4px by 32px accent handle centered on the track, with a gap on each side.
// Disabled turns the range, the handle and the dots to the disabled icon color through bg-current (a bg- class can't
// take an icon token), like Switch's thumb.
//
// Geometry: the primitive measures the thumb (4px along the track) and keeps its center spacing-2xs from each end, so a
// thumb at p (0 to 1) has its center at spacing-2xs + p * (100% - 2 * spacing-2xs). Each segment stops --slider-gap from
// that center: spacing-2xs + spacing-xs at rest (a 4px gap beside the 4px handle), spacing-sm while pressed, so the track
// opens up around the handle as it thins. The root holds the two thumb centers as --slider-start and --slider-end, from
// the fractions it sets inline, and each segment sizes itself from them.
const sliderClassName = [
  "group/slider relative flex shrink-0 touch-none items-center select-none",
  "data-[orientation=horizontal]:h-8 data-[orientation=horizontal]:w-full",
  "data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-8 data-[orientation=vertical]:flex-col",
  "[--slider-gap:calc(var(--spacing-2xs)_+_var(--spacing-xs))] data-pressing:[--slider-gap:var(--spacing-sm)]",
  "[--slider-start:calc(var(--spacing-2xs)_+_(100%_-_2_*_var(--spacing-2xs))_*_var(--slider-low,0))]",
  "[--slider-end:calc(var(--spacing-2xs)_+_(100%_-_2_*_var(--spacing-2xs))_*_var(--slider-high,0))]",
  // A press or a key step glides the thumb to the new value; a drag follows the pointer with no lag. These sit on the
  // root so they outrank the parts' own transitions, and the segments, the dots and the handle move together.
  "[&>span:has(>[role=slider])]:motion-safe:transition-[left,right,bottom] [&>span:has(>[role=slider])]:duration-medium [&>span:has(>[role=slider])]:ease-standard",
  "data-dragging:[&>span:has(>[role=slider])]:transition-none data-dragging:[&>[data-slot=slider-track]]:transition-none data-dragging:[&>[data-slot=slider-range]]:transition-none",
].join(" ")

// One segment of the track, fully round at both ends.
const sliderSegmentClassName = [
  "pointer-events-none absolute overflow-hidden rounded-full",
  "group-data-[orientation=horizontal]/slider:top-1/2 group-data-[orientation=horizontal]/slider:h-3 group-data-[orientation=horizontal]/slider:-translate-y-1/2",
  "group-data-[orientation=vertical]/slider:left-1/2 group-data-[orientation=vertical]/slider:w-3 group-data-[orientation=vertical]/slider:-translate-x-1/2",
  "motion-safe:transition-[inset-inline-start,width,bottom,height] duration-medium ease-standard",
].join(" ")

const sliderTrackClassName = [
  sliderSegmentClassName,
  "bg-background-gray",
].join(" ")

const sliderRangeClassName = [
  sliderSegmentClassName,
  "bg-accent in-data-disabled:bg-current in-data-disabled:text-icon-disabled",
].join(" ")

// Each segment's place along the track. before: from the track's start to the first thumb of a range. range: from the
// start (or the first thumb) to the last thumb. after: from the last thumb to the track's end.
const segmentClassName = {
  horizontal: {
    before:
      "start-0 w-[max(0px,calc(var(--slider-start)_-_var(--slider-gap)))]",
    single: "start-0 w-[max(0px,calc(var(--slider-end)_-_var(--slider-gap)))]",
    range:
      "start-[calc(var(--slider-start)_+_var(--slider-gap))] w-[max(0px,calc(var(--slider-end)_-_var(--slider-start)_-_2_*_var(--slider-gap)))]",
    after:
      "start-[calc(var(--slider-end)_+_var(--slider-gap))] w-[max(0px,calc(100%_-_var(--slider-end)_-_var(--slider-gap)))]",
  },
  vertical: {
    before:
      "bottom-0 h-[max(0px,calc(var(--slider-start)_-_var(--slider-gap)))]",
    single: "bottom-0 h-[max(0px,calc(var(--slider-end)_-_var(--slider-gap)))]",
    range:
      "bottom-[calc(var(--slider-start)_+_var(--slider-gap))] h-[max(0px,calc(var(--slider-end)_-_var(--slider-start)_-_2_*_var(--slider-gap)))]",
    after:
      "bottom-[calc(var(--slider-end)_+_var(--slider-gap))] h-[max(0px,calc(100%_-_var(--slider-end)_-_var(--slider-gap)))]",
  },
} as const

// The stop dot at the track's end, inside the segment that reaches it, so it is clipped away once a handle gets close.
const sliderStopClassName = [
  "absolute size-1 rounded-full bg-accent in-data-disabled:bg-current in-data-disabled:text-icon-disabled",
  "group-data-[orientation=horizontal]/slider:top-1/2 group-data-[orientation=horizontal]/slider:-translate-y-1/2",
  "group-data-[orientation=vertical]/slider:left-1/2 group-data-[orientation=vertical]/slider:-translate-x-1/2",
].join(" ")

const stopPlacement = {
  horizontal: { start: "start-xs", end: "end-xs" },
  vertical: { start: "bottom-xs", end: "top-xs" },
} as const

// The thumb is the handle's box: 4px along the track and 32px across, centered on the track. The handle itself is its
// ::after, so it can thin to 2px while pressed and grow on hover without changing the box the primitive measures.
const sliderThumbClassName = [
  "relative block shrink-0 rounded-full outline-hidden",
  "data-[orientation=horizontal]:h-8 data-[orientation=horizontal]:w-1",
  "data-[orientation=vertical]:h-1 data-[orientation=vertical]:w-8",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // The handle.
  "after:absolute after:top-1/2 after:left-1/2 after:-translate-1/2 after:rounded-full after:bg-accent",
  "motion-safe:after:transition-[width,height] after:duration-fast after:ease-standard",
  "data-[orientation=horizontal]:after:h-8 data-[orientation=horizontal]:after:w-1",
  "data-[orientation=vertical]:after:h-1 data-[orientation=vertical]:after:w-8",
  "group-hover/slider:data-[orientation=horizontal]:after:h-9 group-hover/slider:data-[orientation=vertical]:after:w-9",
  "group-data-pressing/slider:data-[orientation=horizontal]:after:w-0.5 group-data-pressing/slider:data-[orientation=vertical]:after:h-0.5",
  "focus-visible:focus-ring",
  "in-data-disabled:after:bg-current in-data-disabled:text-icon-disabled",
].join(" ")

// The value over a thumb while it is dragged or moved with the keyboard. It is Tooltip's surface (inverse fill, 14px
// text, duration-fast fade in), drawn inside the thumb so it follows it with no measuring. spacing-xs (4px) from the
// handle, like Tooltip's side offset: above a horizontal thumb, to the right of a vertical one. aria-hidden, since screen
// readers already read the thumb's aria-valuenow, or aria-valuetext with formatValue.
const sliderValueClassName = [
  tooltipContentClassName,
  "pointer-events-none absolute whitespace-nowrap tabular-nums",
].join(" ")

const sliderValuePlacement = {
  horizontal: "bottom-full left-1/2 mb-xs -translate-x-1/2",
  vertical: "top-1/2 left-full ml-xs -translate-y-1/2",
} as const

const sliderReadoutClassName =
  "shrink-0 font-sans text-sm text-text-secondary tabular-nums"

const sliderStepClassName = [
  "pointer-events-none absolute size-1 rounded-full bg-accent",
  "in-data-disabled:bg-current in-data-disabled:text-icon-disabled",
  "group-data-[orientation=horizontal]/slider:top-1/2 group-data-[orientation=horizontal]/slider:-translate-y-1/2",
  "group-data-[orientation=vertical]/slider:left-1/2 group-data-[orientation=vertical]/slider:-translate-x-1/2",
].join(" ")

// Every thumb is named: by aria-label or aria-labelledby on the slider, which each thumb takes, or one name per thumb
// in a range (thumbLabels).
type SliderName =
  | {
      "aria-label": string
    }
  | {
      "aria-labelledby": string
    }

type SliderProps = React.ComponentProps<typeof SliderPrimitive.Root> &
  SliderName & {
    /** One name per thumb in a range, in order: ["Minimum price", "Maximum price"]. */
    thumbLabels?: string[]
    /** default is a smooth track. steps draws a stop at each step, and the thumb lands on those stops. */
    variant?: "default" | "steps"
    showValue?: boolean
    /** Writes a value for the tooltip, the printed value and screen readers (aria-valuetext): (value) => `$${value}`. */
    formatValue?: (value: number, index: number) => string
  }

type SliderThumbProps = {
  label?: string
  labelledby?: string
  valueText?: string
  /** True with formatValue: screen readers read valueText instead of the bare number. */
  announceValueText: boolean
  orientation: "horizontal" | "vertical"
  pressing: boolean
  /** True from a press on the slider until it is let go, read during the focus the press causes. */
  pressed: React.RefObject<boolean>
}

function SliderThumb({
  label,
  labelledby,
  valueText,
  announceValueText,
  orientation,
  pressing,
  pressed,
}: SliderThumbProps) {
  const [focused, setFocused] = React.useState(false)
  // True after a keyboard move, or a keyboard focus (focus-visible); a pointer press turns it off.
  const [keyboard, setKeyboard] = React.useState(false)
  const open = focused && (pressing || keyboard)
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
        setKeyboard(
          !pressed.current && matchesFocusVisible(event.currentTarget),
        )
      }}
      onBlur={() => {
        setFocused(false)
        setKeyboard(false)
      }}
      onKeyDown={() => setKeyboard(true)}
      onPointerDown={() => setKeyboard(false)}
    >
      {open && valueText !== undefined ? (
        <span
          data-slot="slider-value"
          aria-hidden="true"
          className={cn(
            sliderValueClassName,
            sliderValuePlacement[orientation],
          )}
        >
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

function stepNotches(min: number, max: number, step: number) {
  if (!(step > 0) || !(max > min)) return []
  const count = Math.round((max - min) / step)
  if (count < 1 || count > 20) return []
  return Array.from({ length: count + 1 }, (_, i) =>
    i === count ? max : min + i * step,
  )
}

function Slider({
  className,
  value,
  defaultValue,
  min = 0,
  max = 100,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  thumbLabels,
  variant = "default",
  showValue = false,
  formatValue,
  step,
  onValueChange,
  onPointerDown,
  style,
  ...props
}: SliderProps) {
  // The values on screen: the controlled ones, or our copy of the uncontrolled ones, for the track and the tooltip.
  const [uncontrolled, setUncontrolled] = React.useState(
    () => defaultValue ?? [min],
  )
  const values = value ?? uncontrolled
  // One thumb per value, so a range is two values. Without a value, one thumb at min.
  const count = values.length
  const orientation = props.orientation ?? "horizontal"
  const resolvedStep =
    step ?? (variant === "steps" && max > min ? (max - min) / 4 : undefined)
  const notches =
    variant === "steps" ? stepNotches(min, max, resolvedStep ?? 1) : []

  // pressing: from a press on the slider until the pointer is let go anywhere. dragging: the pointer has moved since,
  // so everything follows it with no transition.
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

  const fraction = (v: number) =>
    max === min ? 0 : Math.min(1, Math.max(0, (v - min) / (max - min)))
  const range = count > 1
  const low = range ? fraction(Math.min(...values)) : 0
  const high = count > 0 ? fraction(Math.max(...values)) : 0
  const segment = segmentClassName[orientation]

  const control = (
    <SliderPrimitive.Root
      data-slot="slider"
      data-pressing={pressing ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      value={value}
      defaultValue={defaultValue}
      min={min}
      max={max}
      step={resolvedStep}
      className={cn(sliderClassName, showValue ? "min-w-0 flex-1" : className)}
      style={{
        ...style,
        ["--slider-low" as string]: low,
        ["--slider-high" as string]: high,
      }}
      onValueChange={(next) => {
        if (value === undefined) setUncontrolled(next)
        onValueChange?.(next)
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (props.disabled) return
        pressed.current = true
        setPressing(true)
      }}
      {...props}
    >
      {range ? (
        <span
          data-slot="slider-track"
          aria-hidden="true"
          className={cn(sliderTrackClassName, segment.before)}
        >
          {notches.length === 0 ? (
            <span
              data-slot="slider-stop"
              className={cn(
                sliderStopClassName,
                stopPlacement[orientation].start,
              )}
            />
          ) : null}
        </span>
      ) : null}
      <span
        data-slot="slider-range"
        aria-hidden="true"
        className={cn(
          sliderRangeClassName,
          range ? segment.range : segment.single,
        )}
      />
      <span
        data-slot="slider-track"
        aria-hidden="true"
        className={cn(sliderTrackClassName, segment.after)}
      >
        {notches.length === 0 ? (
          <span
            data-slot="slider-stop"
            className={cn(sliderStopClassName, stopPlacement[orientation].end)}
          />
        ) : null}
      </span>
      {notches.map((stop, index) => (
        <span
          key={index}
          data-slot="slider-step"
          aria-hidden="true"
          className={sliderStepClassName}
          style={{
            insetInlineStart:
              orientation === "horizontal"
                ? `calc((100% - 2 * var(--spacing-2xs)) * ${fraction(stop)})`
                : undefined,
            bottom:
              orientation === "vertical"
                ? `calc((100% - 2 * var(--spacing-2xs)) * ${fraction(stop)})`
                : undefined,
          }}
        />
      ))}
      {Array.from({ length: count }, (_, i) => {
        const current = values[i]
        return (
          <SliderThumb
            key={i}
            label={thumbLabels?.[i] ?? ariaLabel}
            labelledby={thumbLabels?.[i] ? undefined : ariaLabelledby}
            valueText={
              current === undefined
                ? undefined
                : formatValue
                  ? formatValue(current, i)
                  : String(current)
            }
            announceValueText={formatValue !== undefined}
            orientation={orientation}
            pressing={pressing}
            pressed={pressed}
          />
        )
      })}
    </SliderPrimitive.Root>
  )
  if (!showValue) return control
  const readout = values
    .map((current, index) =>
      current === undefined
        ? undefined
        : formatValue
          ? formatValue(current, index)
          : String(current),
    )
    .filter((text) => text !== undefined)
    .join(", ")
  return (
    <div
      data-slot="slider-field"
      className={cn(
        "flex w-full gap-sm",
        orientation === "vertical"
          ? "h-full min-h-0 flex-col items-center"
          : "items-center",
        className,
      )}
    >
      {control}
      <span
        data-slot="slider-readout"
        aria-hidden="true"
        className={sliderReadoutClassName}
      >
        {readout}
      </span>
    </div>
  )
}

export {
  Slider,
  sliderClassName,
  sliderRangeClassName,
  sliderStopClassName,
  sliderThumbClassName,
  sliderTrackClassName,
  sliderValueClassName,
  type SliderProps,
}
