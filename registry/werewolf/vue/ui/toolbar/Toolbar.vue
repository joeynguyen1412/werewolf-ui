<script setup lang="ts">
import { computed, provide, ref } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { provideCompositeFocus, useCompositeFocus } from "@/registry/werewolf/vue/lib/composite-focus"
import { toolbarClassName, toolbarOrientationKey, type ToolbarProps } from "."

/**
 * A row of Buttons, Toggles and ToggleGroups that takes one Tab stop. The arrow keys, Home and End move between its
 * controls in the order they are written; a ToggleGroup inside leaves its own arrow keys to the toolbar.
 */
const { orientation = "horizontal", loop = true, dir, class: className } = defineProps<ToolbarProps>()
const root = ref<HTMLElement | null>(null)
const focus = useCompositeFocus(root, { orientation: () => orientation, loop: () => loop, dir: () => dir })
provideCompositeFocus()
provide(
  toolbarOrientationKey,
  computed(() => orientation),
)
</script>

<template>
  <div
    ref="root"
    role="toolbar"
    :aria-orientation="orientation"
    :dir="dir"
    data-slot="toolbar"
    :data-orientation="orientation"
    data-composite-focus=""
    :class="cn(toolbarClassName, className)"
    @focusin="focus.onFocus"
    @keydown="focus.onKeydown"
  >
    <slot />
  </div>
</template>
