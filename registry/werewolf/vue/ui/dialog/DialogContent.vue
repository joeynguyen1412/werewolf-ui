<script setup lang="ts">
import { ref } from "vue"
import { DialogClose, DialogContent, DialogOverlay, DialogPortal } from "reka-ui"
import { IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, layerControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { dialogCloseClassName, dialogContentVariants, dialogOverlayClassName, type DialogContentProps } from "."

// Attributes (aria-describedby, focus and dismiss handlers) go on the panel, not on the portal around it.
defineOptions({ inheritAttrs: false })
const { size = "md", showCloseButton = true, overlayClass, dismissible = true, closeLabel = "Close", class: className } = defineProps<DialogContentProps>()

function onInteractOutside(event: Event) {
  if (!dismissible) event.preventDefault()
}
const content = ref()
useAgentControl(() => layerControl(() => elementOf(content.value), { kind: "dialog" }))
</script>

<template>
  <DialogPortal>
    <DialogOverlay data-slot="dialog-overlay" :class="cn(dialogOverlayClassName, overlayClass)" />
    <DialogContent
      ref="content"
      v-bind="$attrs"
      data-slot="dialog-content"
      :data-size="size"
      :data-dismissible="dismissible ? undefined : 'false'"
      :class="cn(dialogContentVariants({ size }), className)"
      @interact-outside="onInteractOutside"
    >
      <slot />
      <DialogClose v-if="showCloseButton" data-slot="dialog-close-button" :class="dialogCloseClassName">
        <IconX :size="16" />
        <span class="sr-only">{{ closeLabel }}</span>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
