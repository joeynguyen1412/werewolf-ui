<script setup lang="ts">
import { inject, provide, ref } from "vue"
import { SelectRoot } from "reka-ui"

import { agentRegistryKey, selectControl, selectParts, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { selectAgentKey, type SelectProps } from "."

const { defaultValue, defaultOpen = false, required, disabled, name, dir } = defineProps<SelectProps>()
const value = defineModel<string | undefined>("value", { default: undefined })
const open = defineModel<boolean | undefined>("open", { default: undefined })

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
