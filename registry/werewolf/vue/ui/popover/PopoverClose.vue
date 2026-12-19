<script setup lang="ts">
// A Done or Cancel button inside the panel; focus goes back to the trigger.
import { PopoverClose } from "reka-ui"

const { asChild = false } = defineProps<{ asChild?: boolean }>()
</script>

<template>
  <PopoverClose data-slot="popover-close" :as-child="asChild"><slot /></PopoverClose>
</template>
