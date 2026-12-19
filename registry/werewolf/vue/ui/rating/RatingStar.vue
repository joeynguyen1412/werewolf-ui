<script setup lang="ts">
import { computed, useId } from "vue"
import { IconStar, IconStarFilled } from "@tabler/icons-vue"

import { ratingGlyphClassName } from "."

const { index, fraction, size, rtl, disabled } = defineProps<{ index: number; fraction: number; size: number; rtl: boolean; disabled: boolean }>()
const fillId = `rf${useId().replace(/[^a-zA-Z0-9_-]/g, "")}i${index}`
const partial = computed(() => fraction > 0 && fraction < 1)
</script>

<template>
  <span data-slot="rating-icon" aria-hidden="true">
    <IconStar
      v-if="partial"
      :size="size"
      :class="ratingGlyphClassName"
      :fill="`url(#${fillId})`"
      :style="{ color: disabled ? 'var(--color-icon-disabled)' : 'var(--color-warning)', fill: `url(#${fillId})` }"
    >
      <defs>
        <linearGradient :id="fillId" :x1="rtl ? '1' : '0'" :x2="rtl ? '0' : '1'" y1="0" y2="0">
          <stop :offset="`${fraction * 100}%`" stop-color="currentColor" />
          <stop :offset="`${fraction * 100}%`" stop-color="transparent" />
        </linearGradient>
      </defs>
    </IconStar>
    <IconStarFilled v-else-if="fraction >= 1" :size="size" :class="ratingGlyphClassName" />
    <IconStar v-else :size="size" :class="ratingGlyphClassName" />
  </span>
</template>
