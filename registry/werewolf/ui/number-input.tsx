"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { cva, type VariantProps } from "class-variance-authority"
import { IconChevronDown, IconChevronUp, IconRuler3 } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { inputTextDisabledClassName, inputTextVariants } from "@/registry/werewolf/ui/input"
import { createStepButtons } from "@/registry/werewolf/lib/number-input-hold"
import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentNumber } from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldDataDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/number-input.spec.json. The root owns the field box; the nested text input stays
// transparent and lets the root show its focus, disabled, invalid and read-only states.
const numberInputVariants = cva(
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
  }
)

const inputClassName = [
  "h-full min-w-0 flex-1 bg-transparent px-sm text-start font-sans text-input text-text-primary tabular-nums outline-hidden",
  "placeholder:text-text-secondary disabled:text-text-disabled read-only:text-text-secondary",
].join(" ")

// One step per 8px. Shift quadruples that distance. Vertical travel slows the drag: 48px away doubles the
// distance per step, so a long drag can stay precise without a second control. Alt steps by largeStep instead.
const SCRUB_PIXELS_PER_STEP = 8
const SCRUB_FINE = 4
const SCRUB_VERTICAL_RANGE = 48
const SCRUB_CLICK_SLOP = 4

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
const scrubCursorClassName = "cursor-ew-resize"

const scrubberClassName = [
  "relative flex h-full w-5 shrink-0 touch-none select-none items-center justify-center pointer-coarse:w-(--size-target-min)",
  "rounded-inner text-icon-secondary transition-control duration-fast ease-standard",
  "in-data-disabled:text-icon-disabled",
  "in-data-dragging:text-icon-primary",
  // The handle is shorter than the touch target on sm and md, so the hit area grows without changing the icon.
  "before:absolute before:top-1/2 before:left-1/2 before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

const stepButtonClassName = [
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
const stepButtonsClassName = [
  // 32px wide, so a pill radius clips the corner and not the chevrons. The lines match the field edge.
  "relative flex h-full w-8 shrink-0 flex-col-reverse border-s border-border-strong pointer-coarse:w-(--size-target-min)",
  "before:pointer-events-none before:absolute before:inset-x-0 before:top-1/2 before:z-base before:h-px before:-translate-y-1/2 before:border-t before:border-border-strong",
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
    scrub?: boolean
    decrementLabel?: string
    incrementLabel?: string
    locale?: string
    formatOptions?: Intl.NumberFormatOptions
    leadingText?: React.ReactNode
    trailingText?: React.ReactNode
  }

type CommitReason = "enter" | "blur"

type ScrubSession = {
  pointerId: number
  lastX: number
  lastY: number
  startX: number
  startY: number
  pending: number
  base: number | null
  startValue: number | null
  startDraft: string | null
  startInvalid: boolean
  asked: number | null
  moved: boolean
  shift: boolean
  alt: boolean
  direction: 1 | -1
  cursor: string
  userSelect: string
}

type ScrubBag = {
  session: ScrubSession
  move: (event: PointerEvent) => void
  up: (event: PointerEvent) => void
  key: (event: KeyboardEvent) => void
}

const MINUS = String.fromCharCode(45)

function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, options).format(value)
}

function formatEditingNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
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
  scrub = false,
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  locale: localeProp,
  formatOptions,
  leadingText,
  trailingText,
  "aria-invalid": ariaInvalidProp,
  "aria-describedby": describedBy,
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
  const [focused, setFocused] = React.useState(false)
  // Typed text that is not committed yet, or that could not be. null shows the value the app holds.
  const [draft, setDraft] = React.useState<string | null>(null)
  const [draftInvalid, setDraftInvalid] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [scrubbing, setScrubbing] = React.useState(false)
  const scrubBagRef = React.useRef<ScrubBag | null>(null)
  const suppressBlurCommitRef = React.useRef(false)
  const releaseScrubRef = React.useRef<(revert: boolean) => void>(() => {})

  if (min !== undefined && max !== undefined && max <= min) {
    throw new RangeError("NumberInput max must be greater than min")
  }

  const actualStep = step > 0 && Number.isFinite(step) ? step : 1
  const actualLargeStep = largeStep !== undefined && largeStep > 0 && Number.isFinite(largeStep) ? largeStep : actualStep * 10
  const formattedValue = currentValue == null ? "" : formatNumber(currentValue, locale, formatOptions)
  const visibleValue = draft ?? (focused && currentValue != null ? formatEditingNumber(currentValue, locale, formatOptions) : formattedValue)
  const isInvalid = invalid || Boolean(ariaInvalidProp) || draftInvalid
  const inputMode = Number.isInteger(actualStep) && min !== undefined && min >= 0 ? "numeric" : "decimal"
  const generatedId = React.useId()
  const leadingTextId = React.useId()
  const trailingTextId = React.useId()
  const inputId = inputProps.id ?? generatedId
  const describedByAll = [describedBy, leadingText ? leadingTextId : undefined, trailingText ? trailingTextId : undefined]
    .filter(Boolean)
    .join(" ")
  const textClassName = (position: "leading" | "trailing") =>
    cn(inputTextVariants({ position, size }), disabled && inputTextDisabledClassName)

  // The value the app holds. An uncontrolled field updates it at once; a controlled one waits for the app.
  const valueRef = React.useRef(currentValue)
  valueRef.current = currentValue

  const setValue = React.useCallback((next: number | null) => {
    if (!isControlled) {
      valueRef.current = next
      setUncontrolledValue(next)
    }
    onValueChange?.(next)
  }, [isControlled, onValueChange])

  const clearDraft = React.useCallback(() => {
    setDraft(null)
    setDraftInvalid(false)
  }, [])

  // Every committed change goes through here, so the field then shows what the app holds.
  const settle = React.useCallback((next: number | null) => {
    setValue(next)
    clearDraft()
  }, [clearDraft, setValue])

  const normalize = React.useCallback((rawValue: number, clamp: boolean) => {
    const clamped = clamp
      ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rawValue))
      : rawValue
    const rounded = roundedToStep(clamped, actualStep, min ?? 0)
    return clamp
      ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rounded))
      : rounded
  }, [actualStep, max, min])

  const commit = React.useCallback((reason: CommitReason) => {
    // Without typed text there is nothing to commit. A cleared field already reported null as it was cleared.
    if (draft === null) return
    if (disabled || readOnly || !draft.trim()) {
      clearDraft()
      return
    }

    const parsed = parseLocalizedNumber(draft, locale)
    const outOfRange = parsed !== null && ((min !== undefined && parsed < min) || (max !== undefined && parsed > max))
    if (parsed === null || Number.isNaN(parsed) || (reason === "blur" && !clampOnBlur && outOfRange)) {
      setDraftInvalid(true)
      return
    }

    settle(normalize(parsed, true))
  }, [clampOnBlur, clearDraft, disabled, draft, locale, max, min, normalize, readOnly, settle])

  const stepValue = React.useCallback((direction: -1 | 1, amount = actualStep) => {
    if (disabled || readOnly) return
    const typed = draft !== null && !draftInvalid ? parseLocalizedNumber(draft, locale) : null
    const base = typeof typed === "number" && Number.isFinite(typed)
      ? typed
      : valueRef.current ?? (direction > 0 ? (min ?? 0) - amount : (max ?? min ?? 0) + amount)
    const next = normalize(base + direction * amount, true)
    if (next === valueRef.current) return
    settle(next)
  }, [actualStep, disabled, draft, draftInvalid, locale, max, min, normalize, readOnly, settle])

  const rootRef = React.useRef<HTMLDivElement>(null)
  useAgentNumber({
    kind: "numberinput",
    elementRef: rootRef,
    inputRef,
    value: currentValue,
    min,
    max,
    step: actualStep,
    readOnly,
    // The value an agent gives lands as a typed value followed by Enter: clamped and rounded to the step.
    set: (next) => {
      if (next !== null) settle(normalize(next, true))
      else if (currentValue !== null) settle(null)
      else clearDraft()
    },
    stepBy: (direction) => stepValue(direction),
    clearable: true,
  })

  // The repeat timer reads the latest stepValue through a ref so each tick steps from the current value.
  const stepValueRef = React.useRef(stepValue)
  React.useLayoutEffect(() => {
    stepValueRef.current = stepValue
  })

  // flushSync draws the app's answer before the next step reads it, however busy React is.
  const [stepButtons] = React.useState(() => createStepButtons(direction => flushSync(() => stepValueRef.current(direction))))
  React.useEffect(() => stepButtons.cancel, [stepButtons])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    // While an input method composes, Enter and the arrows belong to it.
    if (event.defaultPrevented || disabled || readOnly || event.nativeEvent.isComposing || event.keyCode === 229) return

    if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault()
      const direction = event.key === "ArrowUp" || event.key === "PageUp" ? 1 : -1
      const amount = event.key.startsWith("Page") ? actualLargeStep : actualStep
      stepValue(direction, amount)
    } else if (event.key === "Home" && min !== undefined) {
      event.preventDefault()
      settle(normalize(min, true))
    } else if (event.key === "End" && max !== undefined) {
      event.preventDefault()
      settle(normalize(max, true))
    } else if (event.key === "Enter") {
      event.preventDefault()
      commit("enter")
    }
  }

  const buttonDisabled = (direction: -1 | 1) => disabled || readOnly ||
    (direction < 0 && currentValue !== null && currentValue <= (min ?? Number.NEGATIVE_INFINITY)) ||
    (direction > 0 && currentValue !== null && currentValue >= (max ?? Number.POSITIVE_INFINITY))

  // Latest math for a drag that outlives the render it started on. A parent setState during the drag
  // must not leave the pointer listener on the previous min, max or step.
  const scrubApiRef = React.useRef({
    normalize,
    setValue,
    settle,
    min,
    max,
    actualStep,
    actualLargeStep,
    readOnly,
  })
  scrubApiRef.current = {
    normalize,
    setValue,
    settle,
    min,
    max,
    actualStep,
    actualLargeStep,
    readOnly,
  }

  releaseScrubRef.current = (revert) => {
    const bag = scrubBagRef.current
    if (!bag) return
    scrubBagRef.current = null
    document.removeEventListener("pointermove", bag.move)
    document.removeEventListener("pointerup", bag.up)
    document.removeEventListener("pointercancel", bag.up)
    document.removeEventListener("keydown", bag.key, true)
    document.body.style.cursor = bag.session.cursor
    document.body.style.userSelect = bag.session.userSelect
    suppressBlurCommitRef.current = false
    if (inputRef.current) inputRef.current.readOnly = scrubApiRef.current.readOnly
    setScrubbing(false)
    if (!revert) return
    // Because Escape undoes only the drag, an uncommitted draft from before the press is restored with the value.
    // A drag that never asked for another value has none to undo, unless the app changed it meanwhile.
    const { asked, startValue } = bag.session
    if (asked !== startValue || valueRef.current !== startValue) scrubApiRef.current.setValue(startValue)
    setDraft(bag.session.startDraft)
    setDraftInvalid(bag.session.startInvalid)
  }

  React.useEffect(() => () => releaseScrubRef.current(false), [])

  const onScrubPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || disabled || readOnly || scrubBagRef.current) return
    event.preventDefault()
    event.stopPropagation()
    const typed = draft !== null && !draftInvalid ? parseLocalizedNumber(draft, locale) : null
    const origin = typeof typed === "number" && Number.isFinite(typed) ? typed : valueRef.current
    suppressBlurCommitRef.current = true
    const input = inputRef.current
    if (input) {
      input.readOnly = true
      // Blur would leave typed text behind in an unfocused field, and the focus after a click would drop it.
      if (draft === null && (event.target as HTMLElement).closest("input") && document.activeElement === input) {
        input.blur()
      }
    }
    const session: ScrubSession = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      pending: 0,
      base: origin,
      startValue: valueRef.current,
      startDraft: draft,
      startInvalid: draftInvalid,
      asked: valueRef.current,
      moved: false,
      shift: event.shiftKey,
      alt: event.altKey,
      direction: scrubDirection(event.currentTarget),
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    }
    // Once past the click slop the press is a drag, also if the pointer comes back.
    const reach = (pointer: PointerEvent) => (session.moved ||= Math.abs(pointer.clientX - session.startX) >= SCRUB_CLICK_SLOP
      || Math.abs(pointer.clientY - session.startY) >= SCRUB_CLICK_SLOP)
    // The pointer leaves the handle on a long drag, so document listeners follow it: pointer capture is missing in some environments.
    const move = (pointer: PointerEvent) => {
      const bag = scrubBagRef.current
      if (!bag || pointer.pointerId !== bag.session.pointerId) return
      const api = scrubApiRef.current
      const current = bag.session
      reach(pointer)
      // Because a leftover fraction of step must not become a fraction of largeStep, Alt drops the fraction.
      if (pointer.altKey !== current.alt) {
        current.pending = 0
        current.alt = pointer.altKey
      }
      current.shift = pointer.shiftKey
      const deltaX = pointer.clientX - current.lastX
      current.lastX = pointer.clientX
      current.lastY = pointer.clientY
      if (deltaX === 0) return
      // Travel past a bound is not owed: it would have to be dragged back before the value moved again.
      if (current.base === (current.pending > 0 ? api.max : api.min)) current.pending = 0
      const pixels = scrubPixelsPerStep(current.shift, pointer.clientY - current.startY)
      current.pending += (deltaX * current.direction) / pixels
      const whole = Math.trunc(current.pending)
      if (whole === 0) return
      current.pending -= whole
      const stepSize = scrubStepSize(current.alt, api.actualStep, api.actualLargeStep)
      // An empty field has no number yet, so the drag measures from min, or from 0 when min is unset.
      const base = current.base ?? (api.min ?? 0)
      const next = api.normalize(base + whole * stepSize, true)
      if (Object.is(next, current.base)) {
        // Overscroll must not stick, otherwise the drag back has to eat the leftover fraction before the value moves.
        current.pending = 0
        return
      }
      current.base = next
      current.asked = next
      api.settle(next)
    }
    const up = (pointer: PointerEvent) => {
      const bag = scrubBagRef.current
      if (!bag || pointer.pointerId !== bag.session.pointerId) return
      const moved = reach(pointer)
      releaseScrubRef.current(false)
      // A press that never becomes a drag focuses the field, so a click on the value or the icon still starts typing.
      if (!moved && pointer.type !== "pointercancel") inputRef.current?.focus()
    }
    const key = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== "Escape") return
      keyEvent.preventDefault()
      keyEvent.stopPropagation()
      releaseScrubRef.current(true)
    }
    scrubBagRef.current = { session, move, up, key }
    document.body.style.cursor = "ew-resize"
    document.body.style.userSelect = "none"
    setScrubbing(true)
    document.addEventListener("pointermove", move)
    document.addEventListener("pointerup", up)
    document.addEventListener("pointercancel", up)
    document.addEventListener("keydown", key, true)
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Because pointer capture throws when the environment has none, and the document listeners still follow the drag.
    }
  }

  const showScrubber = scrub && !readOnly
  const showButtons = showStepButtons && !readOnly
  // Buttons that go away send no release or leave, so the hold ends here.
  React.useEffect(() => {
    if (!showButtons) stepButtons.cancel()
    else if (disabled) stepButtons.leave()
  }, [disabled, showButtons, stepButtons])
  // A drag ends as soon as the field stops being draggable, with or without a further move.
  React.useLayoutEffect(() => {
    if (disabled || !showScrubber) releaseScrubRef.current(false)
  }, [disabled, showScrubber])
  const scrubIconSize = size === "xl" ? 20 : 16

  const renderStepButton = (direction: -1 | 1) => {
    const label = direction < 0 ? decrementLabel : incrementLabel
    const Icon = direction < 0 ? IconChevronDown : IconChevronUp
    return (
      <Button
        key={direction}
        aria-label={label}
        aria-controls={inputId}
        className={cn(stepButtonClassName, showScrubber && scrubCursorClassName)}
        disabled={buttonDisabled(direction)}
        iconOnly
        onClick={() => stepButtons.click(direction)}
        onPointerDown={(event) => stepButtons.press(direction, event.button)}
        onPointerUp={() => stepButtons.release(direction)}
        onPointerCancel={stepButtons.cancel}
        onPointerLeave={stepButtons.leave}
        size="sm"
        tabIndex={-1}
        type="button"
        variant="ghost"
      >
        {/* A 16px chevron would cross the half-height rule, so the arrows stay at 12px. */}
        <Icon size={12} aria-hidden="true" className="size-icon-sm shrink-0" />
      </Button>
    )
  }

  return (
    <div
      ref={rootRef}
      data-slot="number-input"
      data-size={size}
      data-disabled={disabled || undefined}
      data-read-only={readOnly || undefined}
      data-dragging={scrubbing || undefined}
      className={cn(
        numberInputVariants({ size }),
        (leadingText || trailingText) && "gap-0 overflow-hidden",
        // The field radius has to clip the square stepper, so the column cannot paint past the corners.
        showButtons && "overflow-hidden",
        // Disabled drops the drag cursor, so a field that cannot move does not look draggable.
        showScrubber && cn(scrubCursorClassName, "touch-none select-none data-disabled:cursor-default"),
        leadingText && "ps-0",
        trailingText && "pe-0",
        className,
      )}
      onPointerDownCapture={(event) => {
        const target = event.target as HTMLElement
        if (target.closest("button, a, select, textarea")) return
        if (showScrubber) {
          onScrubPointerDown(event)
          return
        }
        if (target.closest("input")) return
        event.preventDefault()
        inputRef.current?.focus()
      }}
    >
      {leadingText && (
        <span data-slot="number-input-leading" data-position="leading" id={leadingTextId} className={textClassName("leading")}>
          {leadingText}
        </span>
      )}
      {showScrubber && (
        <span
          data-slot="number-input-scrubber"
          // The input is already a spinbutton, so a second slider here would be announced twice.
          aria-hidden="true"
          className={scrubberClassName}
        >
          <IconRuler3 size={scrubIconSize} aria-hidden="true" className={size === "xl" ? "size-icon-lg shrink-0" : "size-icon-md shrink-0"} />
        </span>
      )}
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
        readOnly={readOnly || scrubbing}
        required={required}
        aria-describedby={describedByAll || undefined}
        className={cn(inputClassName, showScrubber && cn(scrubCursorClassName, "touch-none select-none disabled:cursor-default"))}
        onFocus={(event) => {
          clearDraft()
          setFocused(true)
          onFocus?.(event)
        }}
        onChange={(event) => {
          const next = event.currentTarget.value
          // Reported once: when text turns into none.
          if (!next.trim() && visibleValue.trim()) setValue(null)
          setDraft(next)
          setDraftInvalid(false)
        }}
        onBlur={(event) => {
          setFocused(false)
          if (!suppressBlurCommitRef.current && !scrubBagRef.current) commit("blur")
          onBlur?.(event)
        }}
        onKeyDown={handleKeyDown}
      />
      {showButtons && (
        <span
          data-slot="number-input-buttons"
          className={cn(
            stepButtonsClassName,
            !(leadingText || trailingText) && "-ms-xs",
            !trailingText && (size === "xl" ? "-me-sm" : "-me-xs"),
          )}
        >
          {renderStepButton(-1)}
          {renderStepButton(1)}
        </span>
      )}
      {trailingText && (
        <span data-slot="number-input-trailing" data-position="trailing" id={trailingTextId} className={textClassName("trailing")}>
          {trailingText}
        </span>
      )}
      {name && <input type="hidden" name={name} value={currentValue ?? ""} disabled={disabled} />}
    </div>
  )
}

export { NumberInput, numberInputVariants, type NumberInputProps }
