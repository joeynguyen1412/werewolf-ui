<script lang="ts">
  import type { Snippet } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { LIST_SWIPE_ACTION_WIDTH, listSwipeActionClassName, listSwipeActionsClassName, listSwipeActionToneClassNames, listSwipeEndActionsClassName, listSwipeStartActionsClassName, type ListSwipeAction } from "."

  let { leadingActions = [], trailingActions = [], disabled = false, children }: { leadingActions?: ListSwipeAction[]; trailingActions?: ListSwipeAction[]; disabled?: boolean; children: Snippet } = $props()

  let lead = $state<HTMLDivElement | null>(null)
  let trail = $state<HTMLDivElement | null>(null)
  let offset = $state(0)
  let dragging = $state(false)
  let suppressClick = false
  let drag: { id: number; startX: number; startY: number; origin: number; locked: "h" | "v" | null } | null = null

  const measureLead = () => (leadingActions.length > 0 ? lead?.offsetWidth || leadingActions.length * LIST_SWIPE_ACTION_WIDTH : 0)
  const measureTrail = () => (trailingActions.length > 0 ? trail?.offsetWidth || trailingActions.length * LIST_SWIPE_ACTION_WIDTH : 0)

  // The offset is where the row is on screen. Right to left the leading actions lie on the right.
  const isRtl = (event: Event) => getComputedStyle(event.currentTarget as Element).direction === "rtl"
  const range = (event: Event) => (isRtl(event) ? { min: -measureLead(), max: measureTrail() } : { min: -measureTrail(), max: measureLead() })
  const openLead = (event: Event) => (offset = isRtl(event) ? -measureLead() : measureLead())
  const openTrail = (event: Event) => (offset = isRtl(event) ? measureTrail() : -measureTrail())

  function onPointerDown(event: PointerEvent) {
    // A touch swipe ends with no click, so a new press starts clean instead of losing its own.
    suppressClick = false
    if (disabled || event.button !== 0 || !event.isPrimary) return
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, origin: offset, locked: null }
  }

  function onPointerMove(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    const current = drag
    if (!current || current.id !== event.pointerId) return
    const dx = event.clientX - current.startX
    const dy = event.clientY - current.startY
    const { min, max } = range(event)
    if (!current.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      const canMoveHorizontal =
        Math.abs(dx) > Math.abs(dy) &&
        ((dx > 0 && (max > 0 || current.origin < 0)) || (dx < 0 && (min < 0 || current.origin > 0)))
      if (!canMoveHorizontal) {
        drag = null
        return
      }
      current.locked = "h"
      suppressClick = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
      dragging = true
    }
    offset = Math.max(min, Math.min(max, current.origin + dx))
  }

  function finish(event: PointerEvent) {
    const current = drag
    if (!current || current.id !== event.pointerId) return
    drag = null
    if (current.locked !== "h") return
    dragging = false
    if (event.type === "pointercancel") {
      offset = 0
      return
    }
    // Past 45% of the actions' width the row opens all the way; short of it, it closes.
    const { min, max } = range(event)
    if (offset > max * 0.45 && max > 0) offset = max
    else if (offset < min * 0.45 && min < 0) offset = min
    else offset = 0
  }

  // The click that ends a drag, or a press on an open row, closes the row instead of pressing it.
  function onClickCapture(event: MouseEvent) {
    if (suppressClick) {
      suppressClick = false
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (offset !== 0) {
      event.preventDefault()
      event.stopPropagation()
      offset = 0
    }
  }

  function onActionBlur(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) offset = 0
  }

  function press(action: ListSwipeAction) {
    offset = 0
    action.onPress()
  }
</script>

{#snippet actions(list: ListSwipeAction[])}
  {#each list as action (action.label)}
    <button
      type="button"
      data-slot="list-swipe-action"
      data-tone={action.tone ?? "default"}
      class={cn(listSwipeActionClassName, listSwipeActionToneClassNames[action.tone ?? "default"])}
      onclick={() => press(action)}>{@render action.icon?.()}<span>{action.label}</span></button
    >
  {/each}
{/snippet}

<div data-slot="list-swipe-container" data-swipe-exposed={offset > 0 ? "left" : offset < 0 ? "right" : undefined} class="relative overflow-hidden rounded-[inherit]">
  {#if leadingActions.length > 0}
    <div bind:this={lead} data-slot="list-leading-actions" class={cn(listSwipeActionsClassName, listSwipeStartActionsClassName)} onfocusin={openLead} onfocusout={onActionBlur}>
      {@render actions(leadingActions)}
    </div>
  {/if}
  {#if trailingActions.length > 0}
    <div bind:this={trail} data-slot="list-trailing-actions" class={cn(listSwipeActionsClassName, listSwipeEndActionsClassName)} onfocusin={openTrail} onfocusout={onActionBlur}>
      {@render actions(trailingActions)}
    </div>
  {/if}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    data-slot="list-swipe-foreground"
    style:transform={offset !== 0 ? `translate3d(${offset}px, 0, 0)` : undefined}
    class={cn("relative rounded-[inherit] bg-background-surface touch-pan-y", !dragging && "transition-transform duration-fast ease-standard motion-reduce:transition-none")}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={finish}
    onpointercancel={finish}
    onclickcapture={onClickCapture}
  >
    {@render children()}
  </div>
</div>
