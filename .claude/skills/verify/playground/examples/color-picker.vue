<script setup lang="ts">
import { ref } from "vue"
import { ColorPicker } from "@/registry/werewolf/vue/ui/color-picker"
import { colorPickerProps, handleColorChange } from "../../../../../apps/docs/test/helpers/color-picker-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, unknown>>(initial)
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <form @submit.prevent>
    <button type="reset">Reset</button>
    <ColorPicker
      v-if="held.mounted !== false"
      aria-label="Accent color"
      v-bind="colorPickerProps(held, initial)"
      @update:value="(value: string) => handleColorChange(held, app, value)"
      @commit="(value: string) => app.change('commit', value)"
      @update:open="(open: boolean) => app.change('open', open)"
    />
    <button type="button" id="next">Next</button>
    <p id="outside" style="margin-top: 320px">Outside</p>
  </form>
</template>

<style>
  [data-slot="color-picker-content"] { animation: none !important; transition: none !important }
</style>
