<script setup lang="ts">
import { computed, ref } from "vue"
import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/vue/ui/combobox"
import data from "../../../../../apps/docs/test/combobox-scenarios.json"
import { comboboxProps, grouped, hear, keepKeys, recordKey, type Item } from "../../../../../apps/docs/test/helpers/combobox-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, unknown>>(initial)
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
const items = computed(() => grouped((held.value.items as Item[] | undefined) ?? data.items))
</script>

<template>
  <form @submit.prevent @keydown="recordKey(app, $event)">
    <button type="reset">Reset</button>
    <div @keydown="held.stopKeys && $event.stopPropagation()">
    <Combobox
      v-if="held.mounted !== false"
      aria-label="Fruit"
      empty-text="No fruit found."
      v-bind="comboboxProps(held, initial)"
      @update:value="(value: string) => app.change('value', value)"
      @update:open="(open: boolean) => app.change('open', open)"
      @keydown="keepKeys(held, $event)"
      @click="hear(held, app, 'click')"
      @input="(event: Event) => hear(held, app, 'input', (event.target as HTMLInputElement).value)"
    >
      <ComboboxItem v-for="item in items.loose" :key="item.value" :value="item.value" :text-value="item.text" :disabled="item.disabled">{{ item.label }}</ComboboxItem>
      <ComboboxGroup v-for="group in items.groups" :key="group.heading" :heading="group.heading">
        <ComboboxItem v-for="item in group.items" :key="item.value" :value="item.value" :text-value="item.text" :disabled="item.disabled">{{ item.label }}</ComboboxItem>
      </ComboboxGroup>
    </Combobox>
    </div>
    <button type="button" id="next">Next</button>
    <p id="outside" style="margin-top: 320px">Outside</p>
  </form>
</template>

<!-- The page clock stands still and CSS time does not, so a list that leaves would leave at a different step each run. -->
<style>
  [data-slot="combobox-content"] { animation: none !important }
</style>
