<script lang="ts">
  import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/svelte/ui/command"
  import data from "../../../../../apps/docs/test/command-scenarios.json"
  import { commandProps, dialogProps, grouped, keepKeys, recordKey, type CommandItemData } from "../../../../../apps/docs/test/helpers/command-app"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  let own = $state<{ search?: string; open?: boolean }>({})
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const items = $derived(grouped((held.items as CommandItemData[] | undefined) ?? data.items))
  const passedCommand = $derived.by(() => {
    const { search: _search, ...rest } = commandProps(held, initial)
    return rest
  })
  const passedDialog = $derived.by(() => {
    const { open: _open, ...rest } = dialogProps(held, initial)
    return rest
  })
</script>

{#snippet option(item: CommandItemData)}
  <CommandItem value={item.value} textValue={item.text} keywords={item.keywords} shortcut={item.shortcut} disabled={item.disabled} onSelect={(value) => app.change("value", value)}>{item.label}</CommandItem>
{/snippet}

{#snippet list()}
  {#each items.loose as item (item.value)}{@render option(item)}{/each}
  {#each items.groups as group, index (group.heading)}
    {#if index > 0}<CommandSeparator />{/if}
    <CommandGroup heading={group.heading}>{#each group.items as item (item.value)}{@render option(item)}{/each}</CommandGroup>
  {/each}
{/snippet}

{#snippet command()}
  {#if "search" in initial}
    <Command
      label="Actions"
      emptyText="No results found."
      {...passedCommand}
      bind:search={() => held.search ?? "", () => {}}
      onSearchChange={(value) => app.change("search", value)}
      onkeydown={(event) => keepKeys(held, event)}
    >{@render list()}</Command>
  {:else}
    <Command
      label="Actions"
      emptyText="No results found."
      {...passedCommand}
      onSearchChange={(value) => app.change("search", value)}
      onkeydown={(event) => keepKeys(held, event)}
    >{@render list()}</Command>
  {/if}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div onkeydown={(event) => recordKey(app, event)}>
  {#if held.dialog === true}
    <button type="button" id="opener" onclick={() => { held.open = true }}>Open</button>
    <CommandDialog
      title="Workspace actions"
      {...passedDialog}
      bind:open={() => ("open" in initial ? held.open : own.open), (next) => { if (!("open" in initial)) own.open = next }}
      onOpenChange={(open) => app.change("open", open)}
    >
      {@render command()}
    </CommandDialog>
  {:else}
    {@render command()}
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside" style="margin-top: 320px">Outside</p>
</div>

<style>
  :global([data-slot="dialog-content"]), :global([data-slot="dialog-overlay"]) { animation: none !important; transition: none !important }
</style>
