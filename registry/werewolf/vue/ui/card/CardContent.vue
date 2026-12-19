<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { cardContentClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="card-content" :class="cn(cardContentClassName, className)"><slot /></div>
</template>
