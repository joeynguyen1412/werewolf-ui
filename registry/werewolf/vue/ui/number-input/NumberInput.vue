<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from "vue"
import { IconChevronDown, IconChevronUp, IconRuler3 } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { numberControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { inputTextDisabledClassName, inputTextVariants } from "@/registry/werewolf/vue/ui/input"
import {
  SCRUB_CLICK_SLOP,
  formatEditingNumber,
  formatNumber,
  numberInputInputClassName,
  numberInputScrubCursorClassName,
  numberInputScrubberClassName,
  numberInputStepButtonClassName,
  numberInputStepButtonsClassName,
  numberInputVariants,
  parseLocalizedNumber,
  roundedToStep,
  scrubDirection,
  scrubPixelsPerStep,
  scrubStepSize,
  type NumberInputProps,
} from "."

const {
  value,
  defaultValue = null,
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
  size = "md",
  id,
  ariaDescribedby,
  class: className,
} = defineProps<NumberInputProps>()
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const emit = defineEmits<{ "update:value": [value: number | null] }>()
const slots = defineSlots<{ "leading-text"?(): unknown; "trailing-text"?(): unknown }>()

if (min !== undefined && max !== undefined && max <= min) throw new RangeError("NumberInput max must be greater than min")

const documentLocale = ref("en")
onMounted(() => {
  documentLocale.value = document.documentElement.lang || "en"
})
const locale = computed(() => localeProp || documentLocale.value)
const uncontrolledValue = ref<number | null>(defaultValue)
// Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
watch(
  () => value,
  (next) => {
    if (next !== undefined) uncontrolledValue.value = null
  },
  { flush: "sync" },
)
const currentValue = computed(() => (value !== undefined ? (value ?? null) : uncontrolledValue.value))
const editing = ref(false)
const draft = ref(defaultValue == null ? "" : formatEditingNumber(defaultValue, localeProp || "en", formatOptions))
const parseInvalid = ref(false)
const rangeInvalid = ref(false)
let wasCleared = false
const input = ref<HTMLInputElement | null>(null)
let repeatDelay: number | undefined
let repeatInterval: number | undefined
let didRepeat = false
const scrubbing = ref(false)
let suppressBlurCommit = false

const actualStep = computed(() => (step > 0 && Number.isFinite(step) ? step : 1))
const actualLargeStep = computed(() => (largeStep !== undefined && largeStep > 0 && Number.isFinite(largeStep) ? largeStep : actualStep.value * 10))
const formattedValue = computed(() => (currentValue.value == null ? "" : formatNumber(currentValue.value, locale.value, formatOptions)))
const visibleValue = computed(() => (editing.value || parseInvalid.value || rangeInvalid.value ? draft.value : formattedValue.value))
const isInvalid = computed(() => invalid || attrs["aria-invalid"] === true || attrs["aria-invalid"] === "true" || parseInvalid.value || rangeInvalid.value)
const inputMode = computed(() => (Number.isInteger(actualStep.value) && min !== undefined && min >= 0 ? "numeric" : "decimal"))
const generatedId = useId()
const leadingTextId = useId()
const trailingTextId = useId()
const inputId = computed(() => id ?? generatedId)
// Functions, read on every render: a computed can't see a slot that comes or goes.
const hasLeading = () => Boolean(leadingText) || Boolean(slots["leading-text"])
const hasTrailing = () => Boolean(trailingText) || Boolean(slots["trailing-text"])
const describedByAll = () => [ariaDescribedby, hasLeading() ? leadingTextId : undefined, hasTrailing() ? trailingTextId : undefined].filter(Boolean).join(" ") || undefined
const textClassName = (position: "leading" | "trailing") => cn(inputTextVariants({ position, size }), disabled && inputTextDisabledClassName)

// The value as last set, ahead of the parent's update, so steps in a row build on each other.
let latest: number | null = currentValue.value
watch(currentValue, (next) => (latest = next), { flush: "sync" })
function setValue(next: number | null) {
  latest = next
  if (value === undefined) uncontrolledValue.value = next
  emit("update:value", next)
}
const valueNow = () => latest

function normalize(rawValue: number, clamp: boolean) {
  const clamped = clamp ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rawValue)) : rawValue
  const rounded = roundedToStep(clamped, actualStep.value, min ?? 0)
  return clamp ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rounded)) : rounded
}

function settle(next: number, keepEditing: boolean) {
  setValue(next)
  draft.value = formatEditingNumber(next, locale.value, formatOptions)
  editing.value = keepEditing
  parseInvalid.value = false
  rangeInvalid.value = false
  wasCleared = false
}

