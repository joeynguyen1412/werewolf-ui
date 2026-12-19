<script setup lang="ts">
import type { CommandItemProps } from "."

// One action of a Command. It renders nothing on its own: the Command reads it into the list.
defineProps<CommandItemProps>()
defineEmits<{ select: [value: string] }>()
defineSlots<{ default?(): unknown; "leading-icon"?(): unknown; shortcut?(): unknown }>()
</script>

<template>
  <template v-if="false"><slot /></template>
</template>
