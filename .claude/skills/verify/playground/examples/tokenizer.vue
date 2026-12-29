<script setup lang="ts">
import { ref } from "vue"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { Tokenizer } from "@/registry/werewolf/vue/ui/tokenizer"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, any> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, any>>({ ...initial })
const submits = ref<string[][]>([])
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
const controlled = "value" in initial

function onSubmit(event: Event) {
  event.preventDefault()
  const tags = new FormData(event.currentTarget as HTMLFormElement).getAll(held.value.name ?? "tags").map(String)
  submits.value = [...submits.value, tags]
}
</script>

<template>
  <form @submit="onSubmit">
    <button type="button" id="prev">Prev</button>
    <Dialog v-if="held.inDialog" :open="held.dialogOpen ?? true" @update:open="(open: boolean) => set({ dialogOpen: open })">
      <DialogContent>
        <DialogTitle>Tags</DialogTitle>
        <DialogDescription>Edit tags</DialogDescription>
        <Tokenizer
          v-if="held.mounted !== false"
          aria-label="Tags"
          :size="held.size"
          :max="held.max"
          :name="held.name"
          :disabled="Boolean(held.disabled)"
          :placeholder="held.placeholder"
          :invalid="Boolean(held.invalid)"
          v-bind="controlled ? { value: held.value ?? [] } : { defaultValue: held.defaultValue }"
          @update:value="(next: string[]) => app.change('value', next)"
        />
      </DialogContent>
    </Dialog>
    <Tokenizer
      v-else-if="held.mounted !== false"
      aria-label="Tags"
      :size="held.size"
      :max="held.max"
      :name="held.name"
      :disabled="Boolean(held.disabled)"
      :placeholder="held.placeholder"
      :invalid="Boolean(held.invalid)"
      v-bind="controlled ? { value: held.value ?? [] } : { defaultValue: held.defaultValue }"
      @update:value="(next: string[]) => app.change('value', next)"
    />
    <button type="button" id="next">Next</button>
    <button type="submit" id="submit">Submit</button>
    <output id="submits">{{ JSON.stringify(submits) }}</output>
    <p id="outside" style="margin-top: 120px">Outside</p>
  </form>
</template>
