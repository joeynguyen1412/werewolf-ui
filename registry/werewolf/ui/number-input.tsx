"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/number-input.spec.json. The root owns the field box; the nested text input stays
// transparent and lets the root show its focus, disabled, invalid and read-only states.
const numberInputVariants = cva(
  [
    "relative flex w-full min-w-0 items-center gap-xs border border-border-strong bg-background-raised shadow-low",
    "rounded-element transition-control duration-fast ease-standard",
    "hover:border-border-control has-focus-visible:border-focus-ring has-focus-visible:ring-4 has-focus-visible:ring-border",
    "has-disabled:pointer-events-none has-disabled:border-dashed has-disabled:border-border-strong has-disabled:bg-transparent has-disabled:shadow-none has-disabled:text-text-disabled has-aria-invalid:border-border-danger",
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
  }
)

const inputClassName = [
  "h-full min-w-0 flex-1 bg-transparent px-sm text-start font-sans text-input text-text-primary tabular-nums outline-hidden",
  "placeholder:text-text-secondary disabled:text-text-disabled read-only:text-text-secondary",
].join(" ")

const stepButtonClassName = [
  "rounded-inner text-icon-primary [&_svg]:text-icon-primary disabled:text-icon-disabled disabled:[&_svg]:text-icon-disabled transition-control duration-fast ease-standard",
  "hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch). On touch the
  // buttons sit side by side, so each is also size-target-min wide and the two hit areas do not overlap.
  "relative before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // Stacked on a fine pointer, the two buttons share the field height so neither spills past the border.
  "h-auto min-h-0 flex-1 pointer-coarse:h-full pointer-coarse:flex-none pointer-coarse:w-(--size-target-min)",
  // On touch each 44px button shows its own area: a divider on its start edge separates it from the value and its pair.
  "pointer-coarse:rounded-none pointer-coarse:border-s pointer-coarse:border-border",
].join(" ")

type NativeInputProps = Omit<
  React.ComponentProps<"input">,
  | "type"
  | "inputMode"
  | "value"
  | "defaultValue"
  | "onChange"
  | "min"
  | "max"
  | "step"
  | "name"
  | "size"
  | "disabled"
  | "readOnly"
  | "required"
>

type NumberInputProps = NativeInputProps &
  VariantProps<typeof numberInputVariants> & {
    value?: number | null
    defaultValue?: number | null
    onValueChange?: (value: number | null) => void
    min?: number
    max?: number
    step?: number
    largeStep?: number
    clampOnBlur?: boolean
    disabled?: boolean
    readOnly?: boolean
    invalid?: boolean
    required?: boolean
    name?: string
    showStepButtons?: boolean
    decrementLabel?: string
    incrementLabel?: string
    locale?: string
    formatOptions?: Intl.NumberFormatOptions
    leadingText?: React.ReactNode
    trailingText?: React.ReactNode
  }

type CommitReason = "enter" | "blur"
const MINUS = String.fromCharCode(45)

function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, options).format(value)
}

function formatEditingNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  const { minimumFractionDigits, maximumFractionDigits, minimumSignificantDigits, maximumSignificantDigits } = options ?? {}
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits,
    maximumFractionDigits,
    minimumSignificantDigits,
    maximumSignificantDigits,
  }).format(value)
}

function replaceAll(value: string, search: string, replacement: string) {
  return search ? value.split(search).join(replacement) : value
}

