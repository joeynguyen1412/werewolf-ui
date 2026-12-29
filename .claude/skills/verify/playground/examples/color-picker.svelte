<script lang="ts">
  import { ColorPicker } from "@/registry/werewolf/svelte/ui/color-picker"
  import { colorPickerProps, handleColorChange } from "../../../../../apps/docs/test/helpers/color-picker-app"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  let own = $state<{ value?: string; open?: boolean }>({})
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const passed = $derived.by(() => {
    const { value: _value, open: _open, ...rest } = colorPickerProps(held, initial)
    return rest
  })
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <button type="reset">Reset</button>
  {#if held.mounted !== false}
    <ColorPicker
      aria-label="Accent color"
      {...passed}
      bind:value={() => ("value" in initial ? (held.value ?? undefined) : own.value), (next) => { if (!("value" in initial)) own.value = next }}
      bind:open={() => ("open" in initial ? held.open : own.open), (next) => { if (!("open" in initial)) own.open = next }}
      onValueChange={(value) => handleColorChange(held, app, value)}
      onValueCommit={(value) => app.change("commit", value)}
      onOpenChange={(open) => app.change("open", open)}
    />
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside" style="margin-top: 320px">Outside</p>
</form>

<style>
  :global([data-slot="color-picker-content"]) { animation: none !important; transition: none !important }
</style>
