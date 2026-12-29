import { afterEach, beforeAll } from "vitest"

import data from "../../../apps/docs/test/command-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(() => {
  document.body.innerHTML = ""
})

const imports = [
  ui("command", "Command", "CommandDialog", "CommandGroup", "CommandItem", "CommandSeparator"),
  'import { commandProps, dialogProps, grouped, keepKeys, recordKey } from "../../../../apps/docs/test/helpers/command-app"',
  `import data from "../../../../apps/docs/test/command-scenarios.json"`,
]

const markup = `
{#snippet option(item)}
  <CommandItem value={item.value} textValue={item.text} keywords={item.keywords} shortcut={item.shortcut} disabled={item.disabled} onSelect={(value) => app.change("value", value)}>{item.label}</CommandItem>
{/snippet}
{#snippet list()}
  {@const items = grouped(held.items ?? data.items)}
  {#each items.loose as item (item.value)}{@render option(item)}{/each}
  {#each items.groups as group, index (group.heading)}
    {#if index > 0}<CommandSeparator />{/if}
    <CommandGroup heading={group.heading}>{#each group.items as item (item.value)}{@render option(item)}{/each}</CommandGroup>
  {/each}
{/snippet}
{#snippet body()}
  {@const { search: _search, ...passed } = commandProps(held, initial)}
  {#if "search" in initial}
    <Command
      label="Actions"
      emptyText="No results found."
      {...passed}
      bind:search={() => held.search ?? "", () => {}}
      onSearchChange={(value) => app.change("search", value)}
      onkeydown={(event) => keepKeys(held, event)}
    >{@render list()}</Command>
  {:else}
    <Command
      label="Actions"
      emptyText="No results found."
      {...passed}
      onSearchChange={(value) => app.change("search", value)}
      onkeydown={(event) => keepKeys(held, event)}
    >{@render list()}</Command>
  {/if}
{/snippet}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div onkeydown={(event) => recordKey(app, event)}>
  {#if held.dialog === true}
    {@const { open: _open, ...dialogPassed } = dialogProps(held, initial)}
    <button type="button" id="opener" onclick={() => { held.open = true }}>Open</button>
    <CommandDialog
      title="Workspace actions"
      {...dialogPassed}
      bind:open={() => ("open" in initial ? held.open : held.ownOpen), (next) => { if (!("open" in initial)) held.ownOpen = next }}
      onOpenChange={(open) => app.change("open", open)}
    >
      {@render body()}
    </CommandDialog>
  {:else}
    {@render body()}
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</div>
`

const realTimeout = window.setTimeout.bind(window)
scenarioTests(data as unknown as ScenarioData, async ({ props = {} }) => {
  const field = await mountScenarios(imports, markup, props)
  return {
    ...field,
    flush: async run => {
      await field.flush(run)
      await new Promise(resolve => realTimeout(resolve, 20))
    },
  }
})
