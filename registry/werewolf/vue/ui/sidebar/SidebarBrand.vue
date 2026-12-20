<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, type HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import SidebarTrigger from "./SidebarTrigger.vue"
import { sidebarCompactHiddenClassName, sidebarCompactScreenReaderClassName, sidebarKey, useDesktop } from "."

const { name, class: className } = defineProps<{ name: string; class?: HTMLAttributes["class"] }>()
// logo: a custom logo. Without it the header shows a neutral placeholder.
defineSlots<{ logo?(): unknown }>()
const sidebar = inject(sidebarKey)!
let unregister: (() => void) | undefined
onMounted(() => (unregister = sidebar.value.registerBrand?.()))
onBeforeUnmount(() => unregister?.())
const desktop = useDesktop()
const label = computed(() => (sidebar.value.mobileSurface ? "Close sidebar" : desktop.value && !sidebar.value.collapsed ? "Collapse sidebar" : "Expand sidebar"))
</script>

<template>
  <div data-slot="sidebar-brand" :class="cn('flex items-center gap-sm', className)">
    <span
      v-if="!sidebar.rail"
      data-slot="sidebar-logo"
      aria-hidden="true"
      :class="cn('flex size-element-md shrink-0 items-center justify-center rounded-element border border-border bg-background-raised font-sans text-xs font-medium text-text-secondary', sidebarCompactHiddenClassName)"
    >
      <slot name="logo">W</slot>
    </span>
    <span :class="sidebar.rail ? 'sr-only' : cn('min-w-0 flex-1 truncate font-sans text-sm font-medium text-text-primary', sidebarCompactScreenReaderClassName)">{{ name }}</span>
    <SidebarTrigger :label="label" :class="cn('shrink-0', !sidebar.rail && 'ms-auto max-md:in-data-compact:ms-0')" />
  </div>
</template>
