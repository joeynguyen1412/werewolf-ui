<script setup lang="ts">
import { IconLoader2 } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { SPINNER_ICON_SIZE, spinnerVariants, type SpinnerProps } from "."

const { tone = "secondary", size = "md", label = "Loading", class: className } = defineProps<SpinnerProps>()
</script>

<template>
  <span role="status" data-slot="spinner" :data-size="size" :class="cn(spinnerVariants({ tone, size }), className)">
    <IconLoader2 :size="SPINNER_ICON_SIZE[size]" aria-hidden="true" class="motion-safe:animate-spin" />
    <span class="sr-only">{{ label }}</span>
  </span>
</template>
