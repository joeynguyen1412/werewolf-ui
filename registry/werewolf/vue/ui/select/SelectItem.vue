<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { SelectItem, SelectItemIndicator, SelectItemText, injectSelectRootContext } from "reka-ui"
import { IconCheck } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf } from "@/registry/werewolf/vue/lib/agent-control"
import { selectAgentKey, selectIndicatorClassName, selectItemClassName, type SelectItemProps } from "."

const { value, disabled, textValue, class: className } = defineProps<SelectItemProps>()
const agent = inject(selectAgentKey, null)
const item = ref()
let unregister: (() => void) | undefined
onMounted(() => {
  watch(
    () => [value, disabled, textValue] as const,
    ([currentValue, isDisabled, currentText]) => {
      unregister?.()
      unregister = agent?.parts.bridge.registerItem({
        value: currentValue,
        disabled: Boolean(isDisabled),
        element: () => elementOf(item.value),
        label: () => (currentText ?? elementOf(item.value)?.textContent ?? "").replace(/\s+/g, " ").trim(),
      })
    },
    { immediate: true },
  )
})
// The trigger shows the words an option had when it was drawn, so new words are handed over when they change.
const select = injectSelectRootContext()
const text = ref()
let observer: MutationObserver | undefined
onMounted(() => {
  const words = elementOf(text.value)
  if (!words) return
  observer = new MutationObserver(() => select.onOptionAdd({ value, disabled, textContent: words.textContent ?? "" }))
  observer.observe(words, { childList: true, characterData: true, subtree: true })
})
onBeforeUnmount(() => {
  unregister?.()
  observer?.disconnect()
})
</script>

<template>
  <SelectItem ref="item" data-slot="select-item" :value="value" :disabled="disabled" :text-value="textValue" :class="cn(selectItemClassName, className)">
    <SelectItemText ref="text"><slot /></SelectItemText>
    <SelectItemIndicator data-slot="select-indicator" :class="selectIndicatorClassName"><IconCheck :size="16" /></SelectItemIndicator>
  </SelectItem>
</template>
