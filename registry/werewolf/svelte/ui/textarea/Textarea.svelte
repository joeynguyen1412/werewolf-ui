<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { fieldControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import {
    ANNOUNCE_DELAY_MS,
    announceFrom,
    defaultCountLabel,
    focusTextarea,
    textareaCountClassName,
    textareaGroupVariants,
    textareaInGroupCva,
    textareaVariants,
    type TextareaProps,
  } from "."

  // Attributes (placeholder, name, id, aria-label) go on the <textarea>, never on the box around it.
  let {
    size = "md",
    resize = "vertical",
    rows = 3,
    value = $bindable(),
    defaultValue,
    maxlength,
    showCount = false,
    invalid = false,
    countLabel = defaultCountLabel,
    disabled,
    readonly,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    class: className,
    onValueChange,
    ref = $bindable(null),
    oninput,
    ...rest
  }: TextareaProps = $props()
  useAgentControl(() => fieldControl(() => ref, { kind: "textarea" }))

  const uid = $props.id()
  const countId = `${uid}-count`
  const current = $derived(String(value ?? defaultValue ?? ""))
  // svelte-ignore state_referenced_locally
  const initialValue = current
  const length = $derived(current.length)
  const remaining = $derived(maxlength === undefined ? undefined : maxlength - length)

  function onInput(event: Event & { currentTarget: EventTarget & HTMLTextAreaElement }) {
    oninput?.(event)
    set(event.currentTarget.value)
  }
  function set(next: string) {
    value = next
    onValueChange?.(next)
  }
  // Set on the element, because server rendering would write it as an attribute no textarea has.
  $effect(() => {
    if (ref) ref.defaultValue = initialValue
  })
  // A form reset puts it back to what it started with, as a native control goes back to its default.
  $effect(() => {
    const page = ref?.getRootNode()
    const reset = (event: Event) => {
      if (event.defaultPrevented || event.target !== ref?.form) return
      if (current !== initialValue) set(initialValue)
    }
    page?.addEventListener("reset", reset)
    return () => page?.removeEventListener("reset", reset)
  })

  // Announced once typing pauses, and only near the limit, so a screen reader is not read a number on every key.
  let announcement = $state("")
  $effect(() => {
    const left = remaining
    if (!showCount || left === undefined || maxlength === undefined || left > announceFrom(maxlength)) {
      announcement = ""
      return
    }
    const timer = setTimeout(() => (announcement = countLabel(left)), ANNOUNCE_DELAY_MS)
    return () => clearTimeout(timer)
  })

  const fieldProps = $derived({
    ...rest,
    "data-slot": "textarea",
    "data-size": size,
    rows,
    maxlength,
    disabled,
    readonly: readonly || undefined,
    "aria-invalid": invalid || ariaInvalid || undefined,
    oninput: onInput,
  })
</script>

{#if !showCount}
  <textarea bind:this={ref} {...fieldProps} value={current} aria-describedby={ariaDescribedBy} class={cn(textareaVariants({ size, resize }), className)}></textarea>
{:else}
  <!-- svelte-ignore a11y_no_static_element_interactions: a press on the box focuses the textarea, which is the control. -->
  <div data-slot="textarea-group" data-size={size} class={cn(textareaGroupVariants({ size }), className)} onpointerdown={focusTextarea}>
    <textarea bind:this={ref} {...fieldProps} value={current} aria-describedby={[ariaDescribedBy, countId].filter(Boolean).join(" ")} class={textareaInGroupCva({ resize })}></textarea>
    <span id={countId} data-slot="textarea-count" class={textareaCountClassName}>{maxlength === undefined ? length : `${length} / ${maxlength}`}</span>
    <span data-slot="textarea-count-status" role="status" class="sr-only">{announcement}</span>
  </div>
{/if}
