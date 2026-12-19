<script setup lang="ts">
import { AlertDialogRoot } from "reka-ui"

const { defaultOpen } = defineProps<{ defaultOpen?: boolean }>()
/** Open or closed, with v-model:open. */
const open = defineModel<boolean | undefined>("open", { default: undefined })
</script>

<template>
  <AlertDialogRoot v-model:open="open" :default-open="defaultOpen"><slot /></AlertDialogRoot>
</template>
