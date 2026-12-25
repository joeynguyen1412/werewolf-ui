import { afterEach, beforeAll } from "vitest"

import data from "../../../apps/docs/test/combobox-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

beforeAll(() => {
  // jsdom has no layout; the floating list only needs these to exist.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.scrollIntoView ??= () => {}
  // Without layout every element is at 0,0, so the list would seem to be under each press. Put it elsewhere.
  const rect = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function () {
    return this.matches('[data-slot="combobox-content"]') ? new DOMRect(500, 500, 100, 100) : rect.call(this)
  }
})
afterEach(() => {
  document.body.innerHTML = ""
})

// value and open are bound as packages/svelte/README.md says: only the app stores a controlled one.
const imports = [
  ui("combobox", "Combobox", "ComboboxGroup", "ComboboxItem"),
  'import { comboboxProps, grouped, hear, keepKeys, recordKey } from "../../../../apps/docs/test/helpers/combobox-app"',
  `import data from "../../../../apps/docs/test/combobox-scenarios.json"`,
]
const markup = `
{#snippet option(item)}<ComboboxItem value={item.value} textValue={item.text} disabled={item.disabled}>{item.label}</ComboboxItem>{/snippet}
<form onsubmit={(event) => event.preventDefault()} onkeydown={(event) => recordKey(app, event)}>
  <button type="reset">Reset</button>
  <div onkeydown={(event) => held.stopKeys && event.stopPropagation()}>
  {#if held.mounted !== false}
    {@const items = grouped(held.items ?? data.items)}
    {@const { value: _value, open: _open, ...passed } = comboboxProps(held, initial)}
    <Combobox
      aria-label="Fruit"
      emptyText="No fruit found."
      {...passed}
      bind:value={() => ("value" in initial ? (held.value ?? undefined) : held.ownValue), (next) => { if (!("value" in initial)) held.ownValue = next }}
      bind:open={() => ("open" in initial ? held.open : held.ownOpen), (next) => { if (!("open" in initial)) held.ownOpen = next }}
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
  <p id="outside">Outside</p>
</form>
`

// The popup draws the first time the list opens, and hears a press outside, on real timers, which the runner's fake
// clock does not move.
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