function commit(raw: string, reason: "enter" | "blur") {
  if (!raw.trim()) {
    parseInvalid.value = false
    rangeInvalid.value = false
    draft.value = ""
    if (currentValue.value !== null && !wasCleared) setValue(null)
    wasCleared = true
    if (reason === "blur") editing.value = false
    return
  }
  const parsed = parseLocalizedNumber(raw, locale.value)
  if (parsed === null || Number.isNaN(parsed)) {
    parseInvalid.value = true
    rangeInvalid.value = false
    if (reason === "blur") editing.value = false
    return
  }
  const outOfRange = (min !== undefined && parsed < min) || (max !== undefined && parsed > max)
  if (reason === "blur" && !clampOnBlur && outOfRange) {
    parseInvalid.value = false
    rangeInvalid.value = true
    editing.value = false
    return
  }
  settle(normalize(parsed, true), reason === "blur" ? false : editing.value)
}

function stepValue(direction: -1 | 1, amount = actualStep.value) {
  if (disabled || readOnly) return
  const typed = editing.value && !parseInvalid.value && !rangeInvalid.value ? parseLocalizedNumber(draft.value, locale.value) : null
  const current = valueNow()
  const base =
    typeof typed === "number" && Number.isFinite(typed) ? typed : (current ?? (direction > 0 ? (min ?? 0) - amount : (max ?? min ?? 0) + amount))
  const next = normalize(base + direction * amount, true)
  if (next === current) return
  // Only switch to the raw editing text while the input has focus; a step button press keeps the formatted display.
  settle(next, typeof document !== "undefined" && document.activeElement === input.value)
}

function clearRepeat() {
  if (repeatDelay !== undefined) window.clearTimeout(repeatDelay)
  if (repeatInterval !== undefined) window.clearInterval(repeatInterval)
  repeatDelay = undefined
  repeatInterval = undefined
}
// Holding a step button repeats the step after a pause.
function startRepeat(direction: -1 | 1) {
  clearRepeat()
  didRepeat = false
  repeatDelay = window.setTimeout(() => {
    didRepeat = true
    stepValue(direction)
    repeatInterval = window.setInterval(() => stepValue(direction), 100)
  }, 450)
}
function onStepClick(direction: -1 | 1) {
  if (didRepeat) {
    didRepeat = false
    return
  }
  stepValue(direction)
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || disabled || readOnly) return
  if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "PageUp" || event.key === "PageDown") {
    event.preventDefault()
    const direction = event.key === "ArrowUp" || event.key === "PageUp" ? 1 : -1
    stepValue(direction, event.key.startsWith("Page") ? actualLargeStep.value : actualStep.value)
  } else if (event.key === "Home" && min !== undefined) {
    event.preventDefault()
    settle(normalize(min, true), true)
  } else if (event.key === "End" && max !== undefined) {
    event.preventDefault()
    settle(normalize(max, true), true)
  } else if (event.key === "Enter") {
    event.preventDefault()
    commit(draft.value, "enter")
  }
}

const buttonDisabled = (direction: -1 | 1) =>
  disabled ||
  readOnly ||
  (direction < 0 && currentValue.value !== null && currentValue.value <= (min ?? Number.NEGATIVE_INFINITY)) ||
  (direction > 0 && currentValue.value !== null && currentValue.value >= (max ?? Number.POSITIVE_INFINITY))

function onFocus() {
  draft.value = currentValue.value == null ? "" : formatEditingNumber(currentValue.value, locale.value, formatOptions)
  editing.value = true
  parseInvalid.value = false
  rangeInvalid.value = false
}
function onInput(event: Event) {
  const next = (event.target as HTMLInputElement).value
  draft.value = next
  editing.value = true
  parseInvalid.value = false
  rangeInvalid.value = false
  if (next.trim()) wasCleared = false
  else if (!wasCleared) {
    setValue(null)
    wasCleared = true
  }
}
function onBlur() {
  if (suppressBlurCommit || scrubDrag) editing.value = false
  else commit(draft.value, "blur")
}

// Scrubbing: a horizontal drag on the field steps the value, Shift for finer steps, Alt for large ones, Escape puts it back.
let scrubDrag: {
  session: {
    pointerId: number
    lastX: number
    startX: number
    startY: number
    pending: number
    base: number | null
    startValue: number | null
    startDraft: string
    startEditing: boolean
    startParseInvalid: boolean
    startRangeInvalid: boolean
    shift: boolean
    alt: boolean
    direction: 1 | -1
    cursor: string
    userSelect: string
  }
  move: (event: PointerEvent) => void
  up: (event: PointerEvent) => void
  key: (event: KeyboardEvent) => void
} | null = null

