"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { IconStar, IconStarFilled } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentControl } from "@/registry/werewolf/lib/agent-control"

// Token bindings mirror components/rating.spec.json. Half-step choices are adjacent radio regions in each star's target cell.
const ratingRootClassName = "flex w-fit items-center gap-xs"
const ratingItemClassName = [
  "relative inline-flex size-4 min-h-(--size-target-min) min-w-(--size-target-min) shrink-0 items-center justify-center rounded-inner",
  "in-data-read-only:min-h-(--size-target-min)",
].join(" ")
const ratingOptionClassName = [
  "absolute inset-y-0 w-1/2 border-0 bg-transparent outline-hidden",
  "focus-visible:focus-ring disabled:pointer-events-none",
].join(" ")
const ratingGlyphClassName = [
  "stroke-icon-secondary transition-[fill,stroke] duration-fast ease-standard",
  "in-data-[state=checked]:fill-warning in-data-[state=checked]:stroke-warning",
  "in-data-[state=hovered]:fill-warning in-data-[state=hovered]:stroke-warning",
  "in-data-[state=disabled]:stroke-icon-disabled",
  "in-data-[state=checkedhover]:fill-warning in-data-[state=checkedhover]:stroke-warning",
  "in-data-[state=checkeddisabled]:fill-icon-disabled in-data-[state=checkeddisabled]:stroke-icon-disabled",
].join(" ")

type AccessibleGroupName =
  | {
      "aria-label": string
    }
  | {
      "aria-labelledby": string
    }
type ReadOnlyName = { readOnly: true }
type AccessibleNameProps = AccessibleGroupName | ReadOnlyName

type RatingProps = Omit<
  React.ComponentProps<typeof RadioGroupPrimitive.Root>,
  "value" | "defaultValue" | "onValueChange" | "name" | "required" | "disabled" | "dir" | "asChild"
> &
  {
    value?: number
    defaultValue?: number
    onValueChange?: (value: number) => void
    max?: number
    size?: "sm" | "md" | "lg"
    readOnly?: boolean
    disabled?: boolean
    name?: string
    required?: boolean
    itemLabel?: (value: number, max: number) => string
    valueText?: (value: number, max: number) => string
    allowHalf?: boolean
    locale?: string
    dir?: "ltr" | "rtl"
  } & AccessibleNameProps

function useRatingLocale(locale: string | undefined) {
  const [documentLocale, setDocumentLocale] = React.useState("en")
  React.useEffect(() => {
    if (!locale && document.documentElement.lang) setDocumentLocale(document.documentElement.lang)
  }, [locale])
  return locale ?? documentLocale
}

function formatRatingNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)
}

function defaultItemLabel(value: number, max: number, locale: string) {
  const formatted = formatRatingNumber(value, locale)
  const formattedMax = formatRatingNumber(max, locale)
  return locale.toLowerCase().startsWith("vi") ? `${formatted} trên ${formattedMax} sao` : `${formatted} of ${formattedMax} stars`
}

function defaultValueText(value: number, max: number, locale: string) {
  if (value === 0) return locale.toLowerCase().startsWith("vi") ? "Chưa có đánh giá" : "No rating yet"
  const formatted = formatRatingNumber(value, locale)
  const formattedMax = formatRatingNumber(max, locale)
  return locale.toLowerCase().startsWith("vi")
    ? `Đánh giá ${formatted} trên ${formattedMax} sao`
    : `Rated ${formatted} of ${formattedMax} stars`
}

function RatingStar({ index, fraction, size, rtl, disabled }: {
  index: number
  fraction: number
  size: number
  rtl: boolean
  disabled: boolean
}) {
  const generatedId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const fillId = `rf${generatedId}i${index}`
  const partial = fraction > 0 && fraction < 1
  return (
    <span data-slot="rating-icon" aria-hidden="true">
      {partial ? (
        <IconStar
          size={size}
          className={ratingGlyphClassName}
          fill={`url(#${fillId})`}
          style={{ color: disabled ? "var(--color-icon-disabled)" : "var(--color-warning)", fill: `url(#${fillId})` }}
        >
          <defs>
            <linearGradient id={fillId} x1={rtl ? "1" : "0"} x2={rtl ? "0" : "1"} y1="0" y2="0">
              <stop offset={`${fraction * 100}%`} stopColor="currentColor" />
              <stop offset={`${fraction * 100}%`} stopColor="transparent" />
            </linearGradient>
          </defs>
        </IconStar>
      ) : fraction >= 1 ? (
        <IconStarFilled size={size} className={ratingGlyphClassName} />
      ) : (
        <IconStar size={size} className={ratingGlyphClassName} />
      )}
    </span>
  )
}

