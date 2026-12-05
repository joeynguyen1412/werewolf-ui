import type { ComponentProps, ReactNode } from "react"
import { IconArrowDown, IconArrowUp, IconMinus } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

type Trend = "up" | "down" | "flat"
type DataTrendLabels = Record<Trend, string>
type DataTrendProps = Omit<ComponentProps<"div">, "children"> & {
  label: string
  value: string | number
  leadingIcon?: ReactNode
  trend: Trend
  change: string | number
  comparison?: string
  size?: "sm" | "md" | "lg"
  /** A sparkline or another small trace, shown at the end of the value row. Pass a Chart of type sparkline. */
  spark?: ReactNode
  trendLabels?: Partial<DataTrendLabels>
}

const directionIcons = { up: IconArrowUp, down: IconArrowDown, flat: IconMinus }
const directionLabels: DataTrendLabels = { up: "Increased by", down: "Decreased by", flat: "No change" }
const trendTones = { up: "positive", down: "negative", flat: "neutral" } as const
const valueSizes = { sm: "text-heading-2 font-light tracking-heading", md: "text-heading-1 font-light tracking-display", lg: "text-display font-light tracking-display" }
const toneClasses = {
  positive: "text-text-success",
  negative: "text-text-danger",
  neutral: "text-text-secondary",
}
// The change is a chip: a soft fill of its tone, so the direction never rests on text color alone (the arrow stays).
const chipClasses = {
  positive: "bg-background-success",
  negative: "bg-background-danger",
  neutral: "bg-background-sunken",
}
const directionToneClasses = { ...toneClasses, neutral: "text-icon-secondary" }

type ChangeProps = Pick<DataTrendProps, "trend" | "change" | "trendLabels">

function DataTrendChange({ trend, change, trendLabels }: ChangeProps) {
  const DirectionIcon = directionIcons[trend]
  const tone = trendTones[trend]
  return (
    <span data-slot="data-trend-change" className={cn("inline-flex min-w-0 items-start gap-xs rounded-full px-sm font-mono text-sm tabular-nums", chipClasses[tone], toneClasses[tone])}>
      <span data-slot="data-trend-direction" aria-hidden="true" className={cn("flex h-lh shrink-0 items-center", directionToneClasses[tone])}>
        <DirectionIcon size={16} aria-hidden="true" />
      </span>
      <span className="sr-only">{trendLabels?.[trend] ?? directionLabels[trend]} </span>
      <span className="min-w-0 wrap-anywhere">{change}</span>
    </span>
  )
}

function DataTrend({
  label, value, leadingIcon, trend, change, comparison, size = "md", spark, trendLabels, className, ...props
}: DataTrendProps) {
  return (
    <div {...props} data-slot="data-trend" data-size={size} data-trend={trend} data-tone={trendTones[trend]}
      className={cn("flex min-w-0 flex-col gap-xs font-sans", className)}>
      <div data-slot="data-trend-label" className="flex items-start gap-sm text-sm text-text-secondary wrap-anywhere">
        {leadingIcon && (
          <span data-slot="data-trend-icon" aria-hidden="true"
            className="flex h-lh shrink-0 items-center [&_svg]:text-icon-secondary">
            {leadingIcon}
          </span>
        )}
        {label}
      </div>
      <div className="flex min-w-0 items-end justify-between gap-md">
        <div data-slot="data-trend-value" className={cn("min-w-0 font-sans text-text-primary tabular-nums wrap-anywhere", valueSizes[size])}>
          {value}
        </div>
        {spark && <div data-slot="data-trend-spark" className="w-24 shrink-0">{spark}</div>}
      </div>
      <div className="flex min-w-0 flex-wrap items-start gap-x-sm gap-y-xs">
        <DataTrendChange trend={trend} change={change} trendLabels={trendLabels} />
        {comparison && <span data-slot="data-trend-comparison" className="text-sm text-text-secondary wrap-anywhere">{comparison}</span>}
      </div>
    </div>
  )
}

export { DataTrend, type DataTrendProps, type DataTrendLabels }
