<script setup lang="ts">
import { ref } from "vue"
import { NumberInput } from "@/registry/werewolf/vue/ui/number-input"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const props = ref<Record<string, unknown>>({ value: 0, ...(window as any).scenarioProps })
const set = (next: Record<string, unknown>) => { props.value = { ...props.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <div v-if="props.mounted !== false" :dir="props.boxDir as string | undefined">
    <NumberInput v-bind="props" @update:value="(value: number | null) => app.change('value', value, props.cap as number | undefined)" />
  </div>
</template>
