<script lang="ts">
  import { DatePicker } from "@/registry/werewolf/svelte/ui/date-picker"
  import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/registry/werewolf/svelte/ui/dialog"
  import { datePickerProps, handleDateChange } from "../../../../../apps/docs/test/helpers/date-picker-app"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const passed = $derived.by(() => {
    const { value: _value, ...rest } = datePickerProps(held, initial)
    return rest
  })
</script>

<div>
  {#if held.mounted !== false}
    {#if held.inDialog}
      <Dialog open={Boolean(held.dialogOpen)} onOpenChange={(open) => app.change("dialogOpen", open)}>
        <DialogTrigger id="dialog-trigger">Open dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>Booking</DialogTitle>
          <DialogDescription>Choose dates</DialogDescription>
          {#if "value" in initial}
            <DatePicker
              {...passed}
              bind:value={() => datePickerProps(held, initial).value, () => {}}
              onValueChange={(value) => handleDateChange(held, app, value)}
            />
          {:else}
            <DatePicker
              {...passed}
              onValueChange={(value) => handleDateChange(held, app, value)}
            />
          {/if}
        </DialogContent>
      </Dialog>
    {:else if "value" in initial}
      <DatePicker
        {...passed}
        bind:value={() => datePickerProps(held, initial).value, () => {}}
        onValueChange={(value) => handleDateChange(held, app, value)}
      />
    {:else}
      <DatePicker
        {...passed}
        onValueChange={(value) => handleDateChange(held, app, value)}
      />
    {/if}
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside" style="margin-top: 320px">Outside</p>
</div>

<style>
  :global([data-slot="popover-content"], [data-slot="dialog-content"], [data-slot="calendar"] *) { animation: none !important; transition: none !important }
</style>
