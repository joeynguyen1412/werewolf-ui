"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/otp-input.spec.json. One real input (autocomplete one-time-code) carries the
// value, so the platform can fill the code from a message (DECISIONS 2026-10-15); the cells are a visual layer only.
// The cells sit joined in one group (DECISIONS 2026-10-29): shared borders, no gap, only the outer corners round.
// The split variant draws two joined groups with a dash between them, 8 cells by default, 4 and 4.
const otpInputVariants = cva(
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
const otpGroupClassName = cn(
  "flex items-center rounded-element",
  "[&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none [&>*:not(:last-child)]:border-e-0",
)

// The dash between the two groups of a split field: a short line in the strong border color. Decorative.
const otpSeparatorClassName = "w-3 shrink-0 border-t border-border-strong"

// Each cell is a square: size-element fixes width and height, so the touch sizes (36/44/48 on coarse pointers)
// apply. No sm: a 28px code cell is too small to read and tap, so lg (44px on touch) is the default. The active cell
// (the next one to fill, while focused) shows an accent caret bar: the bar reads as the text caret the transparent
// input hides.
const otpSlotVariants = cva(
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

const slotCharClassName = "text-text-primary"
const slotCaretClassName = "h-4 w-0.5 rounded-inner bg-accent-hot glow-accent"

// The single input covers the whole field: transparent text and caret, so only the cells show. It carries the
// name, the platform fill and every keyboard and IME behavior.
const inputClassName =
  "absolute inset-0 size-full cursor-text bg-transparent text-center font-sans text-input text-transparent caret-transparent outline-hidden"

const PATTERNS = {
  numeric: /^[0-9]+$/,
  alphanumeric: /^[a-zA-Z0-9]+$/,
} as const

function filterValue(raw: string, pattern: keyof typeof PATTERNS, length: number) {
  const filtered = pattern === "numeric" ? raw.replace(/[^0-9]/g, "") : raw.replace(/[^a-zA-Z0-9]/g, "")
  return filtered.slice(0, length)
}

// maxlength cuts a paste before the separators are filtered out, so "123-456" would lose its last digit. Returns the
// value with the cleaned text in place of the selection, or null when the browser's own paste already gives that.
function pasteValue(input: HTMLInputElement, text: string, pattern: keyof typeof PATTERNS, length: number) {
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

type OtpInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "inputMode" | "size" | "value" | "defaultValue" | "onChange" | "maxLength" | "pattern"
> &
  VariantProps<typeof otpInputVariants> & {
    /** Number of code cells. 6 when joined, 8 when split.
     * @default 6
     */
    length?: number
    /** joined: one group of cells with shared borders. split: two joined groups with a dash between them
     * (the first group takes the extra cell of an odd length).
     * @default "joined"
     */
    variant?: "joined" | "split"
    /** Digits only, or letters and digits. Sets the input mode and what is filtered on typing and paste.
     * @default "numeric"
     */
    pattern?: keyof typeof PATTERNS
    /** Controlled code value. */
    value?: string
    /** Initial code value for the uncontrolled input. */
    defaultValue?: string
    onValueChange?: (value: string) => void
    onComplete?: (value: string) => void
    /** Marks the field invalid: every cell takes the danger border, the input sets aria-invalid. */
    invalid?: boolean
  }

function OtpInput({
  className,
  size = "lg",
  variant = "joined",
  length: lengthProp,
  pattern = "numeric",
  value: valueProp,
  defaultValue,
  onValueChange,
  onComplete,
  invalid = false,
  autoComplete = "one-time-code",
  disabled = false,
  onFocus,
  onBlur,
  onPaste,
  ...inputProps
}: OtpInputProps) {
  const length = lengthProp ?? (variant === "split" ? 8 : 6)
  const [internalValue, setInternalValue] = React.useState(() =>
    filterValue(defaultValue ?? "", pattern, length),
  )
  const [focused, setFocused] = React.useState(false)
  const isControlled = valueProp !== undefined
  const value = filterValue(isControlled ? valueProp : internalValue, pattern, length)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const change = (next: string) => {
    if (next === value) return
    if (!isControlled) setInternalValue(next)
    onValueChange?.(next)
  }

  // onComplete fires only on the transition from a partial to a full code, so re-renders and controlled updates
  // never retrigger it.
  const wasComplete = React.useRef(value.length === length)
  React.useEffect(() => {
    const complete = value.length === length
    if (complete && !wasComplete.current) onComplete?.(value)
    wasComplete.current = complete
  }, [value, length, onComplete])

  // The caret sits in the next empty slot; the ring follows it, and stays on the last slot once the code is full.
  const caretIndex = focused ? value.length : -1
  const activeIndex = focused ? Math.min(value.length, length - 1) : -1

  // Cell indexes per group: one group when joined, two when split.
  const cells = Array.from({ length }, (_, index) => index)
  const splitAt = Math.ceil(length / 2)
  const groups = variant === "split" && length > 1 ? [cells.slice(0, splitAt), cells.slice(splitAt)] : [cells]

  return (
    <div data-slot="otp-input" data-variant={variant} className={cn(otpInputVariants({ size }), className)}>
      {groups.map((group, groupIndex) => (
        <React.Fragment key={group[0] ?? groupIndex}>
          {groupIndex > 0 && <div aria-hidden="true" data-slot="otp-input-separator" className={otpSeparatorClassName} />}
          <div aria-hidden="true" data-slot="otp-input-group" className={otpGroupClassName}>
            {group.map((index) => (
              <div
                key={index}
                data-slot="otp-input-slot"
                data-active={index === activeIndex || undefined}
                className={cn(
                  otpSlotVariants({ size }),
                  invalid && "border-border-danger",
                  disabled && "border-dashed border-border-strong bg-transparent text-text-disabled",
                )}
              >
                {value[index] ? (
                  <span className={cn(slotCharClassName, disabled && "text-text-disabled")}>{value[index]}</span>
                ) : index === caretIndex ? (
                  <span className={slotCaretClassName} />
                ) : null}
              </div>
            ))}
          </div>
        </React.Fragment>
      ))}
      <input
        {...inputProps}
        ref={inputRef}
        data-slot="otp-input-input"
        value={value}
        disabled={disabled}
        inputMode={pattern === "numeric" ? "numeric" : "text"}
        autoComplete={autoComplete}
        maxLength={length}
        aria-invalid={invalid || undefined}
        className={inputClassName}
        onChange={(event) => {
          const next = filterValue(event.target.value, pattern, length)
          change(next)
          // A rejected character left the value unchanged: reset the raw text so it cannot accumulate.
          if (next === value && inputRef.current && event.target.value !== value) inputRef.current.value = value
        }}
        onPaste={(event) => {
          onPaste?.(event)
          if (event.defaultPrevented || inputProps.readOnly) return
          const next = pasteValue(event.currentTarget, event.clipboardData.getData("text"), pattern, length)
          if (next === null) return
          event.preventDefault()
          change(next)
        }}
        onFocus={(event) => {
          setFocused(true)
          const end = event.target.value.length
          event.target.setSelectionRange(end, end)
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocused(false)
          onBlur?.(event)
        }}
      />
    </div>
  )
}

export { OtpInput, otpInputVariants, otpSlotVariants, otpGroupClassName, otpSeparatorClassName, type OtpInputProps }
