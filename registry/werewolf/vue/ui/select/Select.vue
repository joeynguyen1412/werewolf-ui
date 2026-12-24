<script setup lang="ts">
import { inject, nextTick, provide, ref } from "vue"
import { SelectRoot } from "reka-ui"

import { agentRegistryKey, elementOf, selectControl, selectParts, useAgentControl, useFormReset } from "@/registry/werewolf/vue/lib/agent-control"
import { selectAgentKey, type SelectProps } from "."

const { defaultValue, defaultOpen = false, required, disabled, name, dir } = defineProps<SelectProps>()
const value = defineModel<string | undefined>("value", { default: undefined })
const open = defineModel<boolean | undefined>("open", { default: undefined })

const root = ref()
const initialValue = value.value ?? defaultValue
useFormReset(
  () => elementOf(root.value),
  async () => {
    if ((value.value ?? initialValue) !== initialValue) value.value = initialValue
    await nextTick()
    const first = elementOf(root.value)
    // The hidden native select sits after the trigger, wherever the trigger is nested.
    const field = Array.from(first?.closest("form")?.elements ?? []).find(
      (element): element is HTMLSelectElement =>
        element instanceof HTMLSelectElement && element.name === name && Boolean(first!.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING),
    )
    if (field) field.value = value.value ?? initialValue ?? ""
  },
)

// With an AgentBridge on the page, the parts register here and the Select registers with the bridge.
if (inject(agentRegistryKey, null)) {
  const parts = selectParts()
  const trigger = ref<HTMLElement | null>(null)
  provide(selectAgentKey, { parts, trigger })
  useAgentControl(() =>
    selectControl({
      trigger: () => trigger.value,
      parts,
      value: value.value ?? defaultValue,
      required,
      onSelect: (next) => {
        value.value = next
        if (open.value ?? defaultOpen) open.value = false
      },
    }),
  )
}
</script>

<template>
  <SelectRoot
    ref="root"
    v-model="value"
    v-model:open="open"
    :default-value="defaultValue"
    :default-open="defaultOpen"
    :required="required"
    :disabled="disabled"
    :name="name"
    :dir="dir"
  >
    <slot />
  </SelectRoot>
</template>
