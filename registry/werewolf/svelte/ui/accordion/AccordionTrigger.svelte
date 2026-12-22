<script lang="ts">
  import { getContext } from "svelte"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { accordionItemKey, accordionKey, accordionTriggerClassName, type AccordionContext, type AccordionItemContext, type AccordionTriggerProps } from "."

  let { class: className, children, onclick, ...rest }: AccordionTriggerProps = $props()
  const root = getContext<AccordionContext>(accordionKey)
  const item = getContext<AccordionItemContext>(accordionItemKey)
  const dataState = $derived(item.open ? "open" : "closed")

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented) root.toggle(item.value)
  }
</script>

<svelte:element
  this={`h${root.headingLevel}`}
  data-slot="accordion-heading"
  data-orientation={root.orientation}
  data-state={dataState}
  data-disabled={item.disabled ? "" : undefined}
  class="flex"
>
  <button
    data-slot="accordion-trigger"
    {...rest}
    type="button"
    aria-controls={item.open ? item.contentId : undefined}
    aria-expanded={item.open}
    data-state={dataState}
    data-disabled={item.disabled ? "" : undefined}
    disabled={item.disabled || undefined}
    data-orientation={root.orientation}
    id={item.triggerId}
    class={cn(accordionTriggerClassName, className)}
    onclick={press}
  >
    {@render children?.()}
    <IconChevronDown size={16} aria-hidden="true" />
  </button>
</svelte:element>
