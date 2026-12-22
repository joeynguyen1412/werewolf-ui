<script lang="ts">
  import { getContext } from "svelte"
  import { Popover as PopoverPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName } from "@/registry/werewolf/svelte/ui/popover"
  import { hoverCardContentClassName, hoverCardKey, type HoverCardContentProps, type HoverCardContext } from "."

  let {
    side = "bottom",
    align = "center",
    sideOffset = POPOVER_SIDE_OFFSET,
    collisionPadding = POPOVER_COLLISION_PADDING,
    role = "none",
    tabindex = -1,
    class: className,
    children,
    onpointerenter,
    onpointerleave,
    ...rest
  }: HoverCardContentProps = $props()
  const card = getContext<HoverCardContext | undefined>(hoverCardKey)
  if (!card) throw new Error("HoverCardContent must sit inside a HoverCard")

  // The card never takes focus when it opens; Escape closes it and puts focus back on the trigger.
  function escape(event: KeyboardEvent) {
    card!.clearTimer()
    card!.setOpen(false)
    card!.restoreFocus = true
    event.preventDefault()
    card!.trigger?.focus()
  }
  function closeAutoFocus(event: Event) {
    event.preventDefault()
    if (!card!.restoreFocus) return
    card!.restoreFocus = false
    card!.trigger?.focus()
  }
</script>

<PopoverPrimitive.Portal>
  <PopoverPrimitive.Content
    {side}
    {align}
    {sideOffset}
    {collisionPadding}
    customAnchor={card.trigger}
    trapFocus={false}
    onEscapeKeydown={escape}
    onOpenAutoFocus={(event) => event.preventDefault()}
    onCloseAutoFocus={closeAutoFocus}
  >
    <!-- As a child, so its own role wins over the panel role the primitive sets: the card is not a dialog. -->
    {#snippet child({ props, wrapperProps })}
      <div {...wrapperProps}>
        <!-- tabindex -1, as in React: the card takes focus from a script only, never from Tab. -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div
          {...props}
          {...rest}
          data-slot="hover-card-content"
          {role}
          {tabindex}
          class={cn(popoverContentClassName, cn(hoverCardContentClassName, className))}
          onpointerenter={(event) => {
            onpointerenter?.(event)
            card.clearTimer()
          }}
          onpointerleave={(event) => {
            onpointerleave?.(event)
            card.scheduleClose()
          }}
        >
          {@render children?.()}
        </div>
      </div>
    {/snippet}
  </PopoverPrimitive.Content>
</PopoverPrimitive.Portal>
