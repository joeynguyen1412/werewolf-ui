import type { ClassValue, HTMLTextareaAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldFocusClassName,
  fieldHasFocusClassName,
  fieldHoverClassName,
  fieldSurfaceClassName,
} from "@/registry/werewolf/lib/field-surface"

export { default as Textarea } from "./Textarea.svelte"

// Token bindings mirror components/textarea.spec.json. Input's field box over several lines: same fill, border,
// text and states, with container corners so pill presets stay finite. One line plus padding matches the Input
// height of the same size; min-h keeps a resized textarea from getting shorter. No ::before hit area on a textarea.
export const textareaCva = cva(
  [
    "flex w-full min-w-0",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input leading-(--body-leading) text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "placeholder:text-text-secondary",
    // No pointer-events-none, unlike Input: a disabled textarea may hold more text than it shows, and must still scroll.
    "disabled:cursor-not-allowed disabled:border-dashed disabled:border-border-strong disabled:bg-transparent disabled:shadow-none disabled:text-text-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "min-h-(--size-element-sm) px-md py-xs",
        md: "min-h-(--size-element-md) px-md py-xs",
        lg: "min-h-(--size-element-lg) px-md py-sm",
        xl: "min-h-(--size-element-xl) px-lg py-md",
      },
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        both: "resize",
      },
    },
    defaultVariants: {
      size: "md",
      resize: "vertical",
    },
  },
)

export const textareaVariants = (...args: Parameters<typeof textareaCva>) =>
  cn(textareaCva(...args))

// With showCount, the group is the field box and the count sits at its bottom end, inside the border. The textarea's
// own states show on the group through :has(), as with Input's icons.
export const textareaGroupCva = cva(
  [
    "flex w-full min-w-0 cursor-text flex-col gap-xs",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input leading-(--body-leading) text-text-primary",
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    "has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:border-border-strong has-disabled:bg-transparent has-disabled:shadow-none has-disabled:text-text-disabled",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "px-md py-xs",
        md: "px-md py-xs",
        lg: "px-md py-sm",
        xl: "px-lg py-md",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
)

export const textareaGroupVariants = (...args: Parameters<typeof textareaGroupCva>) =>
  cn(textareaGroupCva(...args))

export const textareaInGroupCva = cva(
  [
    "w-full min-w-0 bg-transparent p-0",
    "font-sans text-input leading-(--body-leading) text-text-primary",
    "outline-hidden placeholder:text-text-secondary",
    "disabled:cursor-not-allowed disabled:text-text-disabled",
  ],
  {
    variants: {
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        both: "resize",
      },
    },
    defaultVariants: {
      resize: "vertical",
    },
  },
)

export const textareaCountClassName =
  "self-end font-mono text-xs text-text-tertiary tabular-nums"

// Announced once typing pauses, and only near the limit, so a screen reader is not read a number on every key.
export const ANNOUNCE_DELAY_MS = 1000
export const announceFrom = (maxLength: number) =>
  Math.max(10, Math.ceil(maxLength * 0.1))
export const defaultCountLabel = (remaining: number) =>
  remaining === 1 ? "1 character left" : `${remaining} characters left`

export type TextareaProps = {
  size?: NonNullable<VariantProps<typeof textareaCva>["size"]>
  resize?: NonNullable<VariantProps<typeof textareaCva>["resize"]>
  rows?: number
  /** The value: bind it with bind:value. */
  value?: string
  defaultValue?: string
  maxlength?: number
  /** Shows the number of characters typed, out of maxlength when it is set ("34 / 160"), at the bottom end of the field. */
  showCount?: boolean
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
  /** What a screen reader hears near the limit, for a translated page. Defaults to "12 characters left". */
  countLabel?: (remaining: number) => string
  disabled?: boolean
  readonly?: boolean
  "aria-describedby"?: string
  /** Set by a Field with an error, the same as invalid. */
  "aria-invalid"?: boolean | "true" | "false"
  class?: ClassValue
  onValueChange?: (value: string) => void
  /** The <textarea> element, with bind:ref. */
  ref?: HTMLTextAreaElement | null
} & Omit<HTMLTextareaAttributes, "class" | "value" | "rows" | "maxlength" | "disabled" | "readonly">

/** The group is the visible field, so a press on its padding or the count focuses the textarea. */
export function focusTextarea(event: PointerEvent) {
  const textarea = (event.currentTarget as HTMLElement).querySelector("textarea")
  if (!textarea || textarea.disabled || event.target === textarea) return
  event.preventDefault()
  textarea.focus()
}
