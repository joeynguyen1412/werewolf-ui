"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// The bar is 12px at both steps. size only changes a circle or half circle.
const progressCva = cva("relative h-3 w-full shrink-0", {
  variants: {
    size: {
      sm: "",
      md: "",
    },
  },
  defaultVariants: {
    size: "md",
  },
})

const progressVariants = (...args: Parameters<typeof progressCva>) =>
  cn(progressCva(...args))

// Two separate pills. The accent is the part that is done. The rest is the hatched empty track with a 1px border, and it starts spacing-xs (4px)
// after the accent, so the tracks do not touch. Each end stays round because the pill is the segment, not a mask.
const progressIndicatorClassName = [
  "absolute inset-y-0 rounded-full bg-accent",
  "motion-safe:transition-[width,inset-inline-start] duration-medium ease-standard",
  "data-[state=indeterminate]:motion-safe:animate-pulse",
].join(" ")

const progressTrackClassName = [
  "hatch absolute inset-y-0 rounded-full border border-border bg-background-raised",
  "motion-safe:transition-[width,inset-inline-start] duration-medium ease-standard",
].join(" ")

const barFillClassName = "start-0 w-(--progress)"
const barFullClassName = "start-0 w-full"
const barRestClassName =
  "start-[calc(var(--progress)_+_var(--spacing-xs))] w-[max(0px,calc(100%_-_var(--progress)_-_var(--spacing-xs)))]"
const barIdleFillClassName = "start-[calc(100%_/_3)] w-[calc(100%_/_3)]"
const barIdleStartClassName = "start-0 w-[calc(100%_/_3_-_var(--spacing-xs))]"
const barIdleEndClassName =
  "start-[calc(200%_/_3_+_var(--spacing-xs))] w-[calc(100%_/_3_-_var(--spacing-xs))]"

// The arc. A circle or half circle has no box to split, so each stroke is its own dash.
const progressArcMotionClassName =
  "motion-safe:transition-[stroke-dashoffset] duration-medium ease-standard"
const progressArcClassName = [
  "stroke-accent",
  progressArcMotionClassName,
  "data-[state=indeterminate]:motion-safe:animate-pulse",
].join(" ")

const progressWrapperClassName = "flex w-full flex-col gap-xs"
const progressShapeWrapperClassName = "flex w-fit flex-col items-center gap-xs"
const progressHeaderClassName = "flex items-baseline gap-sm"
const progressLabelClassName =
  "font-sans text-sm font-medium text-text-primary"
const progressValueClassName =
  "font-sans text-sm text-text-secondary tabular-nums"

const RING = {
  sm: { box: 80 },
  md: { box: 112 },
} as const

const RING_STROKE = 12
const VISIBLE_GAP_PX = 4

type ProgressShape = "bar" | "circle" | "semicircle"
type Span = { start: number; length: number; cap: "round" | "butt" }
type Dash = { array?: string; offset?: number; cap: "round" | "butt" }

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
    /** bar is the track. circle is a ring. semicircle is the top half, open along the bottom. */
    variant?: ProgressShape
    /** How much is done, from 0 to max. null or no value: the amount is unknown (indeterminate). */
    value?: number | null
    max?: number
    /** Shows the percentage. On a bar it sits at the end of the label row; on a circle it sits in the middle; on a half circle it sits along the bottom. Screen readers get it either way. */
    showValue?: boolean
  }

function ringGeometry(size: "sm" | "md", semicircle: boolean) {
  const box = RING[size].box
  const r = (box - RING_STROKE) / 2
  const cx = box / 2
  const cy = semicircle ? r + RING_STROKE / 2 : box / 2
  const height = semicircle ? r + RING_STROKE : box
  return { box, r, cx, cy, height }
}

function round3(n: number) {
  return Math.round(n * 1000) / 1000
}

// Each round cap sticks out by half the stroke, so the centerline retreats 8px because the visible gap is 4px.
function capInset(length: number) {
  return ((RING_STROKE / 2 + VISIBLE_GAP_PX / 2) / length) * 100
}

function buttInset(length: number) {
  return ((RING_STROKE / 2 + VISIBLE_GAP_PX) / length) * 100
}

function clip(start: number, end: number, cap: Span["cap"]): Span | null {
  if (end - start <= 0.05) return null
  return { start, length: end - start, cap }
}

