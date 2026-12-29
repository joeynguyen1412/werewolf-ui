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
    onInteractOutside,
    children,
    ...rest
  }: PopoverContentProps = $props()
  const popover = getContext<PopoverContext>(popoverKey)
</script>

<PopoverPrimitive.Portal>
  <PopoverPrimitive.Content
    data-slot="popover-content"
    {...rest}
    {side}
    {align}
    {sideOffset}
    {collisionPadding}
    customAnchor={popover.anchor}
    trapFocus={popover.modal}
    preventScroll={popover.modal}
    onInteractOutside={(event) => {
      if (popover.modal && event.target instanceof Node && popover.trigger?.contains(event.target)) {
        event.preventDefault()
        return
      }
      onInteractOutside?.(event)
    }}
    class={cn(popoverContentClassName, className)}
  >
    {@render children?.()}
  </PopoverPrimitive.Content>
</PopoverPrimitive.Portal>
