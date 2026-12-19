<script setup lang="ts">
import { DropdownMenuSub } from "reka-ui"

import type { DropdownMenuSubProps } from "."

const { open = undefined, defaultOpen } = defineProps<DropdownMenuSubProps>()
const emit = defineEmits<{ "update:open": [open: boolean] }>()
</script>

<template>
  <DropdownMenuSub :open="open" :default-open="defaultOpen" @update:open="emit('update:open', $event)"><slot /></DropdownMenuSub>
</template>