function releaseScrub(revert: boolean) {
  const bag = scrubDrag
  if (!bag) return
  scrubDrag = null
  document.removeEventListener("pointermove", bag.move)
  document.removeEventListener("pointerup", bag.up)
  document.removeEventListener("pointercancel", bag.up)
  document.removeEventListener("keydown", bag.key, true)
  document.body.style.cursor = bag.session.cursor
  document.body.style.userSelect = bag.session.userSelect
  suppressBlurCommit = false
  if (input.value) input.value.readOnly = readOnly
  scrubbing.value = false
  if (!revert) return
  setValue(bag.session.startValue)
  draft.value = bag.session.startDraft
  editing.value = bag.session.startEditing
  parseInvalid.value = bag.session.startParseInvalid
  rangeInvalid.value = bag.session.startRangeInvalid
  wasCleared = bag.session.startValue == null
}
onBeforeUnmount(() => {
  clearRepeat()
  releaseScrub(false)
})

function onScrubPointerdown(event: PointerEvent) {
  if (event.button !== 0 || disabled || readOnly || scrubDrag) return
  event.preventDefault()
  event.stopPropagation()
  const typed = editing.value && !parseInvalid.value && !rangeInvalid.value ? parseLocalizedNumber(draft.value, locale.value) : null
  const origin = typeof typed === "number" && Number.isFinite(typed) ? typed : valueNow()
  suppressBlurCommit = true
  const field = input.value
  if (field) {
    field.readOnly = true
    if ((event.target as HTMLElement).closest("input") && document.activeElement === field) field.blur()
  }
  const session = {
    pointerId: event.pointerId,
    lastX: event.clientX,
    startX: event.clientX,
    startY: event.clientY,
    pending: 0,
    base: origin,
    startValue: valueNow(),
    startDraft: draft.value,
    startEditing: editing.value,
    startParseInvalid: parseInvalid.value,
    startRangeInvalid: rangeInvalid.value,
    shift: event.shiftKey,
    alt: event.altKey,
    direction: scrubDirection(event.currentTarget as HTMLElement) as 1 | -1,
    cursor: document.body.style.cursor,
    userSelect: document.body.style.userSelect,
  }
  const move = (pointer: PointerEvent) => {
    if (!scrubDrag || pointer.pointerId !== session.pointerId) return
    if (disabled || readOnly) {
      releaseScrub(false)
      return
    }
    if (pointer.altKey !== session.alt) {
      session.pending = 0
      session.alt = pointer.altKey
    }
    session.shift = pointer.shiftKey
    const deltaX = pointer.clientX - session.lastX
    session.lastX = pointer.clientX
    if (deltaX === 0) return
    session.pending += (deltaX * session.direction) / scrubPixelsPerStep(session.shift, pointer.clientY - session.startY)
    const whole = Math.trunc(session.pending)
    if (whole === 0) return
    session.pending -= whole
    const next = normalize((session.base ?? min ?? 0) + whole * scrubStepSize(session.alt, actualStep.value, actualLargeStep.value), true)
    if (Object.is(next, session.base)) {
      session.pending = 0
      return
    }
    session.base = next
    settle(next, typeof document !== "undefined" && document.activeElement === input.value)
  }
  const up = (pointer: PointerEvent) => {
    if (!scrubDrag || pointer.pointerId !== session.pointerId) return
    const moved = Math.abs(pointer.clientX - session.startX) >= SCRUB_CLICK_SLOP || Math.abs(pointer.clientY - session.startY) >= SCRUB_CLICK_SLOP
    releaseScrub(false)
    // A press without a drag is a click: it focuses the field to type.
    if (!moved && pointer.type !== "pointercancel") input.value?.focus()
  }
  const key = (keyEvent: KeyboardEvent) => {
    if (keyEvent.key !== "Escape") return
    keyEvent.preventDefault()
    keyEvent.stopPropagation()
    releaseScrub(true)
  }
  scrubDrag = { session, move, up, key }
  document.body.style.cursor = "ew-resize"
  document.body.style.userSelect = "none"
  scrubbing.value = true
  document.addEventListener("pointermove", move)
  document.addEventListener("pointerup", up)
  document.addEventListener("pointercancel", up)
  document.addEventListener("keydown", key, true)
  try {
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  } catch {
    // A synthetic pointer has nothing to capture.
  }
}

const showScrubber = computed(() => scrub && !readOnly)
const showButtons = computed(() => showStepButtons && !readOnly)

// The box is the visible field, so a press on its padding focuses the text; with scrub on, it starts a drag.
function onPointerdownCapture(event: PointerEvent) {
  const target = event.target as HTMLElement
  if (target.closest("button, a, select, textarea")) return
  if (showScrubber.value) {
    onScrubPointerdown(event)
    return
  }
  if (target.closest("input")) return
  event.preventDefault()
  input.value?.focus()
}

