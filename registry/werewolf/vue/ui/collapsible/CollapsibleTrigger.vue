<script setup lang="ts">
import { CollapsibleTrigger, injectCollapsibleRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { collapsibleTriggerClassName, type CollapsibleTriggerProps } from "."

const { disabled, class: className } = defineProps<CollapsibleTriggerProps>()
const root = injectCollapsibleRootContext()
</script>

<template>
  <CollapsibleTrigger
    data-slot="collapsible-trigger"
    :disabled="disabled || root.disabled?.value || undefined"
    :data-disabled="disabled || root.disabled?.value ? '' : undefined"
    :class="cn(collapsibleTriggerClassName, className)"
  >
    <slot />
  </CollapsibleTrigger>
</template>
