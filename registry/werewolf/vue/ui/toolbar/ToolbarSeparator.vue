<script setup lang="ts">
import { inject } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { toolbarOrientationKey, toolbarSeparatorClassName, type ToolbarPartProps } from "."

// A line between groups of controls. It runs across the toolbar: vertical in a row, horizontal in a column.
const { class: className } = defineProps<ToolbarPartProps>()
const orientation = inject(toolbarOrientationKey, undefined)
</script>

<template>
  <div
    role="separator"
    :aria-orientation="(orientation ?? 'horizontal') === 'horizontal' ? 'vertical' : 'horizontal'"
    data-slot="toolbar-separator"
    :class="cn(toolbarSeparatorClassName, className)"
  />
</template>
