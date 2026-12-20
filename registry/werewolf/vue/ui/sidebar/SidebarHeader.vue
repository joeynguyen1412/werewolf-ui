<script setup lang="ts">
import { inject, type HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { sidebarCompactPaddingClassName, sidebarHeaderClassName, sidebarKey, sidebarRailPaddingClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
// The header, content and footer read the rail without requiring a provider, so they still render on their own.
const sidebar = inject(sidebarKey, null)
</script>

<template>
  <div data-slot="sidebar-header" :class="cn(sidebarHeaderClassName, sidebar?.rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)">
    <slot />
  </div>
</template>
