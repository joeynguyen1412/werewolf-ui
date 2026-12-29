<script lang="ts">
  import { Calendar } from "@/registry/werewolf/svelte/ui/calendar"
  import { calendarProps, handleDateChange } from "../../../../../apps/docs/test/helpers/date-picker-app"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const passed = $derived.by(() => {
    const { value: _value, ...rest } = calendarProps(held, initial)
    return rest
  })
</script>

<div>
  <button type="button" id="prev">Prev</button>
  {#if held.mounted !== false}
    {#if "value" in initial}
      <Calendar
        {...passed}
        bind:value={() => calendarProps(held, initial).value, () => {}}
        onValueChange={(value) => handleDateChange(held, app, value)}
      />
    {:else}
      <Calendar
        {...passed}
        onValueChange={(value) => handleDateChange(held, app, value)}
      />
    {/if}
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside" style="margin-top: 320px">Outside</p>
</div>

<style>
  :global([data-slot="calendar"] *) { animation: none !important; transition: none !important }
</style>
