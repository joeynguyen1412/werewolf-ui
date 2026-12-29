<script setup lang="ts">
import { computed, inject, type HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { STEP_KEYS, areaBackground, clamp, colorPickerAreaClassName, colorPickerKey, colorPickerThumbClassName, useDrag, type Axis, type Hsv } from "."

// The saturation and brightness area: drag anywhere in it, or move its thumb with the arrow keys.
const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
const picker = inject(colorPickerKey)
if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
const { hsv, hex, axis, apply, commit } = picker.state
const drag = useDrag(
  () => {
    picker.revertHex.value?.()
    picker.areaThumb.value?.focus()
  },
  ({ x, y }) => apply({ h: hsv.value.h, s: x * 100, v: (1 - y) * 100 }),
  commit,
  () => picker.disabled.value,
)

function onKeyDown(e: KeyboardEvent) {
  if (picker!.disabled.value || !STEP_KEYS.has(e.key)) return
  const { h, s, v } = hsv.value
  const step = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 10 : 1
  let next: Hsv
  let moved: Axis
  switch (e.key) {
    case "ArrowLeft":
    case "ArrowRight":
      moved = "saturation"
      next = { h, s: clamp(Math.round(s) + (e.key === "ArrowRight" ? step : -step), 0, 100), v }
      break
    case "ArrowUp":
    case "ArrowDown":
    case "PageUp":
    case "PageDown":
      moved = "brightness"
      next = { h, s, v: clamp(Math.round(v) + (e.key === "ArrowUp" || e.key === "PageUp" ? step : -step), 0, 100) }
      break
    case "Home":
      moved = "saturation"
      next = { h, s: 0, v }
      break
    default:
      moved = "saturation"
      next = { h, s: 100, v }
  }
  e.preventDefault()
  axis.value = moved
  apply(next)
  commit()
}

const now = computed(() => Math.round(axis.value === "saturation" ? hsv.value.s : hsv.value.v))
const valueText = computed(() => `${hex.value}, ${axis.value === "saturation" ? picker.labels.value.saturation : picker.labels.value.brightness} ${now.value}%`)
</script>

<!-- Dragging here moves the thumb; a bottom Sheet around it must not take the drag as a swipe. -->
<template>
  <div
    data-slot="color-picker-area"
    data-sheet-swipe-ignore=""
    :class="cn(colorPickerAreaClassName, className)"
    :style="{ background: areaBackground(hsv.h) }"
    v-on="drag"
  >
    <div
      :ref="(el) => (picker.areaThumb.value = el as HTMLElement | null)"
      data-slot="color-picker-area-thumb"
      role="slider"
      :tabindex="picker.disabled.value ? undefined : 0"
      :aria-disabled="picker.disabled.value || undefined"
      :aria-label="picker.labels.value.area"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="now"
      :aria-valuetext="valueText"
      :class="colorPickerThumbClassName"
      :style="{ left: `${hsv.s}%`, top: `${100 - hsv.v}%` }"
      @keydown="onKeyDown"
    />
  </div>
</template>
