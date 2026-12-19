<script setup lang="ts">
import { CollapsibleRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { collapsibleClassName, type CollapsibleProps } from "."

const { defaultOpen = false, disabled = false, class: className } = defineProps<CollapsibleProps>()
const open = defineModel<boolean | undefined>("open", { default: undefined })
</script>

<template>
  <CollapsibleRoot v-model:open="open" data-slot="collapsible" :default-open="defaultOpen" :disabled="disabled" :class="cn(collapsibleClassName, className)">
    <slot />
  </CollapsibleRoot>
</template>
