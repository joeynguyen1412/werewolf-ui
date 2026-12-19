<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { cardDescriptionClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <p data-slot="card-description" :class="cn(cardDescriptionClassName, className)"><slot /></p>
</template>
