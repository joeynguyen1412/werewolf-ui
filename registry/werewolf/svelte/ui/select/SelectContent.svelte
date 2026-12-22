<script lang="ts">
  import { getContext } from "svelte"
  import { Select as SelectPrimitive } from "bits-ui"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"
  import IconChevronUp from "@tabler/icons-svelte-runes/icons/chevron-up"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectContentClassName, selectKey, selectScrollButtonClassName, type SelectContentProps, type SelectContext } from "."

  const select = getContext<SelectContext>(selectKey)
  // The list opens below the trigger, at least as wide as it.
  let { side = "bottom", align = "start", sideOffset = 4, class: className, children, ...rest }: SelectContentProps = $props()
</script>

<SelectPrimitive.Portal>
  <SelectPrimitive.Content {...rest} data-slot="select-content" {side} {align} {sideOffset} dir={select.dir} class={cn(selectContentClassName, className)}>
    <SelectPrimitive.ScrollUpButton data-slot="select-scroll-up" class={selectScrollButtonClassName}><IconChevronUp size={16} /></SelectPrimitive.ScrollUpButton>
    <SelectPrimitive.Viewport>{@render children?.()}</SelectPrimitive.Viewport>
    <SelectPrimitive.ScrollDownButton data-slot="select-scroll-down" class={selectScrollButtonClassName}><IconChevronDown size={16} /></SelectPrimitive.ScrollDownButton>
  </SelectPrimitive.Content>
</SelectPrimitive.Portal>
