<script setup lang="ts">
import { inject, ref, type HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/vue/lib/indicator"
import { sidebarCompactPaddingClassName, sidebarContentClassName, sidebarIndicatorClassName, sidebarKey, sidebarRailPaddingClassName } from "."

// The scrolling content is the sidebar's one navigation landmark; its sections are named groups inside it.
const { label = "Main", class: className } = defineProps<{
  /** Names the navigation landmark the content is. Pass another name when the page has more than one navigation. */
  label?: string
  class?: HTMLAttributes["class"]
}>()
const sidebar = inject(sidebarKey, null)
const nav = ref<HTMLElement | null>(null)
// Null while no item here is current, while the current item is inside a closed group, and without layout: the
// current item then draws its own fill.
const indicator = useIndicatorBox(nav, {
  selected: '[data-slot="sidebar-item"][aria-current="page"]',
  items: '[data-slot="sidebar-item"],[data-slot="sidebar-group-content"],[data-slot="sidebar-section"]',
})
</script>

<template>
  <nav
    ref="nav"
    data-slot="sidebar-content"
    :aria-label="label"
    :data-indicator="indicator.box ? '' : undefined"
    :class="cn(sidebarContentClassName, sidebar?.rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)"
  >
    <span
      v-if="indicator.box"
      data-slot="sidebar-indicator"
      aria-hidden="true"
      :class="sidebarIndicatorClassName"
      :style="indicatorStyle(indicator.box, indicator.slide, 'both')"
    />
    <slot />
  </nav>
</template>