const root = ref<HTMLElement | null>(null)
useAgentControl(() =>
  numberControl({
    kind: "numberinput",
    element: () => root.value,
    input: () => input.value,
    value: currentValue.value,
    min,
    max,
    step: actualStep.value,
    readOnly,
    // The value an agent gives lands as a typed value followed by Enter: clamped and rounded to the step.
    set: (next) => {
      if (next === null) {
        commit("", "enter")
        return
      }
      const normalized = normalize(next, true)
      setValue(normalized)
      draft.value = formatEditingNumber(normalized, locale.value, formatOptions)
      parseInvalid.value = false
      rangeInvalid.value = false
      wasCleared = false
    },
    stepBy: (direction) => stepValue(direction),
    clearable: true,
  }),
)
</script>

<template>
  <div
    ref="root"
    data-slot="number-input"
    :data-size="size"
    :data-disabled="disabled || undefined"
    :data-read-only="readOnly || undefined"
    :data-dragging="scrubbing || undefined"
    :class="
      cn(
        numberInputVariants({ size }),
        (hasLeading() || hasTrailing()) && 'gap-0 overflow-hidden',
        showButtons && 'overflow-hidden',
        showScrubber && cn(numberInputScrubCursorClassName, 'touch-none select-none data-disabled:cursor-default'),
        hasLeading() && 'ps-0',
        hasTrailing() && 'pe-0',
        className,
      )
    "
    @pointerdown.capture="onPointerdownCapture"
  >
    <span v-if="hasLeading()" :id="leadingTextId" data-slot="number-input-leading" data-position="leading" :class="textClassName('leading')"
      ><slot name="leading-text">{{ leadingText }}</slot></span
    >
    <span v-if="showScrubber" data-slot="number-input-scrubber" aria-hidden="true" :class="numberInputScrubberClassName">
      <IconRuler3 :size="size === 'xl' ? 20 : 16" aria-hidden="true" :class="size === 'xl' ? 'size-icon-lg shrink-0' : 'size-icon-md shrink-0'" />
    </span>
    <input
      v-bind="$attrs"
      :id="inputId"
      ref="input"
      data-slot="number-input-input"
      :data-size="size"
      type="text"
      :inputmode="inputMode"
      role="spinbutton"
      :aria-valuenow="currentValue ?? undefined"
      :aria-valuemin="min"
      :aria-valuemax="max"
      :aria-valuetext="currentValue == null ? undefined : formatNumber(currentValue, locale, formatOptions)"
      :aria-invalid="isInvalid || undefined"
      :value="visibleValue"
      :disabled="disabled"
      :readonly="readOnly || scrubbing"
      :required="required"
      :aria-describedby="describedByAll()"
      :class="cn(numberInputInputClassName, showScrubber && cn(numberInputScrubCursorClassName, 'touch-none select-none disabled:cursor-default'))"
      @focus="onFocus"
      @input="onInput"
      @blur="onBlur"
      @keydown="onKeydown"
    />
    <span
      v-if="showButtons"
      data-slot="number-input-buttons"
      :class="cn(numberInputStepButtonsClassName, !(hasLeading() || hasTrailing()) && '-ms-xs', !hasTrailing() && (size === 'xl' ? '-me-sm' : '-me-xs'))"
    >
      <Button
        v-for="direction in [-1, 1] as const"
        :key="direction"
        :aria-label="direction < 0 ? decrementLabel : incrementLabel"
        :aria-controls="inputId"
        :class="cn(numberInputStepButtonClassName, showScrubber && numberInputScrubCursorClassName)"
        :disabled="buttonDisabled(direction)"
        icon-only
        size="sm"
        tabindex="-1"
        type="button"
        variant="ghost"
        @click="onStepClick(direction)"
        @pointerdown="startRepeat(direction)"
        @pointerup="clearRepeat"
        @pointercancel="clearRepeat"
        @pointerleave="clearRepeat"
      >
        <!-- A 16px chevron would cross the half-height rule, so the arrows stay at 12px. -->
        <IconChevronDown v-if="direction < 0" :size="12" aria-hidden="true" class="size-icon-sm shrink-0" />
        <IconChevronUp v-else :size="12" aria-hidden="true" class="size-icon-sm shrink-0" />
      </Button>
    </span>
    <span v-if="hasTrailing()" :id="trailingTextId" data-slot="number-input-trailing" data-position="trailing" :class="textClassName('trailing')"
      ><slot name="trailing-text">{{ trailingText }}</slot></span
    >
    <input v-if="name" type="hidden" :name="name" :value="currentValue ?? ''" :disabled="disabled" />
  </div>
</template>
