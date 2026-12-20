<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { toastTitleClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="toast-title" :class="cn(toastTitleClassName, className)"><slot /></div>
</template>
