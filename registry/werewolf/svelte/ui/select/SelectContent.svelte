<script lang="ts">
  import { getContext } from "svelte"
  import { Portal, Select as SelectPrimitive } from "bits-ui"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"
  import IconChevronUp from "@tabler/icons-svelte-runes/icons/chevron-up"

  import { cn } from "@/registry/werewolf/lib/utils"
  import Collect from "./collect.svelte"
  import { selectContentClassName, selectKey, selectScrollButtonClassName, type SelectContentProps, type SelectContext } from "."

  const select = getContext<SelectContext>(selectKey)
  // The primitive draws the options only while the list is open. While it is closed a copy is drawn off the page, as
  // React's primitive keeps its items, so SelectValue shows the chosen option's words and an AgentBridge lists every
  // option.
  const offPage = typeof document === "undefined" ? null : document.createElement("div")
  // The list opens below the trigger, at least as wide as it.
  let { side = "bottom", align = "start", sideOffset = 4, class: className, children, ...rest }: SelectContentProps = $props()
</script>

<SelectPrimitive.Portal>
  <SelectPrimitive.Content data-slot="select-content" {...rest} {side} {align} {sideOffset} dir={select.dir} class={cn(selectContentClassName, className)}>
    <SelectPrimitive.ScrollUpButton data-slot="select-scroll-up" class={selectScrollButtonClassName}><IconChevronUp size={16} /></SelectPrimitive.ScrollUpButton>
    <SelectPrimitive.Viewport>{@render children?.()}</SelectPrimitive.Viewport>
    <SelectPrimitive.ScrollDownButton data-slot="select-scroll-down" class={selectScrollButtonClassName}><IconChevronDown size={16} /></SelectPrimitive.ScrollDownButton>
  </SelectPrimitive.Content>
</SelectPrimitive.Portal>
{#if offPage && !select.open}<Portal to={offPage}><Collect>{@render children?.()}</Collect></Portal>{/if}
