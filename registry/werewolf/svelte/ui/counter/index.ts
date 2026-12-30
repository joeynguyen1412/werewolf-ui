import type { ClassValue } from "svelte/elements"
import { cva } from "class-variance-authority"

import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldDataDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

export { default as Counter } from "./Counter.svelte"

// Token bindings mirror components/counter.spec.json. Minus, the value, then plus, only as wide as the count.
export const counterVariants = cva(
  [
    "inline-flex w-fit items-center gap-2xs p-2xs",
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    "has-focus-visible:bg-background-well",
    fieldDataDisabledClassName,
    "data-read-only:bg-background-surface",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm",
        md: "h-element-md",
        lg: "h-element-lg",
        xl: "h-element-xl",
      },
    },
    defaultVariants: { size: "md" },
  },
)

export const counterValueClassName = [
  "h-full w-12 bg-transparent text-center font-sans text-input text-text-primary tabular-nums outline-hidden",
  "disabled:text-text-disabled read-only:text-text-secondary",
].join(" ")

export const counterStepButtonClassName = [
  "relative inline-flex h-full aspect-square shrink-0 items-center justify-center",
  "rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]",
  "bg-accent-muted text-text-on-muted [&_svg]:pointer-events-none [&_svg]:shrink-0",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover active:overlay-pressed outline-hidden focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:bg-background-disabled disabled:text-icon-disabled disabled:[&_svg]:text-icon-disabled",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

export type CounterProps = {
  size?: "sm" | "md" | "lg" | "xl"
  id?: string
  /** The count: bind it with bind:value, or pass it with onValueChange. */
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  required?: boolean
  name?: string
  decrementLabel?: string
  incrementLabel?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean | "true" | "false"
  class?: ClassValue
}

function decimalPlaces(value: number) {
  const text = String(value).toLowerCase()
  const mark = text.indexOf(`e${String.fromCharCode(45)}`)
  if (mark >= 0) return Number(text.slice(mark + 2))
  return text.split(".")[1]?.length ?? 0
}

export function roundedToStep(value: number, step: number, origin: number) {
  const places = Math.min(12, Math.max(decimalPlaces(step), decimalPlaces(origin)))
  const factor = 10 ** places
  const scaledStep = step * factor
  const rounded = Math.round((value * factor - origin * factor) / scaledStep) * scaledStep + origin * factor
  return Number((rounded / factor).toFixed(places))
}

export function formatCount(value: number) {
  return Object.is(value, -0) ? "0" : String(value)
}

export function parseCount(raw: string): number | null {
  const text = raw.trim()
  if (!text) return null
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return Number.NaN
  const value = Number(text)
  return Number.isFinite(value) ? value : Number.NaN
}
