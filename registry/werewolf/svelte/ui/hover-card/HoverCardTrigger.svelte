<script lang="ts">
  import { getContext } from "svelte"
  import { createAttachmentKey } from "svelte/attachments"

  import { hoverCardKey, type HoverCardContext, type HoverCardTriggerProps } from "."

  // A mouse opens it on hover and a keyboard on focus; a touch only focuses the trigger, so a tap follows its link.
  let { child, children, onpointerenter, onpointerleave, onpointerdown, onfocus, onblur, ...rest }: HoverCardTriggerProps = $props()
  const card = getContext<HoverCardContext | undefined>(hoverCardKey)
  if (!card) throw new Error("HoverCardTrigger must sit inside a HoverCard")

  const triggerProps = $derived({
    ...rest,
    "data-slot": "hover-card-trigger",
    [createAttachmentKey()]: (element: HTMLElement) => {
      card.setTrigger(element)
      return () => card.setTrigger(null)
    },
    onpointerenter(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
      onpointerenter?.(event)
      if (event.pointerType !== "touch") card.scheduleOpen()
    },
    onpointerleave(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
      onpointerleave?.(event)
      if (event.pointerType !== "touch") card.scheduleClose()
    },
    onpointerdown(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
      onpointerdown?.(event)
      if (event.pointerType === "touch") card.markTouch()
    },
    onfocus(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
      onfocus?.(event)
      if (!card.wasRecentlyTouched()) card.scheduleOpen()
    },
    onblur(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
      onblur?.(event)
      card.scheduleClose()
    },
  })
</script>

{#if child}
  {@render child({ props: triggerProps })}
{:else}
  <div {...triggerProps}>{@render children?.()}</div>
{/if}
