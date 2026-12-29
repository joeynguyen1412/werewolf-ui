<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    filterValue,
    otpGroupClassName,
    otpInputInputClassName,
    otpInputVariants,
    otpSeparatorClassName,
    otpSlotCaretClassName,
    otpSlotCharClassName,
    otpSlotVariants,
    pasteValue,
    type OtpInputProps,
  } from "."

  // name, id, aria-label and the other input attributes go on the one real input, not the field around it.
  let {
    size = "lg",
    variant = "joined",
    length: lengthProp,
    pattern = "numeric",
    value = $bindable(),
    defaultValue,
    onValueChange,
    onComplete,
    invalid = false,
    "aria-invalid": ariaInvalid,
    autocomplete = "one-time-code",
    disabled = false,
    class: className,
    onfocus,
    onblur,
    onpaste,
    ...rest
  }: OtpInputProps = $props()

  const length = $derived(lengthProp ?? (variant === "split" ? 8 : 6))
  // svelte-ignore state_referenced_locally
  let own = $state(filterValue(defaultValue ?? "", pattern, lengthProp ?? (variant === "split" ? 8 : 6)))
  const code = $derived(filterValue(value ?? own, pattern, length))
  let focused = $state(false)
  const isInvalid = $derived(invalid || ariaInvalid === true || ariaInvalid === "true")

  // onComplete fires only on the move from a partial to a full code, so a controlled update or a reduced length never fires it again.
  // svelte-ignore state_referenced_locally
  let wasComplete = code.length === length
  $effect(() => {
    const nowComplete = code.length === length
    if (nowComplete && !wasComplete) onComplete?.(code)
    wasComplete = nowComplete
  })

  // The caret sits in the next empty slot; the ring follows it, and stays on the last slot once the code is full.
  const caretIndex = $derived(focused ? code.length : -1)
  const activeIndex = $derived(focused ? Math.min(code.length, length - 1) : -1)
  // Cell indexes per group: one group when joined, two when split.
  const groups = $derived.by(() => {
    const cells = Array.from({ length }, (_, index) => index)
    const splitAt = Math.ceil(length / 2)
    return variant === "split" && length > 1 ? [cells.slice(0, splitAt), cells.slice(splitAt)] : [cells]
  })

  function change(next: string) {
    if (next === code) return
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = ""
    value = next
    onValueChange?.(next)
  }

  function onPaste(event: ClipboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onpaste?.(event)
    if (event.defaultPrevented || event.currentTarget.readOnly) return
    const next = pasteValue(event.currentTarget, event.clipboardData?.getData("text") ?? "", pattern, length)
    if (next === null) return
    event.preventDefault()
    change(next)
  }

  function onInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    const target = event.currentTarget
    const next = filterValue(target.value, pattern, length)
    if (next === code) {
      if (target.value !== code) target.value = code
      return
    }
    change(next)
    // A value the parent holds back leaves the raw text as the code says after Svelte reconciles.
    queueMicrotask(() => {
      if (target.value !== code) target.value = code
    })
  }

  function onFocus(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onfocus?.(event)
    focused = true
    const target = event.currentTarget
    target.setSelectionRange(target.value.length, target.value.length)
  }
</script>

<div data-slot="otp-input" data-variant={variant} class={cn(otpInputVariants({ size }), className)}>
  {#each groups as group, groupIndex (group[0] ?? groupIndex)}
    {#if groupIndex > 0}<div aria-hidden="true" data-slot="otp-input-separator" class={otpSeparatorClassName}></div>{/if}
    <div aria-hidden="true" data-slot="otp-input-group" class={otpGroupClassName}>
      {#each group as index (index)}
        <div
          data-slot="otp-input-slot"
          data-active={index === activeIndex || undefined}
          class={cn(otpSlotVariants({ size }), isInvalid && "border-border-danger", disabled && "border-dashed border-border-strong bg-transparent text-text-disabled")}
        >
          {#if code[index]}
            <span class={cn(otpSlotCharClassName, disabled && "text-text-disabled")}>{code[index]}</span>
          {:else if index === caretIndex}
            <span class={otpSlotCaretClassName}></span>
          {/if}
        </div>
      {/each}
    </div>
  {/each}
  <!-- defaultValue follows the value, so a form reset leaves the text in step with what is submitted. -->
  <input
    {...rest}
    data-slot="otp-input-input"
    value={code}
    defaultValue={code}
    {disabled}
    inputmode={pattern === "numeric" ? "numeric" : "text"}
    {autocomplete}
    maxlength={length}
    aria-invalid={isInvalid || undefined}
    class={otpInputInputClassName}
    oninput={onInput}
    onpaste={onPaste}
    onfocus={onFocus}
    onblur={(event) => {
      onblur?.(event)
      focused = false
    }}
  />
</div>
