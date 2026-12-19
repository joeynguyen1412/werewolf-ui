<script setup lang="ts">
import { provide } from "vue"

import { menuCoordinatorKey, navbarKey, type MenuCoordinator, type NavbarContext } from "."

// Gives the part of the bar under it its own context: the sheet's copy of the links, or the links of one submenu.
const { navbar, coordinator } = defineProps<{ navbar: NavbarContext; coordinator?: MenuCoordinator | null }>()
provide(navbarKey, navbar)
if (coordinator !== undefined) provide(menuCoordinatorKey, coordinator)
</script>

<template>
  <slot />
</template>
