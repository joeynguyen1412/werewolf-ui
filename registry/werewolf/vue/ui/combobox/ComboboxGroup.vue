<script setup lang="ts">
import type { ComboboxGroupProps } from "."

defineProps<ComboboxGroupProps>()
defineSlots<{ default?(): unknown }>()
</script>

<template>
  <template v-if="false"><slot /></template>
</template>
