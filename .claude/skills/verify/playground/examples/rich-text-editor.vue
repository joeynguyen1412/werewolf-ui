<script setup lang="ts">
import { ref } from "vue"
import { RichTextEditor } from "@/registry/werewolf/vue/ui/rich-text-editor"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, any> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, any>>({ ...initial })
const sent = ref(0)
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
const controlled = "value" in initial

function onKeydown(event: KeyboardEvent) {
  if (held.value.sendOnEnter && event.key === "Enter" && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault()
    sent.value++
    app.change("send", sent.value)
  }
}
</script>

<template>
  <form @submit.prevent>
    <div @keydown="onKeydown">
      <RichTextEditor
        v-if="held.mounted !== false"
        aria-label="Notes"
        :value="controlled ? (held.value ?? '') : undefined"
        :default-value="controlled ? undefined : held.defaultValue"
        :placeholder="held.placeholder"
        :toolbar="held.toolbar"
        :disabled="Boolean(held.disabled)"
        :read-only="Boolean(held.readOnly)"
        :maxlength="held.maxLength"
        :show-count="Boolean(held.showCount)"
        @update:value="(html: string) => app.change('value', html)"
      />
    </div>
    <output id="sent-count">{{ sent }}</output>
    <button type="button" id="next">Next</button>
  </form>
</template>
