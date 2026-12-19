<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { sliderGroupClassName } from "."

// Lines up the names and the values of the inline sliders inside it.
const { class: className } = defineProps<{ class?: string }>()
</script>

<template>
  <div role="group" data-slot="slider-group" :class="cn(sliderGroupClassName, className)"><slot /></div>
</template>
