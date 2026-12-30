"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { IconMinus, IconPlus } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentNumber } from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldDataDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/counter.spec.json. Minus, the value, then plus, only as wide as the count.
const counterVariants = cva(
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

const valueClassName = [
  "h-full w-12 bg-transparent text-center font-sans text-input text-text-primary tabular-nums outline-hidden",
  "disabled:text-text-disabled read-only:text-text-secondary",
].join(" ")

const stepButtonClassName = [
  "relative inline-flex h-full aspect-square shrink-0 items-center justify-center",
  "rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]",
  "bg-accent-muted text-text-on-muted [&_svg]:pointer-events-none [&_svg]:shrink-0",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover active:overlay-pressed outline-hidden focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:bg-background-disabled disabled:text-icon-disabled disabled:[&_svg]:text-icon-disabled",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

type CounterProps = VariantProps<typeof counterVariants> & {
  id?: string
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
  className?: string
}

function decimalPlaces(value: number) {
  const text = String(value).toLowerCase()
  const mark = text.indexOf(`e${String.fromCharCode(45)}`)
  if (mark >= 0) return Number(text.slice(mark + 2))
  return text.split(".")[1]?.length ?? 0
}

function roundedToStep(value: number, step: number, origin: number) {
  const places = Math.min(
    12,
    Math.max(decimalPlaces(step), decimalPlaces(origin)),
  )
  const factor = 10 ** places
  const scaledStep = step * factor
  const rounded =
    Math.round((value * factor - origin * factor) / scaledStep) * scaledStep +
    origin * factor
  return Number((rounded / factor).toFixed(places))
}

function formatCount(value: number) {
  return Object.is(value, -0) ? "0" : String(value)
}

function parseCount(raw: string): number | null {
  const text = raw.trim()
  if (!text) return null
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return Number.NaN
  const value = Number(text)
  return Number.isFinite(value) ? value : Number.NaN
}

function Counter({
  className,
  size = "md",
  id: idProp,
  value,
  defaultValue = 0,
  onValueChange,
  min = 0,
  max,
  step = 1,
  disabled = false,
  readOnly = false,
  invalid = false,
  required = false,
  name,
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
}: CounterProps & React.AriaAttributes) {
  const generatedId = React.useId()
  const id = idProp ?? generatedId
  const clamp = React.useCallback(
    (next: number) => {
      const stepped = roundedToStep(next, step, min)
      const low = Math.max(min, stepped)
      return max === undefined ? low : Math.min(max, low)
    },
    [max, min, step],
  )
  const isControlled = value !== undefined
  const [uncontrolled, setUncontrolled] = React.useState(() =>
    clamp(defaultValue),
  )
  const current = clamp(isControlled ? value : uncontrolled)
  const valueRef = React.useRef(current)
  valueRef.current = current
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [draft, setDraft] = React.useState<string | null>(null)
  if (step <= 0) throw new RangeError("Counter step must be greater than 0")
  if (max !== undefined && max <= min)
    throw new RangeError("Counter max must be greater than min")

  const iconSize = size === "xl" ? 20 : 16
  const iconClassName = size === "xl" ? "size-icon-lg" : "size-icon-md"
  const inputMode = Number.isInteger(step) && min >= 0 ? "numeric" : "decimal"
  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true"

  const apply = (next: number) => {
    const resolved = clamp(next)
    setDraft(null)
    if (Object.is(resolved, valueRef.current)) return
    valueRef.current = resolved
    if (!isControlled) setUncontrolled(resolved)
    onValueChange?.(resolved)
  }

  const commit = (text: string) => {
    const parsed = parseCount(text)
    if (parsed == null || Number.isNaN(parsed)) {
      setDraft(null)
      return
    }
    apply(parsed)
  }

  const stepBy = (direction: -1 | 1) => {
    const parsed = draft == null ? valueRef.current : parseCount(draft)
    const base =
      parsed == null || Number.isNaN(parsed) ? valueRef.current : parsed
    apply(base + direction * step)
  }

  useAgentNumber({
    kind: "counter",
    elementRef: inputRef,
    inputRef,
    value: current,
    min,
    max,
    step,
    readOnly,
    set: (next) => {
      if (next !== null) apply(next)
    },
    stepBy,
    clearable: false,
  })

  const atMin = current <= min
  const atMax = max !== undefined && current >= max

  const renderStep = (direction: -1 | 1) => {
    const label = direction < 0 ? decrementLabel : incrementLabel
    const Icon = direction < 0 ? IconMinus : IconPlus
    return (
      <button
        type="button"
        data-slot={direction < 0 ? "decrement" : "increment"}
        aria-label={label}
        aria-controls={id}
        tabIndex={-1}
        disabled={disabled || (direction < 0 ? atMin : atMax)}
        className={cn(
          stepButtonClassName,
          size === "xl" && "[&_svg]:size-icon-lg",
        )}
        onPointerDown={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
        onClick={() => stepBy(direction)}
      >
        <Icon size={iconSize} aria-hidden="true" className={iconClassName} />
      </button>
    )
  }

  return (
    <div
      data-slot="counter"
      data-size={size}
      data-disabled={disabled || undefined}
      data-read-only={readOnly || undefined}
      className={cn(counterVariants({ size }), className)}
    >
      {readOnly ? null : renderStep(-1)}
      <input
        ref={inputRef}
        id={id}
        data-slot="counter-value"
        data-size={size}
        type="text"
        inputMode={inputMode}
        role="spinbutton"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={describedBy}
        aria-invalid={isInvalid || undefined}
        aria-valuenow={current}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={formatCount(current)}
        className={valueClassName}
        value={draft ?? formatCount(current)}
        disabled={disabled}
        readOnly={readOnly}
        required={required || undefined}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (disabled || readOnly) return
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault()
            stepBy(event.key === "ArrowUp" ? 1 : -1)
          } else if (event.key === "Home") {
            event.preventDefault()
            apply(min)
          } else if (event.key === "End" && max !== undefined) {
            event.preventDefault()
            apply(max)
          } else if (event.key === "Enter") {
            event.preventDefault()
            commit(event.currentTarget.value)
          }
        }}
      />
      {readOnly ? null : renderStep(1)}
      {name ? (
        <input
          type="hidden"
          name={name}
          value={current}
          disabled={disabled || undefined}
        />
      ) : null}
    </div>
  )
}

export { Counter, counterVariants, type CounterProps }
