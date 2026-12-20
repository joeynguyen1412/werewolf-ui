<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { colorPickerSwatchClassName, colorPickerSwatchSizeClassName, type ColorPickerSize } from "."

const { color, size, class: className } = defineProps<{ color: string; size: ColorPickerSize; class?: HTMLAttributes["class"] }>()
</script>

<template>
  <span data-slot="color-picker-swatch" aria-hidden="true" :class="cn(colorPickerSwatchClassName, colorPickerSwatchSizeClassName[size], className)" :style="{ backgroundColor: color }" />
</template>
