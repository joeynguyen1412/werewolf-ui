<script setup lang="ts">
import { inject, type HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Separator } from "@/registry/werewolf/vue/ui/separator"
import { sidebarCompactPaddingClassName, sidebarFooterClassName, sidebarKey, sidebarRailPaddingClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
const sidebar = inject(sidebarKey, null)
</script>

<template>
  <footer data-slot="sidebar-footer" :class="cn(sidebarFooterClassName, sidebar?.rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)">
    <Separator />
    <div data-slot="sidebar-footer-actions" class="flex flex-col gap-sm"><slot /></div>
  </footer>
</template>
