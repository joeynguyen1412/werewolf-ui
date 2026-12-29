<script setup lang="ts">
import { ref } from "vue"
import { Calendar } from "@/registry/werewolf/vue/ui/calendar"
import { calendarProps, handleDateChange } from "../../../../../apps/docs/test/helpers/date-picker-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, unknown>>(initial)
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <div>
    <button type="button" id="prev">Prev</button>
    <Calendar
      v-if="held.mounted !== false"
      v-bind="calendarProps(held, initial)"
      @update:value="(value: unknown) => handleDateChange(held, app, value)"
    />
    <button type="button" id="next">Next</button>
    <p id="outside" style="margin-top: 320px">Outside</p>
  </div>
</template>

<style>
  [data-slot="calendar"] * { animation: none !important; transition: none !important }
</style>
