<script setup lang="ts">
import { computed, inject, type HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { STEP_KEYS, clamp, colorPickerHueClassName, colorPickerHueGripClassName, colorPickerHueThumbClassName, colorPickerKey, hueBackground, useDrag } from "."

// The hue bar: drag along it, or move its thumb with the arrow keys.
const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
const picker = inject(colorPickerKey)
if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
const { hsv, hex, apply, commit } = picker.state
const drag = useDrag(({ x }) => apply({ ...hsv.value, h: x * 359 }), commit)

function onKeyDown(e: KeyboardEvent) {
  if (picker!.disabled.value || !STEP_KEYS.has(e.key)) return
  const { h } = hsv.value
  const step = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 10 : 1
  let next: number
  if (e.key === "Home") next = 0
  else if (e.key === "End") next = 359
  else next = clamp(Math.round(h) + (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageUp" ? step : -step), 0, 359)
  e.preventDefault()
  apply({ ...hsv.value, h: next })
  commit()
}

const now = computed(() => Math.round(hsv.value.h))
</script>

<!-- Dragging here moves the thumb; a bottom Sheet around it must not take the drag as a swipe. -->
<template>
  <div data-slot="color-picker-hue" data-sheet-swipe-ignore="" :class="cn(colorPickerHueClassName, className)" :style="{ background: hueBackground }" v-on="picker.disabled.value ? {} : drag">
    <div
      data-slot="color-picker-hue-thumb"
      role="slider"
      :tabindex="picker.disabled.value ? undefined : 0"
      :aria-disabled="picker.disabled.value || undefined"
      :aria-label="picker.labels.value.hue"
      aria-valuemin="0"
      aria-valuemax="359"
      :aria-valuenow="now"
      :aria-valuetext="`${hex}, ${now}°`"
      :class="colorPickerHueThumbClassName"
      :style="{ left: `${(hsv.h / 359) * 100}%`, top: '50%' }"
      @keydown="onKeyDown"
    >
      <span aria-hidden="true" :class="colorPickerHueGripClassName" />
    </div>
  </div>
</template>
