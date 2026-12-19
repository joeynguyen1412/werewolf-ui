<script setup lang="ts">
import { computed, useId } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  RING_STROKE,
  barFillClassName,
  barFullClassName,
  barIdleFillClassName,
  dashOf,
  progressArcClassName,
  progressArcMotionClassName,
  progressIndicatorClassName,
  progressTrackClassName,
  progressValueClassName,
  progressVariants,
  ringGeometry,
  ringSpans,
  progressState,
  type ProgressProps,
} from "."

// The progressbar itself, without the label row: Progress wraps it when there is a label or a value above it.
const {
  variant = "bar",
  size = "md",
  value,
  max = 100,
  showValue = false,
  labelledby,
  class: className,
} = defineProps<Omit<ProgressProps, "label"> & { labelledby?: string }>()

const hatch = useId().replace(/[^a-zA-Z0-9_-]/g, "")
const current = computed(() => progressState(value, max))
const percent = computed(() => current.value.percent)
const valueNow = computed(() => current.value.valueNow)
const state = computed(() => current.value.state)
const valueText = computed(() => current.value.valueText)
const semicircle = computed(() => variant === "semicircle")
const ring = computed(() => {
  const { box, r, cx, cy, height } = ringGeometry(size, semicircle.value)
  const spans = ringSpans(r, semicircle.value, percent.value)
  return {
    box,
    r,
    cx,
    cy,
    height,
    d: `M ${RING_STROKE / 2} ${cy} A ${r} ${r} 0 0 1 ${box - RING_STROKE / 2} ${cy}`,
    gray: dashOf(spans.gray),
    accent: spans.accent ? dashOf([spans.accent]) : null,
  }
})
// The empty rest of a ring is three strokes on one dash: a 1px border, a raised base, then the hatch on top of it.
const grayStrokes = computed(() => [
  { width: RING_STROKE, slot: "progress-track", class: cn(progressArcMotionClassName, "stroke-border"), style: undefined },
  { width: RING_STROKE - 2, slot: undefined, class: progressArcMotionClassName, style: { stroke: "var(--color-background-raised)" } },
  { width: RING_STROKE - 2, slot: undefined, class: progressArcMotionClassName, style: { stroke: `url(#${hatch})` } },
])
</script>

<template>
  <div
    v-if="variant === 'bar'"
    role="progressbar"
    data-slot="progress"
    data-variant="bar"
    :data-size="size"
    :data-state="state"
    :aria-labelledby="labelledby"
    aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="valueNow"
    :aria-valuetext="valueText"
    :class="cn(progressVariants({ size }), className)"
    :style="percent === undefined ? undefined : { '--progress': `${percent}%` }"
  >
    <div data-slot="progress-track" :class="progressTrackClassName">
      <div class="relative size-full">
        <div
          v-if="percent === undefined || percent > 0"
          data-slot="progress-indicator"
          :data-state="state"
          :class="[progressIndicatorClassName, percent === undefined ? barIdleFillClassName : percent === 100 ? barFullClassName : barFillClassName].join(' ')"
        />
      </div>
    </div>
  </div>
  <div
    v-else
    role="progressbar"
    data-slot="progress"
    :data-variant="semicircle ? 'semicircle' : 'circle'"
    :data-size="size"
    :data-state="state"
    :aria-labelledby="labelledby"
    aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="valueNow"
    :aria-valuetext="valueText"
    :class="cn('relative inline-flex w-fit shrink-0', className)"
  >
    <svg aria-hidden="true" :viewBox="`0 0 ${ring.box} ${ring.height}`" :class="cn('h-auto overflow-visible rtl:[transform:scaleX(-1)]', size === 'sm' ? 'w-20' : 'w-28')">
      <defs>
        <pattern :id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M 0 0 V 6" class="stroke-border" stroke-width="1" />
        </pattern>
      </defs>
      <g :transform="semicircle ? undefined : `rotate(${-90} ${ring.cx} ${ring.cy})`">
        <template v-if="ring.gray">
          <component
            :is="semicircle ? 'path' : 'circle'"
            v-for="(stroke, i) in grayStrokes"
            :key="i"
            v-bind="semicircle ? { d: ring.d } : { cx: ring.cx, cy: ring.cy, r: ring.r }"
            fill="none"
            :stroke-width="stroke.width"
            :stroke-linecap="ring.gray.cap"
            pathLength="100"
            :stroke-dasharray="ring.gray.array"
            :stroke-dashoffset="ring.gray.offset"
            :data-slot="stroke.slot"
            :class="stroke.class"
            :style="stroke.style"
          />
        </template>
        <component
          :is="semicircle ? 'path' : 'circle'"
          v-if="ring.accent"
          v-bind="semicircle ? { d: ring.d } : { cx: ring.cx, cy: ring.cy, r: ring.r }"
          fill="none"
          :stroke-width="RING_STROKE"
          :stroke-linecap="ring.accent.cap"
          pathLength="100"
          :stroke-dasharray="ring.accent.array"
          :stroke-dashoffset="ring.accent.offset"
          data-slot="progress-indicator"
          :data-state="state"
          :class="progressArcClassName"
        />
      </g>
    </svg>
    <span
      v-if="showValue && valueText"
      data-slot="progress-value"
      aria-hidden="true"
      :class="cn(progressValueClassName, 'pointer-events-none absolute', semicircle ? 'inset-x-0 bottom-0 text-center' : 'inset-0 flex items-center justify-center')"
    >{{ valueText }}</span>
  </div>
</template>
