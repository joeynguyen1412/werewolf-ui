import type { HTMLAttributes } from "vue"
import { IconArrowDown, IconArrowUp, IconMinus } from "@tabler/icons-vue"

export { default as DataTrend } from "./DataTrend.vue"

export type Trend = "up" | "down" | "flat"
export type DataTrendLabels = Record<Trend, string>

export const directionIcons = { up: IconArrowUp, down: IconArrowDown, flat: IconMinus }
export const directionLabels: DataTrendLabels = { up: "Increased by", down: "Decreased by", flat: "No change" }
export const trendTones = { up: "positive", down: "negative", flat: "neutral" } as const
export const valueSizes = { sm: "text-heading-2 font-light tracking-heading", md: "text-heading-1 font-light tracking-display", lg: "text-display font-light tracking-display" }
export const toneClasses = {
  positive: "text-text-success",
  negative: "text-text-danger",
  neutral: "text-text-secondary",
}
// The change is a chip: a soft fill of its tone, so the direction never rests on text color alone (the arrow stays).
export const chipClasses = {
  positive: "bg-background-success",
  negative: "bg-background-danger",
  neutral: "bg-background-sunken",
}
export const directionToneClasses = { ...toneClasses, neutral: "text-icon-secondary" }

export interface DataTrendProps {
  label: string
  value: string | number
  trend: Trend
  change: string | number
  comparison?: string
  size?: "sm" | "md" | "lg"
  trendLabels?: Partial<DataTrendLabels>
  class?: HTMLAttributes["class"]
}
