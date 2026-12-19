<script setup lang="ts">
import { inject } from "vue"
import { PopoverAnchor } from "reka-ui"

import { hoverCardKey, type HoverCardTriggerProps } from "."

const { asChild = false } = defineProps<HoverCardTriggerProps>()
const card = inject(hoverCardKey)
if (!card) throw new Error("HoverCardTrigger must sit inside a HoverCard")

// A mouse opens it on hover and a keyboard on focus; a touch only focuses the trigger, so a tap follows its link.
function setTrigger(node: unknown) {
  const element = (node as { $el?: unknown } | null)?.$el ?? node
  card!.setTrigger(element instanceof HTMLElement ? element : null)
}
</script>

<template>
  <PopoverAnchor
    :ref="setTrigger"
    data-slot="hover-card-trigger"
    :as-child="asChild"
    @pointerenter="(event: PointerEvent) => event.pointerType !== 'touch' && card!.scheduleOpen()"
    @pointerleave="(event: PointerEvent) => event.pointerType !== 'touch' && card!.scheduleClose()"
    @pointerdown="(event: PointerEvent) => event.pointerType === 'touch' && card!.markTouch()"
    @focus="() => !card!.wasRecentlyTouched() && card!.scheduleOpen()"
    @blur="card!.scheduleClose()"
  >
    <slot />
  </PopoverAnchor>
</template>
