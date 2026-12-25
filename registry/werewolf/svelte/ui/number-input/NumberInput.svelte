<script lang="ts">
  import { onDestroy, onMount, type Snippet } from "svelte"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"
  import IconChevronUp from "@tabler/icons-svelte-runes/icons/chevron-up"
  import IconRuler3 from "@tabler/icons-svelte-runes/icons/ruler-3"

  import { createStepButtons } from "@/registry/werewolf/lib/number-input-hold"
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
  let focused = $state(false)
  // Typed text that is not committed yet, or that could not be. null shows the value the app holds.
  let draft = $state<string | null>(null)
  let draftInvalid = $state(false)
  let input = $state<HTMLInputElement | null>(null)
  let scrubbing = $state(false)
  let suppressBlurCommit = false

  const actualStep = $derived(step > 0 && Number.isFinite(step) ? step : 1)
  const actualLargeStep = $derived(largeStep !== undefined && largeStep > 0 && Number.isFinite(largeStep) ? largeStep : actualStep * 10)
  const formattedValue = $derived(currentValue == null ? "" : formatNumber(currentValue, locale, formatOptions))
  const visibleValue = $derived(draft ?? (focused && currentValue != null ? formatEditingNumber(currentValue, locale, formatOptions) : formattedValue))
  const isInvalid = $derived(invalid || ariaInvalid === true || ariaInvalid === "true" || draftInvalid)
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

  function setValue(next: number | null) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = null
    value = next
    onValueChange?.(next)
  }

  function normalize(rawValue: number, clamp: boolean) {
    const clamped = clamp ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rawValue)) : rawValue
    const rounded = roundedToStep(clamped, actualStep, min ?? 0)
    return clamp ? Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, rounded)) : rounded
  }

  function clearDraft() {
    draft = null
    draftInvalid = false
  }

  // Every committed change goes through here, so the field then shows what the app holds.
  function settle(next: number | null) {
    setValue(next)
    clearDraft()
  }

  function commit(reason: "enter" | "blur") {
    // Without typed text there is nothing to commit. A cleared field already reported null as it was cleared.
    if (draft === null) return
    if (disabled || readOnly || !draft.trim()) {
      clearDraft()
      return
    }
    const parsed = parseLocalizedNumber(draft, locale)
    const outOfRange = parsed !== null && ((min !== undefined && parsed < min) || (max !== undefined && parsed > max))
    if (parsed === null || Number.isNaN(parsed) || (reason === "blur" && !clampOnBlur && outOfRange)) {
      draftInvalid = true
      return
    }
    settle(normalize(parsed, true))
  }

  function typedDraft() {
    return draft !== null && !draftInvalid ? parseLocalizedNumber(draft, locale) : null
  }

  function stepValue(direction: -1 | 1, amount = actualStep) {
    if (disabled || readOnly) return
    const typed = typedDraft()
    const current = currentValue
    const base = typeof typed === "number" && Number.isFinite(typed) ? typed : (current ?? (direction > 0 ? (min ?? 0) - amount : (max ?? min ?? 0) + amount))
    const next = normalize(base + direction * amount, true)
    if (next === current) return
    settle(next)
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
        if (next !== null) settle(normalize(next, true))
        else if (currentValue !== null) settle(null)
        else clearDraft()
      },
      stepBy: (direction) => stepValue(direction),
      clearable: true,
    }),
  )

  const stepButtons = createStepButtons(stepValue)

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onkeydown?.(event)
    // While an input method composes, Enter and the arrows belong to it.
    if (event.defaultPrevented || disabled || readOnly || event.isComposing || event.keyCode === 229) return
    if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault()
      const direction = event.key === "ArrowUp" || event.key === "PageUp" ? 1 : -1
      stepValue(direction, event.key.startsWith("Page") ? actualLargeStep : actualStep)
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

  const buttonDisabled = (direction: -1 | 1) =>
    disabled ||
    readOnly ||
    (direction < 0 && currentValue !== null && currentValue <= (min ?? Number.NEGATIVE_INFINITY)) ||
    (direction > 0 && currentValue !== null && currentValue >= (max ?? Number.POSITIVE_INFINITY))

  function handleFocus(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onfocus?.(event)
    clearDraft()
    focused = true
  }
  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    oninput?.(event)
    const next = event.currentTarget.value
    // Reported once: when text turns into none.
    if (!next.trim() && visibleValue.trim()) setValue(null)
    draft = next
    draftInvalid = false
  }
  function handleBlur(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onblur?.(event)
    focused = false
    if (!suppressBlurCommit && !scrubDrag) commit("blur")
  }

  type ScrubSession = {
    pointerId: number
    lastX: number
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
    // A drag that never asked for another value has none to undo, unless the app changed it meanwhile.
    const { asked, startValue } = bag.session
    if (asked !== startValue || currentValue !== startValue) setValue(startValue)
    draft = bag.session.startDraft
    draftInvalid = bag.session.startInvalid
  }
  onDestroy(() => {
    if (typeof window === "undefined") return
    stepButtons.cancel()
    releaseScrub(false)
  })

  function onScrubPointerdown(event: PointerEvent) {
    if (event.button !== 0 || disabled || readOnly || scrubDrag) return
    event.preventDefault()
    event.stopPropagation()
    const typed = typedDraft()
    const origin = typeof typed === "number" && Number.isFinite(typed) ? typed : currentValue
    suppressBlurCommit = true
    const field = input
    if (field) {
      field.readOnly = true
      // Blur would leave typed text behind in an unfocused field, and the focus after a click would drop it.
      if (draft === null && (event.target as HTMLElement).closest("input") && document.activeElement === field) field.blur()
    }
    const session: ScrubSession = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      startX: event.clientX,
      startY: event.clientY,
      pending: 0,
      base: origin,
      startValue: currentValue,
      startDraft: draft,
      startInvalid: draftInvalid,
      asked: currentValue,
      moved: false,
      shift: event.shiftKey,
      alt: event.altKey,
      direction: scrubDirection(event.currentTarget as HTMLElement) as 1 | -1,
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    }
    // Once past the click slop the press is a drag, also if the pointer comes back.
    const reach = (pointer: PointerEvent) =>
      (session.moved ||= Math.abs(pointer.clientX - session.startX) >= SCRUB_CLICK_SLOP || Math.abs(pointer.clientY - session.startY) >= SCRUB_CLICK_SLOP)
    const move = (pointer: PointerEvent) => {
      if (!scrubDrag || pointer.pointerId !== session.pointerId) return
      reach(pointer)
      if (pointer.altKey !== session.alt) {
        session.pending = 0
        session.alt = pointer.altKey
      }
      session.shift = pointer.shiftKey
      const deltaX = pointer.clientX - session.lastX
      session.lastX = pointer.clientX
      if (deltaX === 0) return
      // Travel past a bound is not owed: it would have to be dragged back before the value moved again.
      if (session.base === (session.pending > 0 ? max : min)) session.pending = 0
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
      session.asked = next
      settle(next)
    }
    const up = (pointer: PointerEvent) => {
      if (!scrubDrag || pointer.pointerId !== session.pointerId) return
      const moved = reach(pointer)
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
  // Buttons that go away send no release or leave, so the hold ends here.
  $effect(() => {
    if (!showButtons) stepButtons.cancel()
    else if (disabled) stepButtons.leave()
  })

  // A drag ends as soon as the field stops being draggable, with or without a further move.
  $effect(() => {
    if (disabled || !showScrubber) releaseScrub(false)
  })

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
          onclick={() => stepButtons.click(direction)}
          onpointerdown={(event) => stepButtons.press(direction, event.button)}
          onpointerup={() => stepButtons.release(direction)}
          onpointercancel={stepButtons.cancel}
          onpointerleave={stepButtons.leave}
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
