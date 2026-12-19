<script setup lang="ts">
import { computed } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { chipClasses, directionIcons, directionLabels, directionToneClasses, toneClasses, trendTones, valueSizes, type DataTrendProps } from "."

const { label, value, trend, change, comparison, size = "md", trendLabels, class: className } = defineProps<DataTrendProps>()
// leading-icon: a decorative icon before the label. spark: a sparkline or another small trace at the end of the value
// row, such as a Chart of type sparkline.
const slots = defineSlots<{ "leading-icon"?(): unknown; spark?(): unknown }>()
const tone = computed(() => trendTones[trend])
const DirectionIcon = computed(() => directionIcons[trend])
</script>

<template>
  <div data-slot="data-trend" :data-size="size" :data-trend="trend" :data-tone="tone" :class="cn('flex min-w-0 flex-col gap-xs font-sans', className)">
    <div data-slot="data-trend-label" class="flex items-start gap-sm text-sm text-text-secondary wrap-anywhere">
      <span v-if="slots['leading-icon']" data-slot="data-trend-icon" aria-hidden="true" class="flex h-lh shrink-0 items-center [&_svg]:text-icon-secondary">
        <slot name="leading-icon" />
      </span>
      {{ label }}
    </div>
    <div class="flex min-w-0 items-end justify-between gap-md">
      <div data-slot="data-trend-value" :class="cn('min-w-0 font-sans text-text-primary tabular-nums wrap-anywhere', valueSizes[size])">{{ value }}</div>
      <div v-if="slots.spark" data-slot="data-trend-spark" class="w-24 shrink-0"><slot name="spark" /></div>
    </div>
    <div class="flex min-w-0 flex-wrap items-start gap-x-sm gap-y-xs">
      <!-- The change is a chip: a soft fill of its tone, so the direction never rests on text color alone. -->
      <span data-slot="data-trend-change" :class="cn('inline-flex min-w-0 items-start gap-xs rounded-full px-sm font-mono text-sm tabular-nums', chipClasses[tone], toneClasses[tone])">
        <span data-slot="data-trend-direction" aria-hidden="true" :class="cn('flex h-lh shrink-0 items-center', directionToneClasses[tone])">
          <component :is="DirectionIcon" :size="16" aria-hidden="true" />
        </span>
        <span class="sr-only">{{ `${trendLabels?.[trend] ?? directionLabels[trend]} ` }}</span>
        <span class="min-w-0 wrap-anywhere">{{ change }}</span>
      </span>
      <span v-if="comparison" data-slot="data-trend-comparison" class="text-sm text-text-secondary wrap-anywhere">{{ comparison }}</span>
    </div>
  </div>
</template>
