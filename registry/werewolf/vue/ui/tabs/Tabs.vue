<script setup lang="ts">
import { computed, provide } from "vue"
import { TabsRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { tabsOrientationKey, tabsRootClassName, tabsValueKey, type TabsProps } from "."

const { defaultValue, orientation = "horizontal", activationMode = "automatic", class: className } = defineProps<TabsProps>()
/** The selected tab, with v-model:value. */
const value = defineModel<string | undefined>("value", { default: undefined })
provide(
  tabsOrientationKey,
  computed(() => orientation),
)
provide(
  tabsValueKey,
  computed(() => value.value ?? defaultValue),
)
</script>

<template>
  <TabsRoot v-model="value" data-slot="tabs" :default-value="defaultValue" :orientation="orientation" :activation-mode="activationMode" :class="cn(tabsRootClassName, className)">
    <slot />
  </TabsRoot>
</template>
