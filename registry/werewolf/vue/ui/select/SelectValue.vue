<script setup lang="ts">
import { SelectValue } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import type { SelectValueProps } from "."

// A long value ends in an ellipsis on one line instead of wrapping inside a narrow trigger.
const { placeholder, class: className } = defineProps<SelectValueProps>()
</script>

<template>
  <span data-slot="select-value" :class="cn('min-w-0 truncate', className)">
    <SelectValue :placeholder="placeholder"><slot /></SelectValue>
  </span>
</template>
