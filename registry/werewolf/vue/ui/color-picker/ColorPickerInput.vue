<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, useId, watch, watchEffect } from "vue"

import { Input } from "@/registry/werewolf/vue/ui/input"
import { Label } from "@/registry/werewolf/vue/ui/label"
import ColorPickerSwatch from "./ColorPickerSwatch.vue"
import { colorPickerHexErrorClassName, colorPickerHexFieldClassName, colorPickerHexRowClassName, colorPickerKey, hexToHsv, normalizeHex } from "."

// The hex field: the main way for screen reader users to pick a color. Typed text applies on Enter or blur.
const picker = inject(colorPickerKey)
if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
const { hex, hsv, apply, commit } = picker.state
const id = useId()
const errorId = useId()
const draft = ref<string | null>(null)
const text = computed(() => draft.value ?? hex.value)
const invalid = computed(() => draft.value !== null && normalizeHex(draft.value) === null)

watch(hex, () => (draft.value = null))

watchEffect(() => {
  picker.revertHex.value = () => {
    if (draft.value === null) return false
    draft.value = null
    return true
  }
})
onBeforeUnmount(() => (picker.revertHex.value = null))

function submit() {
  if (draft.value === null) return
  const next = normalizeHex(draft.value)
  if (!next) return
  apply(hexToHsv(next, hsv.value.h))
  commit()
  draft.value = null
}
function onKeyDown(e: KeyboardEvent) {
  if (e.key !== "Enter") return
  e.preventDefault()
  submit()
}
const size = computed(() => (picker.isDesktop.value ? "md" : "lg"))
</script>

<!-- The panel already dims as a whole, so a disabled field here would dim twice. -->
<template>
  <div data-slot="color-picker-hex" :class="colorPickerHexRowClassName">
    <Label :for="id">{{ picker.labels.value.hex }}</Label>
    <Input
      :id="id"
      :size="size"
      maxlength="7"
      spellcheck="false"
      autocomplete="off"
      :readonly="picker.disabled.value || undefined"
      :tabindex="picker.disabled.value ? -1 : undefined"
      :aria-disabled="picker.disabled.value || undefined"
      :model-value="text"
      :placeholder="picker.labels.value.hexPlaceholder"
      :aria-invalid="invalid || undefined"
      :aria-describedby="invalid && picker.labels.value.hexError ? errorId : undefined"
      :class="colorPickerHexFieldClassName"
      @update:model-value="(value: string) => (draft = value)"
      @blur="submit"
      @keydown="onKeyDown"
    >
      <template #leading-icon><ColorPickerSwatch :color="hex" :size="size" class="pointer-events-none" /></template>
    </Input>
    <p v-if="invalid && picker.labels.value.hexError" :id="errorId" role="alert" :class="colorPickerHexErrorClassName">{{ picker.labels.value.hexError }}</p>
  </div>
</template>
