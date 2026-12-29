<script setup lang="ts">
import { ref } from "vue"
import { OtpInput } from "@/registry/werewolf/vue/ui/otp-input"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, any> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, any>>({ ...initial })
const submits = ref<string[]>([])
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
const controlled = "value" in initial

function onSubmit(event: Event) {
  event.preventDefault()
  const code = String(new FormData(event.currentTarget as HTMLFormElement).get(held.value.name ?? "code") ?? "")
  submits.value = [...submits.value, code]
}
</script>

<template>
  <form @submit="onSubmit">
    <button type="button" id="prev">Prev</button>
    <OtpInput
      v-if="held.mounted !== false"
      aria-label="Code"
      :length="held.length"
      :variant="held.variant"
      :pattern="held.pattern"
      :size="held.size"
      :name="held.name"
      :disabled="Boolean(held.disabled)"
      :readonly="held.readOnly ? true : undefined"
      :required="held.required ? true : undefined"
      :invalid="Boolean(held.invalid)"
      v-bind="controlled ? { value: held.value ?? '' } : { defaultValue: held.defaultValue }"
      @update:value="(next: string) => app.change('value', next)"
      @complete="(code: string) => app.change('complete', code)"
    />
    <button type="button" id="next">Next</button>
    <button type="submit" id="submit">Submit</button>
    <output id="submits">{{ JSON.stringify(submits) }}</output>
    <p id="outside" style="margin-top: 120px">Outside</p>
  </form>
</template>
