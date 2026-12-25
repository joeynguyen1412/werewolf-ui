<script lang="ts">
  import { NumberInput } from "@/registry/werewolf/svelte/ui/number-input"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  let props = $state<Record<string, any>>({ value: 0, ...(window as any).scenarioProps })
  const set = (next: Record<string, unknown>) => Object.assign(props, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
</script>

{#if props.mounted !== false}
  <div dir={props.boxDir}>
    <NumberInput {...props} bind:value={() => props.value, () => {}} onValueChange={(value) => app.change("value", value, props.cap)} />
  </div>
{/if}
