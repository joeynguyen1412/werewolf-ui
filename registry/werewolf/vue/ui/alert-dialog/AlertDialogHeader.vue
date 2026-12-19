<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogHeaderClassName } from "@/registry/werewolf/vue/ui/dialog"

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="alert-dialog-header" :class="cn(dialogHeaderClassName, className)"><slot /></div>
</template>