function Rating({
  value,
  defaultValue = 0,
  onValueChange,
  max = 5,
  size = "md",
  readOnly = false,
  disabled = false,
  name,
  required = false,
  itemLabel,
  valueText,
  allowHalf = false,
  locale,
  dir,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  ...rootProps
}: RatingProps) {
  if (!Number.isInteger(max) || max < 1 || max > 10) throw new RangeError("Rating max must be an integer from 1 to 10")

  const localeName = useRatingLocale(locale)
  const controlled = value !== undefined
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const selectedValue = controlled ? value : uncontrolledValue
  const [hoverValue, setHoverValue] = React.useState<number | null>(null)
  const [documentDirection, setDocumentDirection] = React.useState<"ltr" | "rtl">("ltr")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const rtl = (dir ?? documentDirection) === "rtl"

  React.useEffect(() => {
    if (dir) {
      setDocumentDirection(dir)
      return
    }
    const parent = rootRef.current?.parentElement
    const direction = parent ? window.getComputedStyle(parent).direction : document.documentElement.dir
    setDocumentDirection(direction === "rtl" ? "rtl" : "ltr")
  }, [dir])

  const isStepValid = (next: number) => {
    const step = allowHalf ? 0.5 : 1
    return Number.isFinite(next) && next >= 0 && next <= max && Math.abs(next / step - Math.round(next / step)) < 1e-8
  }
  if (!isStepValid(selectedValue) && !readOnly) {
    throw new RangeError(`Rating value must be between 0 and ${max} in ${allowHalf ? "half" : "whole"} steps`)
  }
  if (!Number.isFinite(selectedValue) || selectedValue < 0 || selectedValue > max) {
    throw new RangeError(`Rating value must be between 0 and ${max}`)
  }

  const commit = (next: number) => {
    if (next === selectedValue) return
    if (!controlled) setUncontrolledValue(next)
    onValueChange?.(next)
  }
  useAgentControl({
    kind: "rating",
    element: () => rootRef.current,
    state: () => ({ value: selectedValue, max, step: allowHalf ? 0.5 : 1, ...(readOnly ? { readOnly: true } : {}) }),
    actions: readOnly
      ? {}
      : {
          setValue: ({ value: next }) => {
            if (typeof next !== "number" || !isStepValid(next)) {
              throw new Error(`Expected a number from 0 to ${max} in ${allowHalf ? "half" : "whole"} steps.`)
            }
            flushSync(() => commit(next))
          },
        },
  })
  const stepsPerStar = allowHalf ? 2 : 1
  const stepSize = allowHalf ? 0.5 : 1
  const values = Array.from({ length: max * stepsPerStar }, (_, index) => (index + 1) * stepSize)
  const starSize = size === "lg" ? 20 : 16
  const formatItem = itemLabel ?? ((next: number, total: number) => defaultItemLabel(next, total, localeName))
  const formatValue = valueText ?? ((next: number, total: number) => defaultValueText(next, total, localeName))

  const stars = Array.from({ length: max }, (_, index) => {
    const starValue = index + 1
    const selectedFraction = Math.max(0, Math.min(1, selectedValue - index))
    const shownValue = hoverValue ?? selectedValue
    const shownFraction = Math.max(0, Math.min(1, shownValue - index))
    const isChecked = selectedFraction > 0 && shownFraction > 0
    const isHovered = hoverValue !== null && shownFraction > 0

    return (
      <span
        key={starValue}
        data-slot="rating-item"
        className={cn(ratingItemClassName, size === "lg" && "size-5")}
        data-state={
          disabled && isChecked
            ? "checkeddisabled"
            : disabled
              ? "disabled"
              : isChecked && isHovered
                ? "checkedhover"
                : isHovered
                  ? "hovered"
                  : isChecked
                    ? "checked"
                    : "default"
        }
      >
        <RatingStar
          index={index}
          fraction={shownFraction}
          size={starSize}
          rtl={rtl}
          disabled={disabled}
        />
        {!readOnly &&
          values
            .filter((next) => Math.ceil(next) === starValue)
            .map((next) => {
              const isLowerHalf = allowHalf && next < starValue
              return (
                <RadioGroupPrimitive.Item
                  key={next}
                  value={String(next)}
                  aria-label={formatItem(next, max)}
                  data-slot="rating-option"
                  className={cn(
                    ratingOptionClassName,
                    isLowerHalf ? "start-0" : "end-0",
                    !allowHalf && "start-0 w-full"
                  )}
                  onPointerEnter={() => !disabled && setHoverValue(next)}
                  onFocus={() => setHoverValue(null)}
                />
              )
            })}
      </span>
    )
  })

  if (readOnly) {
    return (
      <div
        ref={rootRef}
        {...rootProps}
        dir={dir ?? documentDirection}
        role="img"
        aria-label={formatValue(selectedValue, max)}
        data-slot="rating"
        data-read-only="true"
        className={cn(ratingRootClassName, className)}
      >
        {stars}
      </div>
    )
  }

  return (
    <RadioGroupPrimitive.Root
      ref={rootRef}
      {...rootProps}
      dir={dir ?? documentDirection}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      name={name}
      required={required}
      disabled={disabled}
      value={selectedValue === 0 ? "" : String(selectedValue)}
      onValueChange={(next) => {
        const numericValue = Number(next)
        if (isStepValid(numericValue)) commit(numericValue)
      }}
      onKeyDownCapture={(event) => {
        rootProps.onKeyDownCapture?.(event)
        if (event.defaultPrevented) return
        if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return
        if (event.key !== "Home" && event.key !== "End") return
        if (disabled) return
        event.preventDefault()
        const next = event.key === "Home" ? values[0] : values[values.length - 1]
        commit(next)
        // Roving tabindex: focus follows the new value so the next Tab stop and arrow keys start from it.
        rootRef.current?.querySelector<HTMLElement>(`[data-slot="rating-option"][value="${next}"]`)?.focus()
      }}
      data-slot="rating"
      onPointerLeave={(event) => {
        rootProps.onPointerLeave?.(event)
        setHoverValue(null)
      }}
      className={cn(ratingRootClassName, className)}
    >
      {stars}
    </RadioGroupPrimitive.Root>
  )
}

export {
  Rating,
  ratingGlyphClassName,
  ratingItemClassName,
  ratingOptionClassName,
  ratingRootClassName,
  type RatingProps,
}
