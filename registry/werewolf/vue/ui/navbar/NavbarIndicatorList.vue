<script setup lang="ts">
import { ref } from "vue"

import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/vue/lib/indicator"
import { navbarIndicatorClassName } from "."

// A list of links with one sliding fill for the current one. Its own component, so the sheet's list measures when the
// sheet mounts it.
const { selected } = defineProps<{ selected: string }>()
const list = ref<HTMLUListElement>()
const indicator = useIndicatorBox(list, {
  selected,
  items: '[data-slot="navbar-link"],[data-slot="navbar-submenu-trigger"],[data-slot="navbar-submenu"]',
})
</script>

<template>
  <ul ref="list" :data-indicator="indicator.box ? '' : undefined">
    <li v-if="indicator.box" data-slot="navbar-indicator" aria-hidden="true" :class="navbarIndicatorClassName" :style="indicatorStyle(indicator.box, indicator.slide, 'both')" />
    <slot />
  </ul>
</template>
