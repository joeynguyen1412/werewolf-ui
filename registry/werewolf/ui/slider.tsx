"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn, rangeEdgeMargin } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/slider.spec.json. A 4px track in the soft gray fill, like Progress, with an accent
// range up to the thumb. The thumb is a 16px circle on the raised fill with the control border, so it stands out on
// both the track and the range. Disabled turns the range and the thumb to the disabled icon color through bg-current
// (a bg- class can't take an icon token), like Switch's thumb.
const sliderClassName = [
  "relative flex shrink-0 touch-none items-center select-none",
  "data-[orientation=horizontal]:w-full",
  "data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:flex-col",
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
  // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
  "transition-[background-color,border-color] duration-fast ease-standard",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "in-data-disabled:border-transparent in-data-disabled:bg-current in-data-disabled:text-icon-disabled",
].join(" ")

type SliderSize = "sm" | "md" | "lg"
type SliderVariant = "standard" | "selection"

const standardSizes: Record<SliderSize, { root: string; track: string; thumb: string }> = {
  sm: {
    root: "data-[orientation=horizontal]:h-4 data-[orientation=vertical]:w-4",
    track: "data-[orientation=horizontal]:h-0.5 data-[orientation=vertical]:w-0.5",
    thumb: "size-3",
  },
  md: {
    root: "data-[orientation=horizontal]:h-5 data-[orientation=vertical]:w-5",
    track: "data-[orientation=horizontal]:h-1 data-[orientation=vertical]:w-1",
    thumb: "size-4",
  },
  lg: {
    root: "data-[orientation=horizontal]:h-6 data-[orientation=vertical]:w-6",
    track: "data-[orientation=horizontal]:h-1.5 data-[orientation=vertical]:w-1.5",
    thumb: "size-5",
  },
}

const selectionSizes: Record<SliderSize, { frame: string; thumb: string; label: string }> = {
  sm: {
    frame: "h-element-sm data-[orientation=vertical]:w-(--size-element-sm)",
    thumb: "data-[orientation=horizontal]:h-4 data-[orientation=vertical]:w-4",
    label: "text-xs",
  },
  md: {
    frame: "h-element-md data-[orientation=vertical]:w-(--size-element-md)",
    thumb: "data-[orientation=horizontal]:h-5 data-[orientation=vertical]:w-5",
    label: "text-sm",
  },
  lg: {
    frame: "h-element-lg data-[orientation=vertical]:w-(--size-element-lg)",
    thumb: "data-[orientation=horizontal]:h-6 data-[orientation=vertical]:w-6",
    label: "text-md",
  },
}

const selectionTrackClassName = "relative grow rounded-container border border-border bg-background-gray data-[orientation=horizontal]:w-full data-[orientation=horizontal]:overflow-hidden data-[orientation=vertical]:h-full"
const selectionRangeClassName = "absolute rounded-element border border-border bg-background-raised shadow-low data-[orientation=horizontal]:top-1 data-[orientation=horizontal]:bottom-1 data-[orientation=vertical]:left-1 data-[orientation=vertical]:right-1 in-data-disabled:bg-background-disabled"
const selectionThumbClassName = [
  "relative block w-4 shrink-0 rounded-element text-icon-secondary outline-hidden focus-visible:focus-ring",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "after:absolute after:top-1/2 after:left-1/2 after:w-0.5 after:h-3 after:-translate-1/2 after:rounded-full after:bg-current",
  "hover:overlay-hover active:overlay-pressed in-data-disabled:text-icon-disabled",
].join(" ")

const selectionValuesClassName = "relative mt-xs w-full tabular-nums"
const selectionBoundClassName = "absolute top-0 text-text-secondary in-data-disabled:text-text-disabled"
const selectionValueClassName = "absolute top-0 rounded-element bg-accent px-xs font-sans text-text-on-accent in-data-disabled:bg-background-disabled in-data-disabled:text-text-disabled"
const boundClearancePercent = 10
const valueStackThresholdPercent = 15

function valuePercent(value: number, min: number, max: number) {
  return max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0
}

