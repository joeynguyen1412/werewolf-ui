"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/registry/werewolf/lib/utils"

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
  ...props
}: SliderProps) {
  // One thumb per value, so a range is two values. Without a value, one thumb at min.
  const count = (value ?? defaultValue ?? [min]).length
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={value}
      defaultValue={defaultValue}
      min={min}
      max={max}
      className={cn(sliderClassName, className)}
      {...props}
    >
      <SliderPrimitive.Track data-slot="slider-track" className={sliderTrackClassName}>
        <SliderPrimitive.Range data-slot="slider-range" className={sliderRangeClassName} />
      </SliderPrimitive.Track>
      {Array.from({ length: count }, (_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          data-slot="slider-thumb"
          aria-label={thumbLabels?.[i] ?? ariaLabel}
          aria-labelledby={thumbLabels?.[i] ? undefined : ariaLabelledby}
          className={sliderThumbClassName}
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider, sliderClassName, sliderRangeClassName, sliderThumbClassName, sliderTrackClassName, type SliderProps }
