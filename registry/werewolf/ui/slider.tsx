"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/registry/werewolf/lib/utils"
import { tooltipContentClassName } from "@/registry/werewolf/ui/tooltip"

// Token bindings mirror components/slider.spec.json. A 4px track in the soft gray fill, like Progress, with an accent
// range up to the thumb. The thumb is a 16px circle on the raised fill with the control border, so it stands out on
// both the track and the range. Disabled turns the range and the thumb to the disabled icon color through bg-current
// (a bg- class can't take an icon token), like Switch's thumb.
const sliderClassName = [
  "relative flex shrink-0 touch-none items-center select-none",
  "data-[orientation=horizontal]:h-5 data-[orientation=horizontal]:w-full",
  "data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-5 data-[orientation=vertical]:flex-col",
].join(" ")

const sliderTrackClassName = [
  "relative grow overflow-hidden rounded-full bg-background-gray",
  "data-[orientation=horizontal]:h-1 data-[orientation=horizontal]:w-full",
  "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1",
].join(" ")

const sliderRangeClassName = [
  "absolute rounded-full bg-accent",
  "data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full",
  "in-data-disabled:bg-current in-data-disabled:text-icon-disabled",
].join(" ")

const sliderThumbClassName = [
  "relative block size-4 shrink-0 rounded-full border border-border-control bg-background-raised",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "in-data-disabled:border-transparent in-data-disabled:bg-current in-data-disabled:text-icon-disabled",
].join(" ")

// The value over a thumb while it is dragged or moved with the keyboard. It is Tooltip's surface (inverse fill, 14px
// text, duration-fast fade in), drawn inside the thumb so it follows it with no measuring. spacing-xs (4px) from the
// thumb, like Tooltip's side offset: above a horizontal thumb, to the right of a vertical one. aria-hidden, since screen
// readers already read the thumb's aria-valuenow, or aria-valuetext with formatValue.
const sliderValueClassName = [
  tooltipContentClassName,
  "pointer-events-none absolute whitespace-nowrap tabular-nums",
].join(" ")

const sliderValuePlacement = {
  horizontal: "bottom-full left-1/2 mb-xs -translate-x-1/2",
  vertical: "top-1/2 left-full ml-xs -translate-y-1/2",
} as const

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
    /** Shows the value in a tooltip over the thumb while it is dragged or moved with the keyboard. */
    showValue?: boolean
    /** Writes a value for the tooltip and for screen readers (aria-valuetext): (value) => `$${value}`. */
    formatValue?: (value: number, index: number) => string
  }

type SliderThumbProps = {
  label?: string
  labelledby?: string
  valueText?: string
  /** True with formatValue: screen readers read valueText instead of the bare number. */
  announceValueText: boolean
  orientation: "horizontal" | "vertical"
  showValue: boolean
  dragging: boolean
  /** True from a press on the slider until it is let go, read during the focus the press causes. */
  pressed: React.RefObject<boolean>
}

function SliderThumb({ label, labelledby, valueText, announceValueText, orientation, showValue, dragging, pressed }: SliderThumbProps) {
  const [focused, setFocused] = React.useState(false)
  // True after a keyboard move, or a keyboard focus (focus-visible); a pointer press turns it off.
  const [keyboard, setKeyboard] = React.useState(false)
  const open = showValue && focused && (dragging || keyboard)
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
      {open && valueText !== undefined ? (
        <span data-slot="slider-value" aria-hidden="true" className={cn(sliderValueClassName, sliderValuePlacement[orientation])}>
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
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  thumbLabels,
  showValue = true,
  formatValue,
  onValueChange,
  onPointerDown,
  ...props
}: SliderProps) {
  // The values on screen: the controlled ones, or our copy of the uncontrolled ones, for the tooltip.
  const [uncontrolled, setUncontrolled] = React.useState(() => defaultValue ?? [min])
  const values = value ?? uncontrolled
  // One thumb per value, so a range is two values. Without a value, one thumb at min.
  const count = values.length

  // From a press on the slider until the pointer is let go anywhere.
  const [dragging, setDragging] = React.useState(false)
  const pressed = React.useRef(false)
  React.useEffect(() => {
    if (!dragging) return
    const stop = () => {
      pressed.current = false
      setDragging(false)
    }
    document.addEventListener("pointerup", stop)
    document.addEventListener("pointercancel", stop)
    return () => {
      document.removeEventListener("pointerup", stop)
      document.removeEventListener("pointercancel", stop)
    }
  }, [dragging])

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={value}
      defaultValue={defaultValue}
      min={min}
      max={max}
      className={cn(sliderClassName, className)}
      onValueChange={(next) => {
        if (value === undefined) setUncontrolled(next)
        onValueChange?.(next)
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (props.disabled) return
        pressed.current = true
        setDragging(true)
      }}
      {...props}
    >
      <SliderPrimitive.Track data-slot="slider-track" className={sliderTrackClassName}>
        <SliderPrimitive.Range data-slot="slider-range" className={sliderRangeClassName} />
      </SliderPrimitive.Track>
      {Array.from({ length: count }, (_, i) => {
        const current = values[i]
        return (
          <SliderThumb
            key={i}
            label={thumbLabels?.[i] ?? ariaLabel}
            labelledby={thumbLabels?.[i] ? undefined : ariaLabelledby}
            valueText={current === undefined ? undefined : formatValue ? formatValue(current, i) : String(current)}
            announceValueText={formatValue !== undefined}
            orientation={props.orientation ?? "horizontal"}
            showValue={showValue}
            dragging={dragging}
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
  sliderRangeClassName,
  sliderThumbClassName,
  sliderTrackClassName,
  sliderValueClassName,
  type SliderProps,
}