function SelectionValues({ values, min, max, size }: { values: number[]; min: number; max: number; size: SliderSize }) {
  const percents = values.map((value) => valuePercent(value, min, max))
  const stackValues = percents.length === 2 && Math.abs(percents[1] - percents[0]) < valueStackThresholdPercent
  return (
    <div data-slot="slider-values" aria-hidden="true" className={cn(selectionValuesClassName, stackValues ? "h-12" : "h-6")}>
      <span data-slot="slider-bound" hidden={percents.some((percent) => percent < boundClearancePercent)} className={cn(selectionBoundClassName, selectionSizes[size].label, "left-0")}>{min}</span>
      {values.map((value, index) => (
        <span
          key={index}
          data-slot="slider-value"
          className={cn(selectionValueClassName, selectionSizes[size].label, stackValues && index === 1 && "top-6", percents[index] < boundClearancePercent ? "translate-x-0" : percents[index] > 100 - boundClearancePercent ? "-translate-x-full" : "-translate-x-1/2")}
          style={{ left: `${percents[index]}%` }}
        >
          {value}
        </span>
      ))}
      <span data-slot="slider-bound" hidden={percents.some((percent) => percent > 100 - boundClearancePercent)} className={cn(selectionBoundClassName, selectionSizes[size].label, "right-0")}>{max}</span>
    </div>
  )
}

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
    /** standard keeps the compact track; selection draws a raised interval with value labels. */
    variant?: SliderVariant
    size?: SliderSize
  }

function SliderParts({ count, variant, size, thumbLabels, ariaLabel, ariaLabelledby, rangeStyle }: {
  count: number
  variant: SliderVariant
  size: SliderSize
  thumbLabels?: string[]
  ariaLabel?: string
  ariaLabelledby?: string
  rangeStyle?: React.CSSProperties
}) {
  const isSelection = variant === "selection"
  return (
    <>
      <SliderPrimitive.Track data-slot="slider-track" className={isSelection ? cn(selectionTrackClassName, selectionSizes[size].frame) : cn(sliderTrackClassName, standardSizes[size].track)}>
        <SliderPrimitive.Range data-slot="slider-range" className={isSelection ? selectionRangeClassName : sliderRangeClassName} style={rangeStyle} />
      </SliderPrimitive.Track>
      {Array.from({ length: count }, (_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          data-slot="slider-thumb"
          aria-label={thumbLabels?.[i] ?? ariaLabel}
          aria-labelledby={thumbLabels?.[i] ? undefined : ariaLabelledby}
          className={isSelection ? cn(selectionThumbClassName, selectionSizes[size].thumb) : cn(sliderThumbClassName, standardSizes[size].thumb)}
        />
      ))}
    </>
  )
}

function Slider({
  className,
  value,
  defaultValue,
  min = 0,
  max = 100,
  size = "md",
  variant = "standard",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  thumbLabels,
  onValueChange,
  ...props
}: SliderProps) {
  const [uncontrolledValues, setUncontrolledValues] = React.useState(defaultValue ?? [min])
  const values = value ?? uncontrolledValues
  const count = values.length
  const isSelection = variant === "selection"
  const isVertical = props.orientation === "vertical"
  const percents = values.map((current) => valuePercent(current, min, max))
  const rangeStyle: React.CSSProperties | undefined = isSelection && !isVertical && percents.length > 0
    ? {
        marginInlineStart: rangeEdgeMargin(percents.length > 1 ? Math.min(...percents) : 0),
        marginInlineEnd: rangeEdgeMargin(100 - Math.max(...percents)),
      }
    : undefined
  const control = (
    <SliderPrimitive.Root
      data-slot="slider"
      data-variant={variant}
      data-size={size}
      value={values}
      min={min}
      max={max}
      onValueChange={(nextValues) => {
        setUncontrolledValues(nextValues)
        onValueChange?.(nextValues)
      }}
      className={cn(sliderClassName, isSelection ? selectionSizes[size].frame : standardSizes[size].root, !isSelection && className)}
      {...props}
    >
      <SliderParts count={count} variant={variant} size={size} thumbLabels={thumbLabels} ariaLabel={ariaLabel} ariaLabelledby={ariaLabelledby} rangeStyle={rangeStyle} />
    </SliderPrimitive.Root>
  )
  if (!isSelection || isVertical) return control
  return (
    <div data-slot="slider-wrapper" data-disabled={props.disabled ? "" : undefined} className={cn("w-full", className)}>
      {control}
      <SelectionValues values={values} min={min} max={max} size={size} />
    </div>
  )
}

export { Slider, sliderClassName, sliderRangeClassName, sliderThumbClassName, sliderTrackClassName, type SliderProps }
