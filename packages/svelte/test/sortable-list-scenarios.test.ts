import { expect, test } from "vitest"
import { flushSync } from "svelte"

import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { sortableStart } from "../../../apps/docs/test/helpers/sortable-app"
import { stubSortableLayout } from "../../../apps/docs/test/helpers/sortable-layout"
import data from "../../../apps/docs/test/sortable-list-scenarios.json"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

const rows = `{#each held.items as item (item.value)}<SortableListItem value={item.value} label={item.label} disabled={item.disabled} style="height: {item.height ?? 48}px" />{/each}`
const change = `onValueChange={(next) => app.change("value", next)}`

scenarioTests(data as ScenarioData, async ({ props }) => {
  const restore = stubSortableLayout()
  const field = await mountScenarios(
    ui("sortable-list", "SortableList", "SortableListItem"),
    `{#if held.mounted !== false}{#if held.uncontrolled}<SortableList label="Widgets" disabled={held.disabled} defaultValue={held.defaultValue} ${change}>${rows}</SortableList>{:else}<SortableList label="Widgets" disabled={held.disabled} bind:value={() => held.value, () => {}} ${change}>${rows}</SortableList>{/if}{/if}`,
    { ...sortableStart, ...props },
  )
  return { ...field, destroy: () => { field.destroy(); restore() } }
})

// Chromium gives a disabled button pointer events. The scenario runner gives it none, so this sends the press itself.
test("a press on a disabled handle starts no drag", async () => {
  const restore = stubSortableLayout()
  const field = await mountScenarios(ui("sortable-list", "SortableList", "SortableListItem"), `<SortableList label="Widgets" disabled><SortableListItem value="a" label="Alpha" /></SortableList>`, {})
  document.querySelector("button:disabled")!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0 }))
  flushSync()
  expect(document.querySelector("ul")!.hasAttribute("data-sorting")).toBe(false)
  field.destroy()
  restore()
})