function parseLocalizedNumber(raw: string, locale: string): number | null {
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

function roundedToStep(value: number, step: number, origin: number) {
  const places = Math.min(12, Math.max(decimalPlaces(step), decimalPlaces(origin)))
  const factor = 10 ** places
  const scaledStep = step * factor
  const rounded = Math.round((value * factor - origin * factor) / scaledStep) * scaledStep + origin * factor
  return Number((rounded / factor).toFixed(places))
}

function NumberInput({
  className,
  size = "md",
  value,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step = 1,
  largeStep,
  clampOnBlur = true,
  disabled = false,
  readOnly = false,
  invalid = false,
  required = false,
  name,
  showStepButtons = true,
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  locale: localeProp,
  formatOptions,
  leadingText,
  trailingText,
  "aria-invalid": ariaInvalidProp,
  onFocus,
  onBlur,
  onKeyDown,
  ...inputProps
}: NumberInputProps) {
  const [documentLocale, setDocumentLocale] = React.useState("en")
  React.useEffect(() => {
    setDocumentLocale(document.documentElement.lang || "en")
  }, [])
  const locale = localeProp || documentLocale
  const isControlled = value !== undefined
  const [uncontrolledValue, setUncontrolledValue] = React.useState<number | null>(defaultValue)
  const currentValue = isControlled ? value ?? null : uncontrolledValue
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(() => defaultValue == null ? "" : formatEditingNumber(defaultValue, locale, formatOptions))
  const [parseInvalid, setParseInvalid] = React.useState(false)
  const [rangeInvalid, setRangeInvalid] = React.useState(false)
  const wasClearedRef = React.useRef(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const repeatDelayRef = React.useRef<number | undefined>(undefined)
  const repeatIntervalRef = React.useRef<number | undefined>(undefined)
  const didRepeatRef = React.useRef(false)

  if (min !== undefined && max !== undefined && max <= min) {
    throw new RangeError("NumberInput max must be greater than min")
  }

  const actualStep = step > 0 && Number.isFinite(step) ? step : 1
  const actualLargeStep = largeStep !== undefined && largeStep > 0 && Number.isFinite(largeStep) ? largeStep : actualStep * 10
  const formattedValue = currentValue == null ? "" : formatNumber(currentValue, locale, formatOptions)
  const visibleValue = editing || parseInvalid || rangeInvalid ? draft : formattedValue
  const isInvalid = invalid || Boolean(ariaInvalidProp) || parseInvalid || rangeInvalid
  const inputMode = Number.isInteger(actualStep) && min !== undefined && min >= 0 ? "numeric" : "decimal"
  const generatedId = React.useId()
  const inputId = inputProps.id ?? generatedId

  // Latest value, updated synchronously so repeated steps between renders build on each other.
  const valueRef = React.useRef(currentValue)
  valueRef.current = currentValue

  const setValue = React.useCallback((next: number | null) => {
    valueRef.current = next
    if (!isControlled) setUncontrolledValue(next)
    onValueChange?.(next)
  }, [isControlled, onValueChange])

  const normalize = React.useCallback((rawValue: number, clamp: boolean) => {
    const clamped = clamp
      ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rawValue))
      : rawValue
    const rounded = roundedToStep(clamped, actualStep, min ?? 0)
    return clamp
      ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rounded))
      : rounded
  }, [actualStep, max, min])

  const commit = React.useCallback((raw: string, reason: CommitReason) => {
    if (!raw.trim()) {
      setParseInvalid(false)
      setRangeInvalid(false)
      setDraft("")
      if (currentValue !== null && !wasClearedRef.current) setValue(null)
      wasClearedRef.current = true
      if (reason === "blur") setEditing(false)
      return
    }

    const parsed = parseLocalizedNumber(raw, locale)
    if (parsed === null || Number.isNaN(parsed)) {
      setParseInvalid(true)
      setRangeInvalid(false)
      if (reason === "blur") setEditing(false)
      return
    }

    const outOfRange = (min !== undefined && parsed < min) || (max !== undefined && parsed > max)
    if (reason === "blur" && !clampOnBlur && outOfRange) {
      setParseInvalid(false)
      setRangeInvalid(true)
      setEditing(false)
      return
    }

    const next = normalize(parsed, true)
    setValue(next)
    setDraft(formatEditingNumber(next, locale, formatOptions))
    setParseInvalid(false)
    setRangeInvalid(false)
    wasClearedRef.current = false
    if (reason === "blur") setEditing(false)
  }, [clampOnBlur, currentValue, formatOptions, locale, max, min, normalize, setValue])

  const stepValue = React.useCallback((direction: -1 | 1, amount = actualStep) => {
    if (disabled || readOnly) return
    const typed = editing && !parseInvalid && !rangeInvalid ? parseLocalizedNumber(draft, locale) : null
    const base = typeof typed === "number" && Number.isFinite(typed)
      ? typed
      : valueRef.current ?? (direction > 0 ? (min ?? 0) - amount : (max ?? min ?? 0) + amount)
    const next = normalize(base + direction * amount, true)
    if (next === valueRef.current) return
    setValue(next)
    setDraft(formatEditingNumber(next, locale, formatOptions))
    // Only switch to the raw editing text while the input has focus; a step button press keeps the formatted display.
    setEditing(typeof document !== "undefined" && document.activeElement === inputRef.current)
    setParseInvalid(false)
    setRangeInvalid(false)
    wasClearedRef.current = false
  }, [actualStep, disabled, draft, editing, formatOptions, locale, max, min, normalize, parseInvalid, rangeInvalid, readOnly, setValue])

  // The repeat timer reads the latest stepValue through a ref so each tick steps from the current value.
  const stepValueRef = React.useRef(stepValue)
  React.useLayoutEffect(() => {
    stepValueRef.current = stepValue
  })

  const clearRepeat = React.useCallback(() => {
    if (repeatDelayRef.current !== undefined) window.clearTimeout(repeatDelayRef.current)
    if (repeatIntervalRef.current !== undefined) window.clearInterval(repeatIntervalRef.current)
    repeatDelayRef.current = undefined
    repeatIntervalRef.current = undefined
  }, [])

  React.useEffect(() => clearRepeat, [clearRepeat])

  const startRepeat = (direction: -1 | 1) => {
    clearRepeat()
    didRepeatRef.current = false
    repeatDelayRef.current = window.setTimeout(() => {
      didRepeatRef.current = true
      stepValueRef.current(direction)
      repeatIntervalRef.current = window.setInterval(() => stepValueRef.current(direction), 100)
    }, 450)
  }

  const stopRepeat = () => {
    clearRepeat()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || disabled || readOnly) return

    if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault()
      const direction = event.key === "ArrowUp" || event.key === "PageUp" ? 1 : -1
      const amount = event.key.startsWith("Page") ? actualLargeStep : actualStep
      stepValue(direction, amount)
    } else if (event.key === "Home" && min !== undefined) {
      event.preventDefault()
      const next = normalize(min, true)
      setValue(next)
      setDraft(formatEditingNumber(next, locale, formatOptions))
      setEditing(true)
      setParseInvalid(false)
      setRangeInvalid(false)
    } else if (event.key === "End" && max !== undefined) {
      event.preventDefault()
      const next = normalize(max, true)
      setValue(next)
      setDraft(formatEditingNumber(next, locale, formatOptions))
      setEditing(true)
      setParseInvalid(false)
      setRangeInvalid(false)
    } else if (event.key === "Enter") {
      event.preventDefault()
      commit(draft, "enter")
    }
  }

  const buttonDisabled = (direction: -1 | 1) => disabled || readOnly ||
    (direction < 0 && currentValue !== null && currentValue <= (min ?? Number.NEGATIVE_INFINITY)) ||
    (direction > 0 && currentValue !== null && currentValue >= (max ?? Number.POSITIVE_INFINITY))

  const renderStepButton = (direction: -1 | 1) => {
    const label = direction < 0 ? decrementLabel : incrementLabel
    const Icon = direction < 0 ? IconChevronDown : IconChevronUp
    return (
      <Button
        key={direction}
        aria-label={label}
        aria-controls={inputId}
        className={stepButtonClassName}
        disabled={buttonDisabled(direction)}
        iconOnly
        onClick={() => {
          if (didRepeatRef.current) {
            didRepeatRef.current = false
            return
          }
          stepValue(direction)
        }}
        onPointerDown={() => startRepeat(direction)}
        onPointerUp={stopRepeat}
        onPointerCancel={stopRepeat}
        onPointerLeave={stopRepeat}
        size="sm"
        tabIndex={-1}
        type="button"
        variant="ghost"
      >
        <Icon size={16} aria-hidden="true" className="size-4 shrink-0" />
      </Button>
    )
  }

  return (
    <div
      data-slot="number-input"
      data-size={size}
      data-read-only={readOnly || undefined}
      className={cn(numberInputVariants({ size }), className)}
      onPointerDown={(event) => {
        const target = event.target as HTMLElement
        if (target.closest("button, input, a, select, textarea")) return
        event.preventDefault()
        inputRef.current?.focus()
      }}
    >
      {leadingText != null && <span data-slot="number-input-leading" className="shrink-0">{leadingText}</span>}
      <input
        {...inputProps}
        ref={inputRef}
        id={inputId}
        data-slot="number-input-input"
        data-size={size}
        type="text"
        inputMode={inputMode}
        role="spinbutton"
        aria-valuenow={currentValue ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={currentValue == null ? undefined : formatNumber(currentValue, locale, formatOptions)}
        aria-invalid={isInvalid || undefined}
        value={visibleValue}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        className={inputClassName}
        onFocus={(event) => {
          setDraft(currentValue == null ? "" : formatEditingNumber(currentValue, locale, formatOptions))
          setEditing(true)
          setParseInvalid(false)
          setRangeInvalid(false)
          onFocus?.(event)
        }}
        onChange={(event) => {
          const next = event.currentTarget.value
          setDraft(next)
          setEditing(true)
          setParseInvalid(false)
          setRangeInvalid(false)
          if (next.trim()) {
            wasClearedRef.current = false
          } else if (!wasClearedRef.current) {
            setValue(null)
            wasClearedRef.current = true
          }
        }}
        onBlur={(event) => {
          commit(draft, "blur")
          onBlur?.(event)
        }}
        onKeyDown={handleKeyDown}
      />
      {trailingText != null && <span data-slot="number-input-trailing" className="shrink-0">{trailingText}</span>}
      {showStepButtons && !readOnly && (
        <span data-slot="number-input-buttons" className="flex h-full flex-col-reverse pointer-coarse:flex-row">
          {renderStepButton(-1)}
          {renderStepButton(1)}
        </span>
      )}
      {name && <input type="hidden" name={name} value={currentValue ?? ""} disabled={disabled} />}
    </div>
  )
}

export { NumberInput, numberInputVariants, type NumberInputProps }
