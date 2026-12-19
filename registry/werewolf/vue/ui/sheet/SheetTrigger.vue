<script setup lang="ts">
import { DialogTrigger } from "reka-ui"

const { asChild = false } = defineProps<{ asChild?: boolean }>()
</script>

<template>
  <DialogTrigger data-slot="sheet-trigger" :as-child="asChild"><slot /></DialogTrigger>
</template>
