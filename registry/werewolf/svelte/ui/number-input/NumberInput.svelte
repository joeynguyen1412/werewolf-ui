<script lang="ts">
  import { onDestroy, onMount, type Snippet } from "svelte"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"
  import IconChevronUp from "@tabler/icons-svelte-runes/icons/chevron-up"
  import IconRuler3 from "@tabler/icons-svelte-runes/icons/ruler-3"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { numberControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { inputTextDisabledClassName, inputTextVariants } from "@/registry/werewolf/svelte/ui/input"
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

  // Attributes (aria-label, placeholder) go on the <input>, never on the box around it.
  let {
    value = $bindable(),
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
    size = "md",
    id,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    class: className,
    onfocus,
    oninput,
    onblur,
    onkeydown,
    ...rest
  }: NumberInputProps = $props()

  // svelte-ignore state_referenced_locally
  if (min !== undefined && max !== undefined && max <= min) throw new RangeError("NumberInput max must be greater than min")

  let documentLocale = $state("en")
  onMount(() => {
    documentLocale = document.documentElement.lang || "en"
  })
  const locale = $derived(localeProp || documentLocale)
  // svelte-ignore state_referenced_locally
  let own = $state<number | null>(defaultValue)
  const currentValue = $derived(value !== undefined ? (value ?? null) : own)
  let editing = $state(false)
  // svelte-ignore state_referenced_locally
  let draft = $state(defaultValue == null ? "" : formatEditingNumber(defaultValue, localeProp || "en", formatOptions))
  let parseInvalid = $state(false)
  let rangeInvalid = $state(false)
  let wasCleared = false
  let input = $state<HTMLInputElement | null>(null)
  let repeatDelay: number | undefined
  let repeatInterval: number | undefined
  let didRepeat = false
  let scrubbing = $state(false)
  let suppressBlurCommit = false

  const actualStep = $derived(step > 0 && Number.isFinite(step) ? step : 1)
  const actualLargeStep = $derived(largeStep !== undefined && largeStep > 0 && Number.isFinite(largeStep) ? largeStep : actualStep * 10)
  const formattedValue = $derived(currentValue == null ? "" : formatNumber(currentValue, locale, formatOptions))
  const visibleValue = $derived(editing || parseInvalid || rangeInvalid ? draft : formattedValue)
  const isInvalid = $derived(invalid || ariaInvalid === true || ariaInvalid === "true" || parseInvalid || rangeInvalid)
  const inputMode = $derived(Number.isInteger(actualStep) && min !== undefined && min >= 0 ? "numeric" : "decimal")
  const uid = $props.id()
  const leadingTextId = `${uid}-leading`
  const trailingTextId = `${uid}-trailing`
  const inputId = $derived(id ?? uid)
  const hasLeading = $derived(Boolean(leadingText))
  const hasTrailing = $derived(Boolean(trailingText))
  const describedByAll = $derived(
    [ariaDescribedBy, hasLeading ? leadingTextId : undefined, hasTrailing ? trailingTextId : undefined].filter(Boolean).join(" ") || undefined,
  )
  const textClassName = (position: "leading" | "trailing") => cn(inputTextVariants({ position, size }), disabled && inputTextDisabledClassName)

  // The value as last set, ahead of the parent's update, so steps in a row build on each other.
  // svelte-ignore state_referenced_locally
  let latest: number | null = currentValue
  $effect.pre(() => {
    latest = currentValue
  })
  function setValue(next: number | null) {
    latest = next
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = null
    value = next
    onValueChange?.(next)
  }
  const valueNow = () => latest

  function normalize(rawValue: number, clamp: boolean) {
    const clamped = clamp ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rawValue)) : rawValue
    const rounded = roundedToStep(clamped, actualStep, min ?? 0)
    return clamp ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rounded)) : rounded
  }

  function settle(next: number, keepEditing: boolean) {
    setValue(next)
    draft = formatEditingNumber(next, locale, formatOptions)
    editing = keepEditing
    parseInvalid = false
    rangeInvalid = false
    wasCleared = false
  }

  function commit(raw: string, reason: "enter" | "blur") {
    if (!raw.trim()) {
      parseInvalid = false
      rangeInvalid = false
      draft = ""
      if (currentValue !== null && !wasCleared) setValue(null)
      wasCleared = true
      if (reason === "blur") editing = false
      return
    }
    const parsed = parseLocalizedNumber(raw, locale)
    if (parsed === null || Number.isNaN(parsed)) {
      parseInvalid = true
      rangeInvalid = false
      if (reason === "blur") editing = false
      return
    }
    const outOfRange = (min !== undefined && parsed < min) || (max !== undefined && parsed > max)
    if (reason === "blur" && !clampOnBlur && outOfRange) {
      parseInvalid = false
      rangeInvalid = true
      editing = false
      return
    }
    settle(normalize(parsed, true), reason === "blur" ? false : editing)
  }

  function stepValue(direction: -1 | 1, amount = actualStep) {
    if (disabled || readOnly) return
    const typed = editing && !parseInvalid && !rangeInvalid ? parseLocalizedNumber(draft, locale) : null
    const current = valueNow()
    const base = typeof typed === "number" && Number.isFinite(typed) ? typed : (current ?? (direction > 0 ? (min ?? 0) - amount : (max ?? min ?? 0) + amount))
    const next = normalize(base + direction * amount, true)
    if (next === current) return
    // Only switch to the raw editing text while the input has focus; a step button press keeps the formatted display.
    settle(next, typeof document !== "undefined" && document.activeElement === input)
  }

  let root = $state<HTMLDivElement | null>(null)
  useAgentControl(() =>
    numberControl({
      kind: "numberinput",
      element: () => root,
      input: () => input,
      value: currentValue,
      min,
      max,
      step: actualStep,
      readOnly,
      // The value an agent gives lands as a typed value followed by Enter: clamped and rounded to the step.
      set: (next) => {
        if (next === null) commit("", "enter")
        else settle(normalize(next, true), editing)
      },
      stepBy: (direction) => stepValue(direction),
      clearable: true,
    }),
  )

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

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onkeydown?.(event)
    if (event.defaultPrevented || disabled || readOnly) return
    if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault()
      const direction = event.key === "ArrowUp" || event.key === "PageUp" ? 1 : -1
      stepValue(direction, event.key.startsWith("Page") ? actualLargeStep : actualStep)
    } else if (event.key === "Home" && min !== undefined) {
      event.preventDefault()
      settle(normalize(min, true), true)
    } else if (event.key === "End" && max !== undefined) {
      event.preventDefault()
      settle(normalize(max, true), true)
    } else if (event.key === "Enter") {
      event.preventDefault()
      commit(draft, "enter")
    }
  }

  const buttonDisabled = (direction: -1 | 1) =>
    disabled ||
    readOnly ||
    (direction < 0 && currentValue !== null && currentValue <= (min ?? Number.NEGATIVE_INFINITY)) ||
    (direction > 0 && currentValue !== null && currentValue >= (max ?? Number.POSITIVE_INFINITY))

  function handleFocus(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onfocus?.(event)
    draft = currentValue == null ? "" : formatEditingNumber(currentValue, locale, formatOptions)
    editing = true
    parseInvalid = false
    rangeInvalid = false
  }
  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    oninput?.(event)
    const next = event.currentTarget.value
    draft = next
    editing = true
    parseInvalid = false
    rangeInvalid = false
    if (next.trim()) wasCleared = false
    else if (!wasCleared) {
      setValue(null)
      wasCleared = true
    }
  }
  function handleBlur(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onblur?.(event)
    if (suppressBlurCommit || scrubDrag) editing = false
    else commit(draft, "blur")
  }

  type ScrubSession = {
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

  // Scrubbing: a horizontal drag on the field steps the value, Shift for finer steps, Alt for large ones, Escape puts it back.
  let scrubDrag: { session: ScrubSession; move: (event: PointerEvent) => void; up: (event: PointerEvent) => void; key: (event: KeyboardEvent) => void } | null = null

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
    if (input) input.readOnly = readOnly
    scrubbing = false
    if (!revert) return
    setValue(bag.session.startValue)
    draft = bag.session.startDraft
    editing = bag.session.startEditing
    parseInvalid = bag.session.startParseInvalid
    rangeInvalid = bag.session.startRangeInvalid
    wasCleared = bag.session.startValue == null
  }
  onDestroy(() => {
    if (typeof window === "undefined") return
    clearRepeat()
    releaseScrub(false)
  })

  function onScrubPointerdown(event: PointerEvent) {
    if (event.button !== 0 || disabled || readOnly || scrubDrag) return
    event.preventDefault()
    event.stopPropagation()
    const typed = editing && !parseInvalid && !rangeInvalid ? parseLocalizedNumber(draft, locale) : null
    const origin = typeof typed === "number" && Number.isFinite(typed) ? typed : valueNow()
    suppressBlurCommit = true
    const field = input
    if (field) {
      field.readOnly = true
      if ((event.target as HTMLElement).closest("input") && document.activeElement === field) field.blur()
    }
    const session: ScrubSession = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      startX: event.clientX,
      startY: event.clientY,
      pending: 0,
      base: origin,
      startValue: valueNow(),
      startDraft: draft,
      startEditing: editing,
      startParseInvalid: parseInvalid,
      startRangeInvalid: rangeInvalid,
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
      const next = normalize((session.base ?? min ?? 0) + whole * scrubStepSize(session.alt, actualStep, actualLargeStep), true)
      if (Object.is(next, session.base)) {
        session.pending = 0
        return
      }
      session.base = next
      settle(next, typeof document !== "undefined" && document.activeElement === input)
    }
    const up = (pointer: PointerEvent) => {
      if (!scrubDrag || pointer.pointerId !== session.pointerId) return
      const moved = Math.abs(pointer.clientX - session.startX) >= SCRUB_CLICK_SLOP || Math.abs(pointer.clientY - session.startY) >= SCRUB_CLICK_SLOP
      releaseScrub(false)
      // A press without a drag is a click: it focuses the field to type.
      if (!moved && pointer.type !== "pointercancel") input?.focus()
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
    scrubbing = true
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

  const showScrubber = $derived(scrub && !readOnly)
  const showButtons = $derived(showStepButtons && !readOnly)

  // The box is the visible field, so a press on its padding focuses the text; with scrub on, it starts a drag.
  function onPointerdownCapture(event: PointerEvent) {
    const target = event.target as HTMLElement
    if (target.closest("button, a, select, textarea")) return
    if (showScrubber) {
      onScrubPointerdown(event)
      return
    }
    if (target.closest("input")) return
    event.preventDefault()
    input?.focus()
  }

  const directions = [-1, 1] as const
</script>

{#snippet text(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  bind:this={root}
  data-slot="number-input"
  data-size={size}
  data-disabled={disabled || undefined}
  data-read-only={readOnly || undefined}
  data-dragging={scrubbing || undefined}
  class={cn(
    numberInputVariants({ size }),
    (hasLeading || hasTrailing) && "gap-0 overflow-hidden",
    showButtons && "overflow-hidden",
    showScrubber && cn(numberInputScrubCursorClassName, "touch-none select-none data-disabled:cursor-default"),
    hasLeading && "ps-0",
    hasTrailing && "pe-0",
    className,
  )}
  onpointerdowncapture={onPointerdownCapture}
>
  {#if leadingText}<span id={leadingTextId} data-slot="number-input-leading" data-position="leading" class={textClassName("leading")}>{@render text(leadingText)}</span>{/if}
  {#if showScrubber}
    <span data-slot="number-input-scrubber" aria-hidden="true" class={numberInputScrubberClassName}>
      <IconRuler3 size={size === "xl" ? 20 : 16} aria-hidden="true" class={size === "xl" ? "size-icon-lg shrink-0" : "size-icon-md shrink-0"} />
    </span>
  {/if}
  <!-- defaultValue follows the value, so a form reset leaves the text in step with what is submitted. -->
  <input
    {...rest}
    id={inputId}
    bind:this={input}
    data-slot="number-input-input"
    data-size={size}
    type="text"
    inputmode={inputMode}
    role="spinbutton"
    aria-valuenow={currentValue ?? undefined}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuetext={currentValue == null ? undefined : formatNumber(currentValue, locale, formatOptions)}
    aria-invalid={isInvalid || undefined}
    value={visibleValue}
    defaultValue={visibleValue}
    {disabled}
    readonly={readOnly || scrubbing}
    {required}
    aria-describedby={describedByAll}
    class={cn(numberInputInputClassName, showScrubber && cn(numberInputScrubCursorClassName, "touch-none select-none disabled:cursor-default"))}
    onfocus={handleFocus}
    oninput={handleInput}
    onblur={handleBlur}
    onkeydown={handleKeydown}
  />
  {#if showButtons}
    <span
      data-slot="number-input-buttons"
      class={cn(numberInputStepButtonsClassName, !(hasLeading || hasTrailing) && "-ms-xs", !hasTrailing && (size === "xl" ? "-me-sm" : "-me-xs"))}
    >
      {#each directions as direction (direction)}
        <Button
          aria-label={direction < 0 ? decrementLabel : incrementLabel}
          aria-controls={inputId}
          class={cn(numberInputStepButtonClassName, showScrubber && numberInputScrubCursorClassName)}
          disabled={buttonDisabled(direction)}
          iconOnly
          size="sm"
          tabindex={-1}
          type="button"
          variant="ghost"
          onclick={() => onStepClick(direction)}
          onpointerdown={() => startRepeat(direction)}
          onpointerup={clearRepeat}
          onpointercancel={clearRepeat}
          onpointerleave={clearRepeat}
        >
          <!-- A 16px chevron would cross the half-height rule, so the arrows stay at 12px. -->
          {#if direction < 0}<IconChevronDown size={12} aria-hidden="true" class="size-icon-sm shrink-0" />{:else}<IconChevronUp size={12} aria-hidden="true" class="size-icon-sm shrink-0" />{/if}
        </Button>
      {/each}
    </span>
  {/if}
  {#if trailingText}<span id={trailingTextId} data-slot="number-input-trailing" data-position="trailing" class={textClassName("trailing")}>{@render text(trailingText)}</span>{/if}
  {#if name}<input type="hidden" {name} value={currentValue ?? ""} {disabled} />{/if}
</div>
