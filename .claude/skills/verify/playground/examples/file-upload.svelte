<script lang="ts">
  import { FileUpload, type FileUploadItem } from "@/registry/werewolf/svelte/ui/file-upload"
  import { fileUploadProps, handleFileUploadChange } from "../../../../../apps/docs/test/helpers/file-upload-app"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  let own = $state<{ value?: FileUploadItem[] }>({})
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const passed = $derived.by(() => {
    const { value: _value, ...rest } = fileUploadProps(held, initial)
    return rest
  })
</script>

<form class="max-w-lg" onsubmit={(event) => event.preventDefault()}>
  {#if held.mounted !== false}
    <FileUpload
      {...passed}
      bind:value={() => ("value" in initial ? (held.value ?? undefined) : own.value), (next) => { if (!("value" in initial)) own.value = next }}
      onValueChange={(items) => handleFileUploadChange(app, items)}
      onFilesAdd={(items) => app.change("filesAdd", items.map((item) => item.name))}
      onRemove={(item) => app.change("remove", item.id)}
      onRetry={held.onRetry ? (item) => app.change("retry", item.id) : undefined}
    />
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside" style="margin-top: 120px">Outside</p>
</form>
