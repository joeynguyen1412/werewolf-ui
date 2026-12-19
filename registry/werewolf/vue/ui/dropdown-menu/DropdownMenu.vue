<script setup lang="ts">
import { DropdownMenuRoot } from "reka-ui"

import type { DropdownMenuProps } from "."

// Left without a v-model, the menu keeps its own open state, starting from defaultOpen.
const { open = undefined, defaultOpen, modal = true, dir } = defineProps<DropdownMenuProps>()
const emit = defineEmits<{ "update:open": [open: boolean] }>()
</script>

<template>
  <DropdownMenuRoot :open="open" :default-open="defaultOpen" :modal="modal" :dir="dir" @update:open="emit('update:open', $event)">
    <slot />
  </DropdownMenuRoot>
</template>
