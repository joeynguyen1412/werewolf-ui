<script setup lang="ts">
import { computed } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { cssLength, skeletonLastLineClassName, skeletonLinesClassName, skeletonVariants, type SkeletonProps } from "."

const { shape = "text", size = "md", width, height, lines = 1, class: className } = defineProps<SkeletonProps>()
const sized = computed(() => shape === "circular" || shape === "control")
</script>

<!-- Hidden from screen readers: the region that loads sets aria-busy and says "Loading" (SkeletonGroup does both). -->
<template>
  <div
    v-if="shape === 'text' && lines > 1"
    data-slot="skeleton-lines"
    aria-hidden="true"
    :class="cn(skeletonLinesClassName, className)"
    :style="width === undefined ? undefined : { width: cssLength(width) }"
  >
    <div
      v-for="i in lines"
      :key="i"
      data-slot="skeleton"
      data-shape="text"
      :class="cn(skeletonVariants({ shape }), i === lines && skeletonLastLineClassName)"
      :style="height === undefined ? undefined : { height: cssLength(height) }"
    />
  </div>
  <div
    v-else
    data-slot="skeleton"
    :data-shape="shape"
    :data-size="sized ? size : undefined"
    aria-hidden="true"
    :class="cn(skeletonVariants({ shape, size }), className)"
    :style="width === undefined && height === undefined ? undefined : { width: cssLength(width), height: cssLength(height) }"
  />
</template>
