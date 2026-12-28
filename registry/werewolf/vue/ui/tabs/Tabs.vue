<script setup lang="ts">
import { computed, provide, ref } from "vue"
import { TabsRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInheritedDirection } from "@/registry/werewolf/vue/lib/direction"
import { tabsOrientationKey, tabsRootClassName, tabsValueKey, type TabsProps } from "."

const { defaultValue, orientation = "horizontal", activationMode = "automatic", dir, class: className } = defineProps<TabsProps>()
const root = ref<HTMLElement>()
const { own, direction } = useInheritedDirection(root, () => dir)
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
  <TabsRoot v-model="value" :default-value="defaultValue" :orientation="orientation" :activation-mode="activationMode" :dir="direction()" as-child>
    <!-- The primitive writes left to right on a root with no dir, so the element is ours and keeps only a direction that was asked for. -->
    <div ref="root" data-slot="tabs" :dir="own()" :class="cn(tabsRootClassName, className)">
      <slot />
    </div>
  </TabsRoot>
</template>
