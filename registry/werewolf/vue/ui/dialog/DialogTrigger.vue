<script setup lang="ts">
import { DialogTrigger } from "reka-ui"

// asChild puts the trigger's behavior on your own Button.
const { asChild = false } = defineProps<{ asChild?: boolean }>()
</script>

<template>
  <DialogTrigger data-slot="dialog-trigger" :as-child="asChild"><slot /></DialogTrigger>
</template>
