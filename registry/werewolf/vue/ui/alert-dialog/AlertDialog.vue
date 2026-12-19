<script setup lang="ts">
import { AlertDialogRoot } from "reka-ui"

const { defaultOpen } = defineProps<{ defaultOpen?: boolean }>()
const open = defineModel<boolean | undefined>("open", { default: undefined })
</script>

<template>
  <AlertDialogRoot v-model:open="open" :default-open="defaultOpen"><slot /></AlertDialogRoot>
</template>
