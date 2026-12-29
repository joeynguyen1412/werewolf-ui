<script setup lang="ts">
import { watchEffect } from "vue"
import { PopoverContent, PopoverPortal, injectPopoverRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName, type PopoverContentProps } from "."

// Attributes (an aria-labelledby, a role, a data-slot of its own) go on the panel, not on the portal around it.
defineOptions({ inheritAttrs: false })
const { side = "bottom", align = "center", sideOffset = POPOVER_SIDE_OFFSET, collisionPadding = POPOVER_COLLISION_PADDING, class: className } = defineProps<PopoverContentProps>()
const emit = defineEmits<{
  pointerDownOutside: [event: Event]
  interactOutside: [event: Event]
}>()
const root = injectPopoverRootContext()

watchEffect((onCleanup) => {
  const trigger = root.triggerElement.value
  if (!root.modal.value || !root.open.value || !trigger) return
  const prev = trigger.style.pointerEvents
  // Modal sets pointer-events: none on body, so keep the trigger clickable to toggle the panel directly.
  trigger.style.pointerEvents = "auto"
  onCleanup(() => {
    trigger.style.pointerEvents = prev
  })
})

const isTrigger = (event: Event) =>
  Boolean(root.modal.value && event.target instanceof Node && root.triggerElement.value?.contains(event.target))
</script>

<template>
  <PopoverPortal>
    <PopoverContent
      data-slot="popover-content"
      v-bind="$attrs"
      :side="side"
      :align="align"
      :side-offset="sideOffset"
      :collision-padding="collisionPadding"
      :class="cn(popoverContentClassName, className)"
      @pointer-down-outside="(event: Event) => isTrigger(event) ? event.preventDefault() : emit('pointerDownOutside', event)"
      @interact-outside="(event: Event) => isTrigger(event) ? event.preventDefault() : emit('interactOutside', event)"
    >
      <slot />
    </PopoverContent>
  </PopoverPortal>
</template>
