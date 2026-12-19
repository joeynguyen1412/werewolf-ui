<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { kbdGroupClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <span data-slot="kbd-group" :class="cn(kbdGroupClassName, className)"><slot /></span>
</template>
