"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/progress.spec.json. A track in the soft gray fill with an accent fill as long as
// the share of the work that is done. Not the sunken fill for the track: on the dark page it barely shows, and the
// track has to show where 100% is.
const progressCva = cva("relative w-full shrink-0 overflow-hidden rounded-full bg-background-gray", {
  variants: {
    // Thickness of the track.
    size: {
      sm: "h-1",
      md: "h-2",
    },
  },
  defaultVariants: {
    size: "md",
  },
})

const progressVariants = (...args: Parameters<typeof progressCva>) => cn(progressCva(...args))

// The fill is as wide as the track and slides in from the start edge, by the part of the track still empty
// (--progress-empty), so it moves on the compositor and its rounded end keeps its shape. It moves only when the user
// allows motion. With no value it is a third of the track in the middle, because a third at the start would look like
// 33%; it pulses, and holds still under prefers-reduced-motion.
const progressIndicatorClassName = [
  "h-full w-full rounded-full bg-accent",
  "-translate-x-(--progress-empty) rtl:translate-x-(--progress-empty)",
  "motion-safe:transition-[translate] duration-medium ease-standard",
  "data-[state=indeterminate]:mx-auto data-[state=indeterminate]:w-1/3 data-[state=indeterminate]:motion-safe:animate-pulse",
].join(" ")

// With a label or the value: the label row above the track.
const progressWrapperClassName = "flex w-full flex-col gap-xs"
const progressHeaderClassName = "flex items-baseline gap-sm"
const progressLabelClassName = "font-sans text-sm font-medium text-text-primary"
// Tabular figures, so the text doesn't shift as the number changes.
const progressValueClassName = "ms-auto font-sans text-sm text-text-secondary tabular-nums"

// A progress bar is always named: by the visible label, or by aria-label or aria-labelledby when the name is shown
// elsewhere.
type ProgressName =
  | {
      /** The visible name above the track: what is in progress, "Uploading report.pdf". */
      label: React.ReactNode
    }
  | {
      label?: undefined
      "aria-label": string
    }
  | {
      label?: undefined
      "aria-labelledby": string
    }

type ProgressProps = Omit<React.ComponentProps<"div">, "children" | "role"> &
  VariantProps<typeof progressCva> &
  ProgressName & {
    /** How much is done, from 0 to max. null or no value: the amount is unknown (indeterminate). */
    value?: number | null
    max?: number
    /** Shows the percentage at the end of the label row. Screen readers get it either way. */
    showValue?: boolean
  }

function Progress({ className, size = "md", value, max = 100, label, showValue = false, ...props }: ProgressProps) {
  const labelId = React.useId()
  const known = typeof value === "number" && Number.isFinite(value) && max > 0
  const percent = known ? Math.round((Math.min(Math.max(value, 0), max) / max) * 100) : undefined
  const state = percent === undefined ? "indeterminate" : percent === 100 ? "complete" : "loading"
  const valueText = percent === undefined ? undefined : `${percent}%`

  const track = (
    <div
      role="progressbar"
      data-slot="progress"
      data-size={size}
      data-state={state}
      aria-labelledby={label ? labelId : undefined}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={known ? Math.min(Math.max(value, 0), max) : undefined}
      aria-valuetext={valueText}
      className={cn(progressVariants({ size }), !label && !showValue && className)}
      {...props}
    >
      <div
        data-slot="progress-indicator"
        data-state={state}
        className={progressIndicatorClassName}
        style={
          percent === undefined
            ? undefined
            : ({
                "--progress-empty": `${100 - percent}%`,
              } as React.CSSProperties)
        }
      />
    </div>
  )
  if (!label && !showValue) return track
  return (
    <div data-slot="progress-wrapper" className={cn(progressWrapperClassName, className)}>
      <div data-slot="progress-header" className={progressHeaderClassName}>
        {label && (
          <span data-slot="progress-label" id={labelId} className={progressLabelClassName}>
            {label}
          </span>
        )}
        {/* Screen readers read aria-valuetext on the bar, so the visible number is not read twice. */}
        {showValue && valueText && (
          <span data-slot="progress-value" aria-hidden="true" className={progressValueClassName}>
            {valueText}
          </span>
        )}
      </div>
      {track}
    </div>
  )
}

export {
  Progress,
  progressVariants,
  progressIndicatorClassName,
  progressWrapperClassName,
  progressHeaderClassName,
  progressLabelClassName,
  progressValueClassName,
  type ProgressProps,
}
