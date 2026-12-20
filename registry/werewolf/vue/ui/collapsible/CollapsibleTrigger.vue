<script setup lang="ts">
import { ref } from "vue"
import { CollapsibleTrigger, injectCollapsibleRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, pressElement, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { collapsibleTriggerClassName, type CollapsibleTriggerProps } from "."

const { disabled, class: className } = defineProps<CollapsibleTriggerProps>()
const root = injectCollapsibleRootContext()
const trigger = ref()
const press = () => {
  const element = elementOf(trigger.value)
  if (element) pressElement(element)
}
useAgentControl(() => ({
  kind: "collapsible",
  element: () => elementOf(trigger.value),
  state: () => ({ open: root.open.value }),
  actions: {
    expand: () => {
      if (!root.open.value) press()
    },
    collapse: () => {
      if (root.open.value) press()
    },
    toggle: press,
  },
}))
</script>

<template>
  <CollapsibleTrigger
    ref="trigger"
    data-slot="collapsible-trigger"
    :disabled="disabled || root.disabled?.value || undefined"
    :data-disabled="disabled || root.disabled?.value ? '' : undefined"
    :class="cn(collapsibleTriggerClassName, className)"
  >
    <slot />
  </CollapsibleTrigger>
</template>
