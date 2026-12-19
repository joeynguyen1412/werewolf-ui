<script setup lang="ts">
import { PopoverRoot } from "reka-ui"

const { defaultOpen, modal = false } = defineProps<{ defaultOpen?: boolean; modal?: boolean }>()
/** Open or closed, with v-model:open. */
const open = defineModel<boolean | undefined>("open", { default: undefined })
</script>

<template>
  <PopoverRoot v-model:open="open" :default-open="defaultOpen" :modal="modal"><slot /></PopoverRoot>
</template>
