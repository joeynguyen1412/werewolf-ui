<script setup lang="ts">
import { ref } from "vue"
import { FileUpload, type FileUploadItem } from "@/registry/werewolf/vue/ui/file-upload"
import { fileUploadProps, handleFileUploadChange } from "../../../../../apps/docs/test/helpers/file-upload-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, unknown>>(initial)
const set = (next: Record<string, unknown>) => {
  held.value = { ...held.value, ...next }
}
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <form class="max-w-lg" @submit.prevent>
    <FileUpload
      v-if="held.mounted !== false"
      v-bind="fileUploadProps(held, initial)"
      :on-retry="held.onRetry ? (item: FileUploadItem) => app.change('retry', item.id) : undefined"
      @update:value="(items: FileUploadItem[]) => handleFileUploadChange(app, items)"
      @files-add="(items: FileUploadItem[]) => app.change('filesAdd', items.map((item) => item.name))"
      @remove="(item: FileUploadItem) => app.change('remove', item.id)"
    />
    <button type="button" id="next">Next</button>
    <p id="outside" style="margin-top: 120px">Outside</p>
  </form>
</template>
