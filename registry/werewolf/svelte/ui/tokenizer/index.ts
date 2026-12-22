import type { ClassValue, HTMLInputAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasInputFocusClassName,
  fieldHasDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { inputInGroupClassName } from "@/registry/werewolf/svelte/ui/input"

export { default as Tokenizer } from "./Tokenizer.svelte"

// Token bindings mirror components/tokenizer.spec.json. Input's field box around a row of Tokens and a text field: it
// uses container corners so pill presets stay finite, starts at the control height and grows as tokens wrap.
// The text field's focus ring, disabled look and danger border show on the box through :has(). Only the text field
// draws the ring there: a token's remove button has its own.
export const tokenizerCva = cva(
  [
    "flex w-full min-w-0 cursor-text flex-wrap items-center gap-xs py-xs ps-sm pe-md",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasInputFocusClassName,
    fieldHasDisabledClassName,
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "min-h-(--size-element-sm)",
        md: "min-h-(--size-element-md)",
        lg: "min-h-(--size-element-lg)",
        xl: "min-h-(--size-element-xl)",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

export const tokenizerVariants = (...args: Parameters<typeof tokenizerCva>) => cn(tokenizerCva(...args))

// The text field takes the rest of the line, and wraps to its own line when that is too narrow to type in.
export const tokenizerInputClassName = cn(inputInGroupClassName, "h-auto min-w-24 basis-24")

// Keys that turn the typed text into a token.
export const TOKENIZER_SEPARATORS = new Set(["Enter", ","])

export type TokenizerProps = {
  size?: "sm" | "md" | "lg" | "xl"
  /** The values: bind them with bind:value, or pass them with onValueChange. */
  value?: string[]
  /** The values on first render, when nothing binds value. */
  defaultValue?: string[]
  /** The whole list after each add or remove, not only the value that changed. */
  onValueChange?: (value: string[]) => void
  /** The most values it takes; at the cap the text field stops adding. */
  max?: number
  /** Each value is sent as a hidden input with this name. */
  name?: string
  disabled?: boolean
  placeholder?: string
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
  "aria-invalid"?: boolean | "true" | "false"
  /** Name of each token's remove button, with the value in it. Default "Remove {value}". */
  removeLabel?: (value: string) => string
  /** The box around the tokens. Attributes go on the text field. */
  class?: ClassValue
  /** The text field, with bind:ref. */
  ref?: HTMLInputElement | null
} & Omit<HTMLInputAttributes, "size" | "value" | "class" | "disabled" | "placeholder" | "name" | "aria-invalid">
