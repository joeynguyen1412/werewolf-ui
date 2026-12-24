<script lang="ts">
  import { getContext, onDestroy } from "svelte"
  import { Select as SelectPrimitive } from "bits-ui"
  import IconSelector from "@tabler/icons-svelte-runes/icons/selector"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectAgentKey, selectKey, selectLeadingClassName, selectLeadingGaps, selectLeadingIconSizes, selectTriggerVariants, type SelectAgent, type SelectContext, type SelectTriggerProps } from "."

  let { size = "md", invalid, "aria-invalid": ariaInvalid, class: className, children, leadingIcon, onkeydown, ...rest }: SelectTriggerProps = $props()
  let trigger = $state<HTMLElement | null>(null)
  const select = getContext<SelectContext>(selectKey)
  $effect(() => {
    select.trigger = trigger
  })
  const agent = getContext<SelectAgent | undefined>(selectAgentKey)
  if (agent) agent.trigger = () => trigger

  // Typing on the closed Select picks an option by its first letters, as on a native one. Letters add up until a second
  // passes without one, and the same letter again steps through the options that start with it.
  let search = ""
  let timer: ReturnType<typeof setTimeout> | undefined
  onDestroy(() => clearTimeout(timer))
  function typeahead(event: KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onkeydown?.(event)
    if (event.defaultPrevented || select.open || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1) return
    if (event.key === " ") {
      if (!search) return
      // Part of the words being typed, so it must not open the list.
      event.preventDefault()
    }
    search += event.key.toLowerCase()
    clearTimeout(timer)
    timer = setTimeout(() => (search = ""), 1000)
    const text = [...search].every((letter) => letter === search[0]) ? search[0] : search
    const options = [...select.options]
      .filter((option) => !option.disabled && option.element)
      .sort((a, b) => (a.element!.compareDocumentPosition(b.element!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    const from = Math.max(options.findIndex((option) => option.value === select.value), 0)
    const next = [...options.slice(from), ...options.slice(0, from)].find(
      (option) => option.label.toLowerCase().startsWith(text) && (text.length > 1 || option.value !== select.value),
    )
    if (next) select.pick(next.value)
  }
</script>

<SelectPrimitive.Trigger data-slot="select-trigger" {...rest} onkeydown={typeahead} bind:ref={trigger} data-size={size} aria-invalid={invalid ? true : ariaInvalid} class={cn(selectTriggerVariants({ size }), className)}>
  {#if leadingIcon}
    <span class={cn(selectLeadingClassName, selectLeadingGaps[size])}>
      <span data-slot="select-leading-icon" aria-hidden="true" class={cn("flex shrink-0", selectLeadingIconSizes[size])}>{@render leadingIcon()}</span>
      {@render children?.()}
    </span>
  {:else}
    {@render children?.()}
  {/if}
  <!-- 16px in sm, md and lg controls, 20px in xl. -->
  <IconSelector size={size === "xl" ? 20 : 16} aria-hidden="true" />
</SelectPrimitive.Trigger>
