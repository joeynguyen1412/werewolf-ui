<script setup lang="ts">
import { computed, inject, provide } from "vue"

import { sidebarKey, type SidebarContextValue } from "."

// The column, the Sheet and a flyout each read the sidebar with a few values of their own: the rail, the surface.
const { values } = defineProps<{ values: Partial<SidebarContextValue> }>()
const outer = inject(sidebarKey)!
provide(
  sidebarKey,
  computed(() => ({ ...outer.value, ...values })),
)
</script>

<template>
  <slot />
</template>
