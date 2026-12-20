<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref } from "vue"
import { SelectItem, SelectItemIndicator, SelectItemText } from "reka-ui"
import { IconCheck } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf } from "@/registry/werewolf/vue/lib/agent-control"
import { selectAgentKey, selectIndicatorClassName, selectItemClassName, type SelectItemProps } from "."

const { value, disabled, textValue, class: className } = defineProps<SelectItemProps>()
const agent = inject(selectAgentKey, null)
const item = ref()
let unregister: (() => void) | undefined
onMounted(() => {
  unregister = agent?.parts.bridge.registerItem({
    value,
    disabled: Boolean(disabled),
    element: () => elementOf(item.value),
    label: () => (textValue ?? elementOf(item.value)?.textContent ?? "").replace(/\s+/g, " ").trim(),
  })
})
onBeforeUnmount(() => unregister?.())
</script>

<template>
  <SelectItem ref="item" data-slot="select-item" :value="value" :disabled="disabled" :text-value="textValue" :class="cn(selectItemClassName, className)">
    <SelectItemText><slot /></SelectItemText>
    <SelectItemIndicator data-slot="select-indicator" :class="selectIndicatorClassName"><IconCheck :size="16" /></SelectItemIndicator>
  </SelectItem>
</template>
