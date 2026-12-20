<script setup lang="ts">
import { inject } from "vue"

import { colorPickerKey, colorPickerPresetClassName, colorPickerSwatchesClassName, hexToHsv } from "."

// The presets: one press picks the color.
const picker = inject(colorPickerKey)!
const { hex, hsv, apply, commit } = picker.state
function pick(preset: string) {
  apply(hexToHsv(preset, hsv.value.h))
  commit()
}
</script>

<template>
  <div v-if="picker.swatches.value.length" data-slot="color-picker-swatches" :class="colorPickerSwatchesClassName">
    <button
      v-for="preset in picker.swatches.value"
      :key="preset"
      type="button"
      :aria-label="preset"
      :aria-pressed="preset === hex"
      :class="colorPickerPresetClassName"
      :style="{ backgroundColor: preset }"
      @click="pick(preset)"
    />
  </div>
</template>
