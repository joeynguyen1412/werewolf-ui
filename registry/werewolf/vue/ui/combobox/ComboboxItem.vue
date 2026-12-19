<script setup lang="ts">
import type { ComboboxItemProps } from "."

defineProps<ComboboxItemProps>()
defineSlots<{ default?(): unknown }>()
</script>

<template>
  <template v-if="false"><slot /></template>
</template>
