<script setup lang="ts">
import { inject } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { DropdownMenuContent } from "@/registry/werewolf/vue/ui/dropdown-menu"
import { contextMenuContentClassName, contextMenuKey, type ContextMenuContentProps } from "."

const { loop = false, class: className } = defineProps<ContextMenuContentProps>()
const context = inject(contextMenuKey)!

// Focus goes back to the area that opened the menu, not to the point it opened from.
function onCloseAutoFocus(event: Event) {
  if (!event.defaultPrevented) context.trigger.value?.focus()
  event.preventDefault()
}
</script>

<template>
  <!-- Each opening has a menu of its own. One reopened while it leaves would be the same element, which nothing focuses. -->
  <DropdownMenuContent
    :key="context.opened.value"
    data-slot="context-menu-content"
    side="bottom"
    align="start"
    :side-offset="0"
    :loop="loop"
    :class="cn(contextMenuContentClassName, className)"
    @close-auto-focus="onCloseAutoFocus"
  >
    <slot />
  </DropdownMenuContent>
</template>
