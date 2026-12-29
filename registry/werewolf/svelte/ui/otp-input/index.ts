import type { ClassValue, HTMLInputAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as OtpInput } from "./OtpInput.svelte"

// Token bindings mirror components/otp-input.spec.json. One real input (autocomplete one-time-code) carries the
// value, so the platform can fill the code from a message (DECISIONS 2026-10-15); the cells are a visual layer only.
// The cells sit joined in one group (DECISIONS 2026-10-29): shared borders, no gap, only the outer corners round.
// The split variant draws two joined groups with a dash between them, 8 cells by default, 4 and 4.
export const otpInputVariants = cva(
  [
    // isolate: the z-sticky that lifts the active cell over its neighbours stays inside the field.
    "relative isolate flex w-fit items-center",
    // The input is transparent over the cells, so its focus ring would draw one big box over the whole field. Only
    // the active cell (the next one to fill, or the last one once the code is full) takes the ring, where typing
    // lands. It is lifted over its neighbours and gets its end border back, so the ring shows on all four sides.
    "has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:border-focus-ring has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:bg-background-raised has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:ring-4 has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:ring-border has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:glow-accent",
    "has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:z-sticky has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:border-e",
  ],
  {
    variants: {
      // The gap only separates the two groups of a split field from the dash; joined cells never have a gap.
      size: {
        md: "gap-sm",
        lg: "gap-sm",
        xl: "gap-md",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  },
)

// A group of joined cells: one outer radius around the block. Each cell drops its inner corners, and neighbouring
// borders collapse into one line.
export const otpGroupClassName = cn(
  "flex items-center rounded-element",
  "[&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none [&>*:not(:last-child)]:border-e-0",
)

// The dash between the two groups of a split field: a short line in the strong border color. Decorative.
export const otpSeparatorClassName = "w-3 shrink-0 border-t border-border-strong"

// Each cell is a square: size-element fixes width and height, so the touch sizes (36/44/48 on coarse pointers)
// apply. No sm: a 28px code cell is too small to read and tap, so lg (44px on touch) is the default. The active cell
// (the next one to fill, while focused) shows an accent caret bar: the bar reads as the text caret the transparent
// input hides.
export const otpSlotVariants = cva(
  [
    "relative flex shrink-0 items-center justify-center rounded-element border border-border-strong bg-background-well",
    "font-sans text-input text-text-primary tabular-nums",
    "transition-[border-color,background-color,color,box-shadow] duration-fast ease-standard",
  ],
  {
    variants: {
      size: {
        md: "h-element-md w-element-md",
        lg: "h-element-lg w-element-lg",
        xl: "h-element-xl w-element-xl",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  },
)

export const otpSlotCharClassName = "text-text-primary"
export const otpSlotCaretClassName = "h-4 w-0.5 rounded-inner bg-accent-hot glow-accent"

// The single input covers the whole field: transparent text and caret, so only the cells show. It carries the
// name, the platform fill and every keyboard and IME behavior.
export const otpInputInputClassName =
  "absolute inset-0 size-full cursor-text bg-transparent text-center font-sans text-input text-transparent caret-transparent outline-hidden"

export const OTP_PATTERNS = {
  numeric: /^[0-9]+$/,
  alphanumeric: /^[a-zA-Z0-9]+$/,
} as const

export function filterValue(raw: string, pattern: keyof typeof OTP_PATTERNS, length: number) {
  const filtered = pattern === "numeric" ? raw.replace(/[^0-9]/g, "") : raw.replace(/[^a-zA-Z0-9]/g, "")
  return filtered.slice(0, length)
}

// maxlength cuts a paste before the separators are filtered out, so "123-456" would lose its last digit. Returns the
// value with the cleaned text in place of the selection, or null when the browser's own paste already gives that.
export function pasteValue(input: HTMLInputElement, text: string, pattern: keyof typeof OTP_PATTERNS, length: number) {
  const clean = filterValue(text, pattern, text.length)
  if (clean === text) return null
  // Reject all-invalid paste so it does not delete a selection.
  if (!clean) return input.value
  const start = input.selectionStart ?? input.value.length
  const end = input.selectionEnd ?? start
  const before = input.value.slice(0, start)
  const after = input.value.slice(end)
  return before + clean.slice(0, Math.max(0, length - before.length - after.length)) + after
}

export type OtpInputProps = {
  size?: "md" | "lg" | "xl"
  /** Number of code cells. 6 when joined, 8 when split. */
  length?: number
  /** joined: one group of cells with shared borders. split: two joined groups with a dash between them
   * (the first group takes the extra cell of an odd length). */
  variant?: "joined" | "split"
  /** Digits only, or letters and digits. Sets the input mode and what is filtered on typing and paste. */
  pattern?: keyof typeof OTP_PATTERNS
  /** The code: bind it with bind:value, or pass it with onValueChange. */
  value?: string
  /** Initial code value when nothing binds value. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Called once when the last cell is filled. */
  onComplete?: (value: string) => void
  /** Marks the field invalid: every cell takes the danger border, the input sets aria-invalid. */
  invalid?: boolean
  autocomplete?: HTMLInputAttributes["autocomplete"]
  disabled?: boolean
  "aria-invalid"?: boolean | "true" | "false"
  /** The field around the cells. Attributes go on the one real input. */
  class?: ClassValue
} & Omit<HTMLInputAttributes, "size" | "value" | "class" | "disabled" | "pattern" | "autocomplete" | "aria-invalid">
