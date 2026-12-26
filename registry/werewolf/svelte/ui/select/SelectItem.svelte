<script lang="ts">
  import { getContext, onMount } from "svelte"
  import { Select as SelectPrimitive } from "bits-ui"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { selectAgentKey, selectCollectKey, selectIndicatorClassName, selectItemClassName, selectKey, type SelectAgent, type SelectContext, type SelectItemProps } from "."

  let { value, disabled, textValue, class: className, children: content, ...rest }: SelectItemProps = $props()
  const select = getContext<SelectContext>(selectKey)
  let text = $state<HTMLElement | null>(null)
  let item = $state<HTMLElement | null>(null)
  const agent = getContext<SelectAgent | undefined>(selectAgentKey)
  const collecting = getContext<boolean | undefined>(selectCollectKey)
  onMount(() =>
    agent?.parts.bridge.registerItem({
      value,
      disabled: Boolean(disabled),
      element: () => item,
      label: () => label,
    }),
  )
  // The option's words, read from the page once it has drawn them and again when they change, as with another language.
  // The trigger shows them, and typing finds the option by them.
  let words = $state("")
  $effect(() => {
    const element = text
    if (!element) return
    const read = () => (words = element.textContent ?? "")
    read()
    const observer = new MutationObserver(read)
    observer.observe(element, { characterData: true, childList: true, subtree: true })
    return () => observer.disconnect()
  })
  const label = $derived((textValue ?? words).replace(/\s+/g, " ").trim())
  $effect(() => {
    if (label) select.labels.set(value, label)
  })
  onMount(() => {
    if (!collecting) return
    const option = {
      get value() {
        return value
      },
      get label() {
        return label
      },
      get disabled() {
        return Boolean(disabled)
      },
      get element() {
        return item
      },
    }
    select.options.add(option)
    return () => select.options.delete(option)
  })
</script>

{#if collecting}
  <div bind:this={item} data-slot="select-item"><span bind:this={text}>{@render content?.()}</span></div>
{:else}
  <!-- data-value and data-label stay on the option: the primitive reads them back to highlight and pick by keyboard. -->
  <SelectPrimitive.Item data-slot="select-item" {...rest} {value} label={label || value} {disabled} class={cn(selectItemClassName, className)}>
    {#snippet child({ props, selected })}
      <div {...omitProps(props, ["data-selected"])} bind:this={item}>
        <span bind:this={text}>{@render content?.()}</span>
        {#if selected}<span data-slot="select-indicator" aria-hidden="true" class={selectIndicatorClassName}><IconCheck size={16} /></span>{/if}
      </div>
    {/snippet}
  </SelectPrimitive.Item>
{/if}
