<script setup lang="ts">
import { ref } from "vue"
import { SortableList, SortableListItem } from "@/registry/werewolf/vue/ui/sortable-list"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"
import { sortableStart, type SortableHeld } from "../../../../../apps/docs/test/helpers/sortable-app"

const props = ref<SortableHeld>({ ...sortableStart, ...(window as any).scenarioProps })
const set = (next: Record<string, unknown>) => { props.value = { ...props.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <SortableList
    v-if="props.mounted !== false"
    label="Widgets"
    class="w-80"
    :disabled="props.disabled"
    v-bind="props.uncontrolled ? { defaultValue: props.defaultValue } : { value: props.value }"
    @update:value="(next: string[]) => app.change('value', next)"
  >
    <!-- Two kinds of row: giving every row a slot would add renders to what sortable-list-cost.mjs counts. -->
    <template v-for="item in props.items" :key="item.value">
      <SortableListItem v-if="item.field" :value="item.value" :label="item.label" :style="{ height: `${item.height ?? 48}px` }">
        <input :aria-label="`Note ${item.label}`" />
      </SortableListItem>
      <SortableListItem v-else :value="item.value" :label="item.label" :disabled="item.disabled" :style="{ height: `${item.height ?? 48}px` }" />
    </template>
  </SortableList>
</template>
