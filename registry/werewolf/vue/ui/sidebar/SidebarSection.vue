<script setup lang="ts">
import { computed, h, inject, useId, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { sidebarCompactHiddenClassName, sidebarKey, sidebarSectionClassName, sidebarSectionLabelClassName, sidebarSectionListClassName, slotNodes, type SidebarSectionProps } from "."

// A named group of items: role group, labelled by its visible heading, or by aria-label on the rail where the heading
// is hidden. Each item in the slot becomes a list item.
const { label, class: className } = defineProps<SidebarSectionProps>()
const slots = defineSlots<{ default?(): VNode[] }>()
const sidebar = inject(sidebarKey)!
const labelId = useId()
const showLabel = computed(() => Boolean(label) && !sidebar.value.rail)
const Items = () => slotNodes(slots.default?.()).map((node) => h("li", null, [node]))
</script>

<template>
  <div
    data-slot="sidebar-section"
    :role="label ? 'group' : undefined"
    :aria-labelledby="showLabel ? labelId : undefined"
    :aria-label="label && !showLabel ? label : undefined"
    :class="cn(sidebarSectionClassName, className)"
  >
    <div v-if="showLabel" :id="labelId" data-slot="sidebar-section-label" :class="cn(sidebarSectionLabelClassName, sidebarCompactHiddenClassName)" style="padding-inline: var(--sidebar-item-pad)">
      {{ label }}
    </div>
    <ul data-slot="sidebar-section-list" :class="sidebarSectionListClassName"><Items /></ul>
  </div>
</template>