function ringSpans(
  r: number,
  semicircle: boolean,
  percent: number | undefined,
) {
  const length = (semicircle ? Math.PI : 2 * Math.PI) * r
  const inset = capInset(length)
  const butt = buttInset(length)
  if (percent === undefined) {
    const lead = 100 / 3
    return {
      accent: clip(lead + inset, lead * 2 - inset, "round"),
      gray: [
        clip(0, lead - inset, "round"),
        clip(lead * 2 + inset, 100, "round"),
      ].filter((span): span is Span => span !== null),
    }
  }
  const openCap: Span["cap"] = semicircle ? "round" : "butt"
  if (percent <= 0)
    return { accent: null, gray: [{ start: 0, length: 100, cap: openCap }] }
  if (percent >= 100)
    return { accent: { start: 0, length: 100, cap: openCap }, gray: [] }
  const seam = semicircle ? 0 : inset
  let accent = clip(seam, percent - inset, "round")
  let gray = clip(percent + inset, 100 - seam, "round")
  if (!accent) {
    accent = clip(0, percent, "butt")
    gray = clip(percent + butt, 100 - (semicircle ? 0 : butt), "round")
  } else if (!gray) {
    accent = clip(semicircle ? 0 : butt, percent - butt, "round")
    gray = clip(percent, 100, "butt")
  }
  return { accent, gray: gray ? [gray] : [] }
}

function dashOf(spans: Span[]): Dash | null {
  if (spans.length === 0) return null
  if (spans.length === 1) {
    const span = spans[0]
    if (span.start <= 0.001 && span.length >= 99.999) return { cap: span.cap }
    return {
      array: `${round3(span.length)} 100`,
      offset: span.start <= 0.001 ? undefined : round3(-span.start),
      cap: span.cap,
    }
  }
  const [a, b] = spans
  const gap = b.start - (a.start + a.length)
  const lead = a.start > 0.001 ? `0 ${round3(a.start)} ` : ""
  return {
    array: `${lead}${round3(a.length)} ${round3(gap)} ${round3(b.length)} 100`,
    cap: "round",
  }
}

function GrayStroke({
  semicircle,
  d,
  cx,
  cy,
  r,
  dash,
  hatch,
}: {
  semicircle: boolean
  d: string
  cx: number
  cy: number
  r: number
  dash: Dash
  hatch: string
}) {
  // The empty rest is three strokes on one dash: a 1px border, a raised base, then the hatch on top of it.
  const shared = {
    fill: "none" as const,
    strokeLinecap: dash.cap,
    pathLength: 100,
    strokeDasharray: dash.array,
    strokeDashoffset: dash.offset,
    className: progressArcMotionClassName,
  }
  const Arc = (extra: React.ComponentProps<"path">) =>
    semicircle ? <path d={d} {...shared} {...extra} /> : <circle cx={cx} cy={cy} r={r} {...shared} {...(extra as React.ComponentProps<"circle">)} />
  return (
    <>
      <Arc strokeWidth={RING_STROKE} data-slot="progress-track" className={cn(progressArcMotionClassName, "stroke-border")} />
      <Arc strokeWidth={RING_STROKE - 2} style={{ stroke: "var(--color-background-raised)" }} />
      <Arc strokeWidth={RING_STROKE - 2} style={{ stroke: `url(#${hatch})` }} />
    </>
  )
}

function AccentStroke({
  semicircle,
  d,
  cx,
  cy,
  r,
  dash,
  state,
}: {
  semicircle: boolean
  d: string
  cx: number
  cy: number
  r: number
  dash: Dash
  state: string
}) {
  const shared = {
    fill: "none" as const,
    strokeWidth: RING_STROKE,
    strokeLinecap: dash.cap,
    pathLength: 100,
    strokeDasharray: dash.array,
    strokeDashoffset: dash.offset,
    "data-slot": "progress-indicator",
    "data-state": state,
    className: progressArcClassName,
  }
  return semicircle ? (
    <path d={d} {...shared} />
  ) : (
    <circle cx={cx} cy={cy} r={r} {...shared} />
  )
}

