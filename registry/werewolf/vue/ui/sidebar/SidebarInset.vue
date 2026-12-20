<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { sidebarInsetContentClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <main data-slot="sidebar-inset" :class="cn(sidebarInsetContentClassName, className)"><slot /></main>
</template>
