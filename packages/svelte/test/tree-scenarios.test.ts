import { afterEach } from "vitest"

import data from "../../../apps/docs/test/tree-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

const imports = [
  ui("tree", "Tree", "TreeItem"),
  'import data from "../../../../apps/docs/test/tree-scenarios.json"',
]
import { stubTreeDirection } from "../../../apps/docs/test/helpers/tree-app"

const markup = `
{#snippet treeNodes(items)}
  {#each items as item (item.value)}
    {#if item.children?.length}
      <TreeItem value={item.value} label={item.label} textValue={item.textValue} trailing={item.trailing} disabled={item.disabled}>
        {@render treeNodes(item.children)}
      </TreeItem>
    {:else}
      <TreeItem value={item.value} label={item.label} textValue={item.textValue} trailing={item.trailing} disabled={item.disabled} />
    {/if}
  {/each}
{/snippet}
<div>
  <button type="button" id="prev">Prev</button>
  <Tree
    aria-label="Files"
    selectionMode={held.selectionMode}
    checkboxes={held.checkboxes}
    size={held.size}
    defaultValue={held.defaultValue}
    defaultExpanded={held.defaultExpanded}
    bind:value={() => ("value" in initial ? (held.value ?? []) : held.ownValue), (next) => { if (!("value" in initial)) held.ownValue = next }}
    bind:expanded={() => ("expanded" in initial ? (held.expanded ?? []) : held.ownExpanded), (next) => { if (!("expanded" in initial)) held.ownExpanded = next }}
    onValueChange={(value) => app.change("value", value)}
    onExpandedChange={(expanded) => app.change("expanded", expanded)}
    onAction={(value) => app.change("action", value)}
  >
    {@render treeNodes(held.items ?? data.items)}
  </Tree>
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</div>
`

scenarioTests(data as unknown as ScenarioData, async ({ props = {} }) => {
  const restore = stubTreeDirection()
  const field = await mountScenarios(imports, markup, props)
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
