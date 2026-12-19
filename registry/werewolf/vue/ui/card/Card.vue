<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { cardClassName, cardVariantClassNames, type CardProps } from "."

const { variant = "outline", size = "md", class: className } = defineProps<CardProps>()
</script>

<template>
  <div
    data-slot="card"
    :data-variant="variant"
    :data-size="size"
    :data-dense="size === 'sm' ? '' : undefined"
    :class="cn(cardClassName, cardVariantClassNames[variant], className)"
  >
    <slot />
  </div>
</template>
