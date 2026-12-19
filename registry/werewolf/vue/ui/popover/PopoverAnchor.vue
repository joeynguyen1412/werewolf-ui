<script setup lang="ts">
// Positions the panel against another element than the trigger, such as a whole input group.
import { PopoverAnchor } from "reka-ui"

const { asChild = false } = defineProps<{ asChild?: boolean }>()
</script>

<template>
  <PopoverAnchor data-slot="popover-anchor" :as-child="asChild"><slot /></PopoverAnchor>
</template>
