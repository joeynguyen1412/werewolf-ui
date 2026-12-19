<script setup lang="ts">
import { computed, inject } from "vue"
import { TabsTrigger } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { tabsListKey, tabsTriggerVariants, type TabsTriggerProps } from "."

// An icon-only tab has no visible text, so it must carry its name in aria-label.
const { value, iconOnly = false, disabled, class: className } = defineProps<TabsTriggerProps>()
const list = inject(
  tabsListKey,
  computed(() => ({ variant: "underline" as const, size: "md" as const, fullWidth: false })),
)
</script>

<template>
  <TabsTrigger
    data-slot="tabs-trigger"
    :data-value="value"
    :data-icon-only="iconOnly || undefined"
    :value="value"
    :disabled="disabled"
    :class="cn(tabsTriggerVariants({ ...list, iconOnly }), className)"
  >
    <slot />
  </TabsTrigger>
</template>
