<script setup lang="ts">
import { ref } from "vue"
import { Slider } from "@/registry/werewolf/vue/ui/slider"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const props = ref<Record<string, unknown>>({ value: [50], ...(window as any).scenarioProps })
const set = (next: Record<string, unknown>) => { props.value = { ...props.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <span id="slider-label">Range</span>
  <button id="prev" type="button">Prev</button>
  <div v-if="props.mounted !== false" :dir="props.boxDir as string | undefined" :style="{ width: props.orientation === 'vertical' ? undefined : '200px', height: props.orientation === 'vertical' ? '200px' : undefined }">
    <Slider
      v-bind="props"
      :ariaLabel="props.ariaLabelledby ? undefined : 'Volume'"
      :ariaLabelledby="props.ariaLabelledby as string | undefined"
      @update:value="(value: number[]) => app.change('value', value)"
    />
  </div>
  <button id="next" type="button">Next</button>
</template>
