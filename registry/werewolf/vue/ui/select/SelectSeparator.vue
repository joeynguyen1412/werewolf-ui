<script setup lang="ts">
import { SelectSeparator } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectSeparatorClassName, type SelectPartProps } from "."

// Decorative (aria-hidden): the groups already tell assistive tech where one set of options ends.
const { class: className } = defineProps<SelectPartProps>()
</script>

<template>
  <SelectSeparator data-slot="select-separator" :class="cn(selectSeparatorClassName, className)" />
</template>
