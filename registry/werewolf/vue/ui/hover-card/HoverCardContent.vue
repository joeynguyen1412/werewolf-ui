<script setup lang="ts">
import { inject } from "vue"
import { PopoverContent, PopoverPortal } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName } from "@/registry/werewolf/vue/ui/popover"
import { hoverCardContentClassName, hoverCardKey, type HoverCardContentProps } from "."

defineOptions({ inheritAttrs: false })
const {
  side = "bottom",
  align = "center",
  sideOffset = POPOVER_SIDE_OFFSET,
  collisionPadding = POPOVER_COLLISION_PADDING,
  role = "none",
  tabindex = -1,
  class: className,
} = defineProps<HoverCardContentProps>()
const card = inject(hoverCardKey)
if (!card) throw new Error("HoverCardContent must sit inside a HoverCard")

// The card never takes focus when it opens; Escape closes it and puts focus back on the trigger.
function escape(event: KeyboardEvent) {
  card!.clearTimer()
  card!.setOpen(false)
  card!.restoreFocus.value = true
  event.preventDefault()
  card!.focusTrigger()
}
function closeAutoFocus(event: Event) {
  event.preventDefault()
  if (!card!.restoreFocus.value) return
  card!.restoreFocus.value = false
  card!.focusTrigger()
}
</script>

<template>
  <PopoverPortal>
    <!-- As a child, so its own role wins over the panel role the primitive sets: the card is not a dialog. -->
    <PopoverContent
      as-child
      :side="side"
      :align="align"
      :side-offset="sideOffset"
      :collision-padding="collisionPadding"
      @escape-key-down="escape"
      @open-auto-focus="(event: Event) => event.preventDefault()"
      @close-auto-focus="closeAutoFocus"
    >
      <div
        data-slot="hover-card-content"
        v-bind="$attrs"
        :role="role"
        :tabindex="tabindex"
        :class="cn(popoverContentClassName, cn(hoverCardContentClassName, className))"
        @pointerenter="card!.clearTimer()"
        @pointerleave="card!.scheduleClose()"
      >
        <slot />
      </div>
    </PopoverContent>
  </PopoverPortal>
</template>
