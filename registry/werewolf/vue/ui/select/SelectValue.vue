<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted } from "vue"
import { SelectValue } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectAgentKey, type SelectValueProps } from "."

// A long value ends in an ellipsis on one line instead of wrapping inside a narrow trigger.
const { placeholder, class: className } = defineProps<SelectValueProps>()
const agent = inject(selectAgentKey, null)
let unregister: (() => void) | undefined
onMounted(() => {
  const text = (placeholder ?? "").replace(/\s+/g, " ").trim()
  if (agent && text) unregister = agent.parts.bridge.registerPlaceholder(text)
})
onBeforeUnmount(() => unregister?.())
</script>

<template>
  <span data-slot="select-value" :class="cn('min-w-0 truncate', className)">
    <SelectValue :placeholder="placeholder"><slot /></SelectValue>
  </span>
</template>
