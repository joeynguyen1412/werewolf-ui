<script setup lang="ts">
import type { CommandGroupProps } from "."

// A heading over some of a Command's items. The Command reads it, with its items, into the list.
defineProps<CommandGroupProps>()
defineSlots<{ default?(): unknown }>()
</script>

<template>
  <template v-if="false"><slot /></template>
</template>
