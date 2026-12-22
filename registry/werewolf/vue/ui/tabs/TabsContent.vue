<script setup lang="ts">
import { inject } from "vue"
import { TabsContent } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { tabsContentClassName, tabsPendingStatusClassName, tabsValueKey, type TabsContentProps } from "."

defineOptions({ inheritAttrs: false })
const { value, pending = false, pendingLabel = "Loading", forceMount, class: className } = defineProps<TabsContentProps>()
const selected = inject(tabsValueKey, undefined)
const initial = useInitial(() => selected?.value === value)
</script>

<!-- The status sits outside the panel, because some screen readers hold back what changes inside an aria-busy region.
     It is always there, empty until pending, so screen readers are already listening when the label arrives. -->
<template>
  <span data-slot="tabs-pending-status" role="status" aria-live="polite" :class="tabsPendingStatusClassName">{{ pending ? pendingLabel : null }}</span>
  <TabsContent
    v-bind="$attrs"
    data-slot="tabs-content"
    :data-initial="initial || undefined"
    :data-pending="pending || undefined"
    :aria-busy="pending || undefined"
    :value="value"
    :force-mount="forceMount"
    :class="cn(tabsContentClassName, className)"
  >
    <slot />
  </TabsContent>
</template>
