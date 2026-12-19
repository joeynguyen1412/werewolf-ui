<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { cardHeaderClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="card-header" :class="cn(cardHeaderClassName, className)"><slot /></div>
</template>
