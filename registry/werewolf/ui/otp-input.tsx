"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/otp-input.spec.json. One real input (autocomplete one-time-code) carries the
// value, so the platform can fill the code from a message (DECISIONS 2026-10-15); the slots are a visual layer only.
const otpInputVariants = cva(
  [
    "relative flex w-fit items-center",
    // The input is transparent over the slots, so its focus ring would draw one big box over the gaps. Only the
    // active slot (the next one to fill, or the last one once the code is full) takes the ring, where typing lands.
    "has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:focus-ring",
  ],
  {
    variants: {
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

// Each slot is a square: size-element fixes width and height, so the touch sizes (36/44/48 on coarse pointers)
// apply. No sm: a 28px code cell is too small to read and tap, so lg (44px on touch) is the default. The active slot (the next one to fill, while focused) shows an accent caret bar instead of a border color:
// there is no border-accent token, and the bar reads as the text caret the transparent input hides.
const otpSlotVariants = cva(
  [
    "flex shrink-0 items-center justify-center rounded-element border border-border-control bg-background-sunken",
    "font-sans text-input text-text-primary tabular-nums",
    "transition-[border-color,background-color,color] duration-fast ease-standard",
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
const slotCaretClassName = "h-4 w-0.5 rounded-inner bg-accent"

// The single input covers the whole strip: transparent text and caret, so only the slots show. It carries the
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

type OtpInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "inputMode" | "size" | "value" | "defaultValue" | "onChange" | "maxLength" | "pattern"
> &
  VariantProps<typeof otpInputVariants> & {
    /** Number of code slots.
     * @default 6
     */
    length?: number
    /** Digits only, or letters and digits. Sets the input mode and what is filtered on typing and paste.
     * @default "numeric"
     */
    pattern?: keyof typeof PATTERNS
    /** Controlled code value. */
    value?: string
    /** Initial code value for the uncontrolled input. */
    defaultValue?: string
    /** Called with the filtered code on every change. */
    onValueChange?: (value: string) => void
    /** Called once each time the code reaches full length while the user types. */
    onComplete?: (value: string) => void
    /** Marks the field invalid: every slot takes the danger border, the input sets aria-invalid. */
    invalid?: boolean
  }

function OtpInput({
  className,
  size = "lg",
  length = 6,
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
  ...inputProps
}: OtpInputProps) {
  const [internalValue, setInternalValue] = React.useState(() =>
    filterValue(defaultValue ?? "", pattern, length),
  )
  const [focused, setFocused] = React.useState(false)
  const isControlled = valueProp !== undefined
  const value = filterValue(isControlled ? valueProp : internalValue, pattern, length)
  const inputRef = React.useRef<HTMLInputElement>(null)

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

  return (
    <div data-slot="otp-input" className={cn(otpInputVariants({ size }), className)}>
      {Array.from({ length }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          data-slot="otp-input-slot"
          data-active={index === activeIndex || undefined}
          className={cn(
            otpSlotVariants({ size }),
            invalid && "border-border-danger",
            disabled && "border-transparent bg-background-disabled text-text-disabled",
          )}
        >
          {value[index] ? (
            <span className={cn(slotCharClassName, disabled && "text-text-disabled")}>{value[index]}</span>
          ) : index === caretIndex ? (
            <span className={slotCaretClassName} />
          ) : null}
        </div>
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
          if (next !== value) {
            if (!isControlled) setInternalValue(next)
            onValueChange?.(next)
          } else if (inputRef.current && event.target.value !== value) {
            // A rejected character left the value unchanged: reset the raw text so it cannot accumulate.
            inputRef.current.value = value
          }
        }}
        onFocus={(event) => {
          setFocused(true)
          // Keep the caret at the end, so typing always fills the next slot, wherever the user clicks.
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

export { OtpInput, otpInputVariants, otpSlotVariants, type OtpInputProps }