function ProgressRing({
  semicircle,
  size,
  percent,
  state,
  valueText,
  showValue,
  className,
  max,
  valueNow,
  labelId,
  ...props
}: React.ComponentProps<"div"> & {
  semicircle: boolean
  size: "sm" | "md"
  percent?: number
  state: string
  valueText?: string
  showValue: boolean
  max: number
  valueNow?: number
  labelId?: string
}) {
  const { box, r, cx, cy, height } = ringGeometry(size, semicircle)
  const hatch = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const d = `M ${RING_STROKE / 2} ${cy} A ${r} ${r} 0 0 1 ${box - RING_STROKE / 2} ${cy}`
  const spans = ringSpans(r, semicircle, percent)
  const gray = dashOf(spans.gray)
  const accent = spans.accent ? dashOf([spans.accent]) : null
  return (
    <div
      role="progressbar"
      data-slot="progress"
      data-variant={semicircle ? "semicircle" : "circle"}
      data-size={size}
      data-state={state}
      aria-labelledby={labelId}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={valueNow}
      aria-valuetext={valueText}
      className={cn("relative inline-flex w-fit shrink-0", className)}
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${box} ${height}`}
        className={cn(
          "h-auto overflow-visible rtl:[transform:scaleX(-1)]",
          size === "sm" ? "w-20" : "w-28",
        )}
      >
        <defs>
          <pattern id={hatch} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M 0 0 V 6" className="stroke-border" strokeWidth={1} />
          </pattern>
        </defs>
        <g transform={semicircle ? undefined : `rotate(${-90} ${cx} ${cy})`}>
          {gray && (
            <GrayStroke
              semicircle={semicircle}
              d={d}
              cx={cx}
              cy={cy}
              r={r}
              dash={gray}
              hatch={hatch}
            />
          )}
          {accent && (
            <AccentStroke
              semicircle={semicircle}
              d={d}
              cx={cx}
              cy={cy}
              r={r}
              dash={accent}
              state={state}
            />
          )}
        </g>
      </svg>
      {showValue && valueText && (
        <span
          data-slot="progress-value"
          aria-hidden="true"
          className={cn(
            progressValueClassName,
            "pointer-events-none absolute",
            semicircle
              ? "inset-x-0 bottom-0 text-center"
              : "inset-0 flex items-center justify-center",
          )}
        >
          {valueText}
        </span>
      )}
    </div>
  )
}

function BarTracks({ percent, state }: { percent?: number; state: string }) {
  if (percent === undefined) {
    return (
      <>
        <div
          data-slot="progress-track"
          className={[progressTrackClassName, barIdleStartClassName].join(" ")}
        />
        <div
          data-slot="progress-indicator"
          data-state={state}
          className={[progressIndicatorClassName, barIdleFillClassName].join(
            " ",
          )}
        />
        <div
          data-slot="progress-track"
          className={[progressTrackClassName, barIdleEndClassName].join(" ")}
        />
      </>
    )
  }
  return (
    <>
      {percent > 0 && (
        <div
          data-slot="progress-indicator"
          data-state={state}
          className={[
            progressIndicatorClassName,
            percent === 100 ? barFullClassName : barFillClassName,
          ].join(" ")}
        />
      )}
      {percent < 100 && (
        <div
          data-slot="progress-track"
          className={[
            progressTrackClassName,
            percent === 0 ? barFullClassName : barRestClassName,
          ].join(" ")}
        />
      )}
    </>
  )
}

function Progress({
  className,
  size = "md",
  variant = "bar",
  value,
  max = 100,
  label,
  showValue = false,
  style,
  ...props
}: ProgressProps) {
  const labelId = React.useId()
  const s = size ?? "md"
  const known = typeof value === "number" && Number.isFinite(value) && max > 0
  const percent = known
    ? Math.round((Math.min(Math.max(value, 0), max) / max) * 100)
    : undefined
  const state =
    percent === undefined
      ? "indeterminate"
      : percent === 100
        ? "complete"
        : "loading"
  const valueText = percent === undefined ? undefined : `${percent}%`
  const valueNow = known ? Math.min(Math.max(value, 0), max) : undefined
  const named = label ? labelId : undefined
  const headerValue = showValue && variant === "bar" && valueText
  const framed = Boolean(label) || Boolean(headerValue)

  const meter =
    variant === "bar" ? (
      <div
        role="progressbar"
        data-slot="progress"
        data-variant="bar"
        data-size={s}
        data-state={state}
        aria-labelledby={named}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={valueNow}
        aria-valuetext={valueText}
        className={cn(progressVariants({ size: s }), !framed && className)}
        style={
          percent === undefined
            ? style
            : ({
                ...style,
                "--progress": `${percent}%`,
              } as React.CSSProperties)
        }
        {...props}
      >
        <BarTracks percent={percent} state={state} />
      </div>
    ) : (
      <ProgressRing
        semicircle={variant === "semicircle"}
        size={s}
        percent={percent}
        state={state}
        valueText={valueText}
        showValue={showValue}
        className={framed ? undefined : className}
        max={max}
        valueNow={valueNow}
        labelId={named}
        style={style}
        {...props}
      />
    )

  if (!framed) return meter
  return (
    <div
      data-slot="progress-wrapper"
      className={cn(
        variant === "bar"
          ? progressWrapperClassName
          : progressShapeWrapperClassName,
        className,
      )}
    >
      <div data-slot="progress-header" className={progressHeaderClassName}>
        {label && (
          <span
            data-slot="progress-label"
            id={labelId}
            className={progressLabelClassName}
          >
            {label}
          </span>
        )}
        {headerValue && (
          <span
            data-slot="progress-value"
            aria-hidden="true"
            className={cn(progressValueClassName, "ms-auto")}
          >
            {valueText}
          </span>
        )}
      </div>
      {meter}
    </div>
  )
}

export {
  Progress,
  progressVariants,
  progressIndicatorClassName,
  progressTrackClassName,
  progressArcClassName,
  progressWrapperClassName,
  progressHeaderClassName,
  progressLabelClassName,
  progressValueClassName,
  type ProgressProps,
}
