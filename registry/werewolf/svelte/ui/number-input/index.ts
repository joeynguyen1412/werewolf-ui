import type { Snippet } from "svelte"
import type { ClassValue, HTMLInputAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldDataDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

export { default as NumberInput } from "./NumberInput.svelte"

// Token bindings mirror components/number-input.spec.json. The root owns the field box; the nested text input stays
// transparent and lets the root show its focus, disabled, invalid and read-only states.
export const numberInputVariants = cva(
  [
    "relative flex w-full min-w-0 items-center gap-xs",
    fieldSurfaceClassName,
    "rounded-element transition-control duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    fieldDataDisabledClassName,
    "has-aria-invalid:border-border-danger",
    "data-read-only:bg-background-surface",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-xs",
        md: "h-element-md px-xs",
        lg: "h-element-lg px-xs",
        xl: "h-element-xl px-sm",
      },
    },
    defaultVariants: { size: "md" },
  },
)

export const numberInputInputClassName = [
  "h-full min-w-0 flex-1 bg-transparent px-sm text-start font-sans text-input text-text-primary tabular-nums outline-hidden",
  "placeholder:text-text-secondary disabled:text-text-disabled read-only:text-text-secondary",
].join(" ")

// One step per 8px. Shift quadruples that distance. Vertical travel slows the drag: 48px away doubles the
// distance per step, so a long drag can stay precise without a second control. Alt steps by largeStep instead.
export const SCRUB_PIXELS_PER_STEP = 8
export const SCRUB_FINE = 4
export const SCRUB_VERTICAL_RANGE = 48
export const SCRUB_CLICK_SLOP = 4

export function scrubPixelsPerStep(shift: boolean, deltaY: number) {
  return SCRUB_PIXELS_PER_STEP * (shift ? SCRUB_FINE : 1) * (1 + Math.abs(deltaY) / SCRUB_VERTICAL_RANGE)
}

export function scrubStepSize(alt: boolean, step: number, largeStep: number) {
  return alt ? largeStep : step
}

// An ancestor dir wins over the document, so a left-to-right field in a right-to-left page still drags right to increase.
export function scrubDirection(element: HTMLElement) {
  let node: HTMLElement | null = element
  while (node) {
    const dir = node.getAttribute("dir")
    if (dir === "rtl") return -1
    if (dir === "ltr") return 1
    node = node.parentElement
  }
  return document.documentElement.getAttribute("dir") === "rtl" ? -1 : 1
}

// The drag cursor belongs to the whole field when scrub is on, so the value, the icon and the stepper share it.
export const numberInputScrubCursorClassName = "cursor-ew-resize"

export const numberInputScrubberClassName = [
  "relative flex h-full w-5 shrink-0 touch-none select-none items-center justify-center pointer-coarse:w-(--size-target-min)",
  "rounded-inner text-icon-secondary transition-control duration-fast ease-standard",
  "in-data-disabled:text-icon-disabled",
  "in-data-dragging:text-icon-primary",
  // The handle is shorter than the touch target on sm and md, so the hit area grows without changing the icon.
  "before:absolute before:top-1/2 before:left-1/2 before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

export const numberInputStepButtonClassName = [
  // Square halves meet the rules. The field radius clips the outer corners, so the buttons stay radius-none.
  "rounded-none border-0 text-icon-primary [&_svg]:text-icon-primary transition-control duration-fast ease-standard",
  "hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:border-0 disabled:bg-transparent disabled:text-icon-disabled disabled:[&_svg]:text-icon-disabled",
  // Button grows a ::before to size-target-min. On a stacked pair that layer covers the other chevron,
  // so it does not take presses. Each button is only its own half of the column.
  "relative before:pointer-events-none",
  "h-auto min-h-0 w-full flex-1 aspect-auto",
].join(" ")

// The rules live on the column, so a disabled arrow cannot erase them. bg-border is not a fill, so the lines are borders.
// -ms-xs cancels the field gap, and -me-* cancels the end padding, so the vertical line meets the value and the field edge.
// gap-0 would delete the bound gap-xs class, so the column uses margin instead.
export const numberInputStepButtonsClassName = [
  // 32px wide, so a pill radius clips the corner and not the chevrons. The lines match the field edge.
  "relative flex h-full w-8 shrink-0 flex-col-reverse border-s border-border-strong pointer-coarse:w-(--size-target-min)",
  "before:pointer-events-none before:absolute before:inset-x-0 before:top-1/2 before:z-base before:h-px before:-translate-y-1/2 before:border-t before:border-border-strong",
].join(" ")

const MINUS = String.fromCharCode(45)

export function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatEditingNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  const { minimumFractionDigits, maximumFractionDigits, minimumSignificantDigits, maximumSignificantDigits } = options ?? {}
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits,
    // The default of 3 would cut a finer value while it is edited. 12 is as far as step rounding goes.
    maximumFractionDigits: maximumFractionDigits ?? Math.max(12, minimumFractionDigits ?? 0),
    minimumSignificantDigits,
    maximumSignificantDigits,
  }).format(value)
}

