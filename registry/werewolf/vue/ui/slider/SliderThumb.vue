<script setup lang="ts">
import { inject, ref } from "vue"
import { SliderThumb } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  matchesFocusVisible,
  sliderGripClassName,
  sliderInlineThumbClassName,
  sliderPressKey,
  sliderThumbClassName,
  sliderValueClassName,
  sliderValuePlacement,
} from "."

const {
  label,
  labelledby,
  valueText,
  announceValueText,
  orientation,
  inline = false,
} = defineProps<{
  label?: string
  labelledby?: string
  valueText?: string
  /** True with formatValue: screen readers read valueText instead of the bare number. */
  announceValueText: boolean
  orientation: "horizontal" | "vertical"
  /** variant inline: a 2px handle line with no grip and no tooltip, since the value is always printed. */
  inline?: boolean
}>()
const press = inject(sliderPressKey)!
const focused = ref(false)
// True after a keyboard move, or a keyboard focus (focus-visible); a pointer press turns it off.
const keyboard = ref(false)
function onFocus(event: FocusEvent) {
  focused.value = true
  // A press moves focus to the nearest thumb; that focus is not a keyboard one.
  keyboard.value = !press.pressed.value && matchesFocusVisible(event.currentTarget as Element)
}
function onBlur() {
  focused.value = false
  keyboard.value = false
}
</script>

<template>
  <SliderThumb
    data-slot="slider-thumb"
    :aria-label="label"
    :aria-labelledby="labelledby"
    :aria-valuetext="announceValueText ? valueText : undefined"
    :class="inline ? sliderInlineThumbClassName : sliderThumbClassName"
    @focus="onFocus"
    @blur="onBlur"
    @keydown="keyboard = true"
    @pointerdown="keyboard = false"
  >
    <span v-if="!inline" aria-hidden="true" data-slot="slider-grip" :class="sliderGripClassName" />
    <span
      v-if="!inline && focused && (press.pressing.value || keyboard) && valueText !== undefined"
      data-slot="slider-value"
      aria-hidden="true"
      :class="cn(sliderValueClassName, sliderValuePlacement[orientation])"
      >{{ valueText }}</span
    >
  </SliderThumb>
</template>
