<script lang="ts">
  import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/svelte/ui/combobox"
  import data from "../../../../../apps/docs/test/combobox-scenarios.json"
  import { comboboxProps, grouped, hear, keepKeys, recordKey, type Item } from "../../../../../apps/docs/test/helpers/combobox-app"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  // What the component holds itself when the scenario does not control it.
  let own = $state<{ value?: string; open?: boolean }>({})
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const items = $derived(grouped((held.items as Item[] | undefined) ?? data.items))
  const passed = $derived.by(() => {
    const { value: _value, open: _open, ...rest } = comboboxProps(held, initial)
    return rest
  })
</script>

{#snippet option(item: Item)}
  <ComboboxItem value={item.value} textValue={item.text} disabled={item.disabled}>{item.label}</ComboboxItem>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<form onsubmit={(event) => event.preventDefault()} onkeydown={(event) => recordKey(app, event)}>
  <button type="reset">Reset</button>
  <div onkeydown={(event) => held.stopKeys && event.stopPropagation()}>
  {#if held.mounted !== false}
    <Combobox
      aria-label="Fruit"
      emptyText="No fruit found."
      {...passed}
      bind:value={() => ("value" in initial ? (held.value ?? undefined) : own.value), (next) => { if (!("value" in initial)) own.value = next }}
      bind:open={() => ("open" in initial ? held.open : own.open), (next) => { if (!("open" in initial)) own.open = next }}
      onValueChange={(value) => app.change("value", value)}
      onOpenChange={(open) => app.change("open", open)}
      onkeydown={(event) => keepKeys(held, event)}
      onclick={() => hear(held, app, "click")}
      oninput={(event) => hear(held, app, "input", event.currentTarget.value)}
    >
      {#each items.loose as item (item.value)}{@render option(item)}{/each}
      {#each items.groups as group (group.heading)}
        <ComboboxGroup heading={group.heading}>{#each group.items as item (item.value)}{@render option(item)}{/each}</ComboboxGroup>
      {/each}
    </Combobox>
  {/if}
  </div>
  <button type="button" id="next">Next</button>
  <p id="outside" style="margin-top: 320px">Outside</p>
</form>

<!-- The page clock stands still and CSS time does not, so a list that leaves would leave at a different step each run. -->
<style>
  :global([data-slot="combobox-content"]) { animation: none !important }
</style>
