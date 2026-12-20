<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { toastDescriptionClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="toast-description" :class="cn(toastDescriptionClassName, className)"><slot /></div>
</template>
