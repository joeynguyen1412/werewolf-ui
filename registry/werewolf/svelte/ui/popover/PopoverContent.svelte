<script lang="ts">
  import { getContext } from "svelte"
  import { Popover as PopoverPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName, popoverKey, type PopoverContentProps, type PopoverContext } from "."

  let {
    side = "bottom",
    align = "center",
    sideOffset = POPOVER_SIDE_OFFSET,
    collisionPadding = POPOVER_COLLISION_PADDING,
    class: className,
    children,
    ...rest
  }: PopoverContentProps = $props()
  const popover = getContext<PopoverContext>(popoverKey)
</script>

<PopoverPrimitive.Portal>
  <PopoverPrimitive.Content
    {...rest}
    data-slot="popover-content"
    {side}
    {align}
    {sideOffset}
    {collisionPadding}
    customAnchor={popover.anchor}
    trapFocus={popover.modal}
    preventScroll={popover.modal}
    class={cn(popoverContentClassName, className)}
  >
    {@render children?.()}
  </PopoverPrimitive.Content>
</PopoverPrimitive.Portal>
