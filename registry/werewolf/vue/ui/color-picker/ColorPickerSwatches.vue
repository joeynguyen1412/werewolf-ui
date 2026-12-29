<script setup lang="ts">
import { inject } from "vue"

import { colorPickerKey, colorPickerPresetClassName, colorPickerSwatchesClassName, hexToHsv, normalizeHex } from "."

// The presets: one press picks the color.
const picker = inject(colorPickerKey)
if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
const { hex, hsv, apply, commit } = picker.state
function canonical(preset: string) {
  return normalizeHex(preset) ?? preset
}
function pick(preset: string) {
  picker!.revertHex.value?.()
  apply(hexToHsv(canonical(preset), hsv.value.h))
  commit()
}
</script>

<template>
  <div v-if="picker.swatches.value.length" data-slot="color-picker-swatches" :class="colorPickerSwatchesClassName">
    <button
      v-for="preset in picker.swatches.value"
      :key="preset"
      type="button"
      :disabled="picker.disabled.value"
      :aria-label="preset"
      :aria-pressed="canonical(preset) === hex"
      :class="colorPickerPresetClassName"
      :style="{ backgroundColor: canonical(preset) }"
      @click="pick(preset)"
    />
  </div>
</template>