function replaceAll(value: string, search: string, replacement: string) {
  return search ? value.split(search).join(replacement) : value
}

export function parseLocalizedNumber(raw: string, locale: string): number | null {
  const text = raw.trim()
  if (!text) return null

  const parts = new Intl.NumberFormat(locale).formatToParts(-1234567.89)
  const groups = new Set(parts.filter((part) => part.type === "group").map((part) => part.value))
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? "."
  const minus = parts.find((part) => part.type === "minusSign")?.value ?? MINUS
  const digits = new Map<string, string>()
  const digitFormatter = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 0 })
  for (let digit = 0; digit <= 9; digit += 1) digits.set(digitFormatter.format(digit), String(digit))

  let normalized = text
  for (const [localized, ascii] of digits) normalized = replaceAll(normalized, localized, ascii)
  for (const group of groups) normalized = replaceAll(normalized, group, "")
  normalized = replaceAll(normalized, minus, MINUS)
  normalized = replaceAll(normalized, decimal, ".").replace(/[\u061c\u200e\u200f\u2066-\u2069]/g, "").replace(/\s/g, "")

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return Number.NaN
  const value = Number(normalized)
  return Number.isFinite(value) ? value : Number.NaN
}

function decimalPlaces(value: number) {
  const text = String(value).toLowerCase()
  if (text.includes(`e${MINUS}`)) return Number(text.split(`e${MINUS}`)[1])
  return text.split(".")[1]?.length ?? 0
}

export function roundedToStep(value: number, step: number, origin: number) {
  const places = Math.min(12, Math.max(decimalPlaces(step), decimalPlaces(origin)))
  const factor = 10 ** places
  const scaledStep = step * factor
  const rounded = Math.round((value * factor - origin * factor) / scaledStep) * scaledStep + origin * factor
  return Number((rounded / factor).toFixed(places))
}

export type NumberInputProps = Omit<HTMLInputAttributes, "value" | "size" | "type" | "class" | "readonly" | "min" | "max" | "step" | "children"> & {
  /** The number: bind it with bind:value, or pass it with onValueChange. null when the field is empty. Left out, the field keeps its own. */
  value?: number | null
  defaultValue?: number | null
  onValueChange?: (value: number | null) => void
  min?: number
  max?: number
  step?: number
  /** PageUp, PageDown and Alt while scrubbing step by this much. Default step × 10. */
  largeStep?: number
  /** A typed value outside min and max is pulled in on blur. Off, the field keeps it and shows as invalid. Default true. */
  clampOnBlur?: boolean
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  required?: boolean
  name?: string
  showStepButtons?: boolean
  /** A ruler handle at the start: drag sideways on the field to change the value. */
  scrub?: boolean
  decrementLabel?: string
  incrementLabel?: string
  /** The locale that formats and reads the number. Default the page's lang. */
  locale?: string
  formatOptions?: Intl.NumberFormatOptions
  /** Fixed text before the value, such as a currency. Read out with the field as its description. */
  leadingText?: string | Snippet
  /** Fixed text after the value, such as a unit. */
  trailingText?: string | Snippet
  size?: "sm" | "md" | "lg" | "xl"
  /** The field box. Attributes go on the <input>. */
  class?: ClassValue
}
