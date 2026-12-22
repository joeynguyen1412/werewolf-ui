<script lang="ts">
  import { getContext } from "svelte"
  import { Select as SelectPrimitive } from "bits-ui"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { selectIndicatorClassName, selectItemClassName, selectKey, type SelectContext, type SelectItemProps } from "."

  let { value, disabled, textValue, class: className, children: content, ...rest }: SelectItemProps = $props()
  const select = getContext<SelectContext>(selectKey)
  let text = $state<HTMLElement | null>(null)
  // The trigger shows the option's own words once it has drawn them.
  $effect(() => {
    const label = (textValue ?? text?.textContent ?? "").replace(/\s+/g, " ").trim()
    if (label) select.labels.set(value, label)
  })
</script>

<!-- The option's value and label stay in the primitive, so the markup carries only what React's does. -->
<SelectPrimitive.Item {...rest} data-slot="select-item" {value} label={textValue ?? value} {disabled} class={cn(selectItemClassName, className)}>
  {#snippet child({ props, selected })}
    <div {...omitProps(props, ["data-label", "data-value", "data-selected"])}>
      <span bind:this={text}>{@render content?.()}</span>
      {#if selected}<span data-slot="select-indicator" aria-hidden="true" class={selectIndicatorClassName}><IconCheck size={16} /></span>{/if}
    </div>
  {/snippet}
</SelectPrimitive.Item>
