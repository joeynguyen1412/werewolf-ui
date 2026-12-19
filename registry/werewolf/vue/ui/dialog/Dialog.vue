<script setup lang="ts">
import { DialogRoot } from "reka-ui"

const { defaultOpen, modal = true } = defineProps<{ defaultOpen?: boolean; modal?: boolean }>()
/** Open or closed, with v-model:open. */
const open = defineModel<boolean | undefined>("open", { default: undefined })
</script>

<template>
  <DialogRoot v-model:open="open" :default-open="defaultOpen" :modal="modal"><slot /></DialogRoot>
</template>
