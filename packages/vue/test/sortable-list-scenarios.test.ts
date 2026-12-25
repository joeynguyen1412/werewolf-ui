import { expect, test } from "vitest"
import { h, nextTick } from "vue"

import { SortableList, SortableListItem } from "@/registry/werewolf/vue/ui/sortable-list"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { sortableStart, type SortableHeld } from "../../../apps/docs/test/helpers/sortable-app"
import { stubSortableLayout } from "../../../apps/docs/test/helpers/sortable-layout"
import data from "../../../apps/docs/test/sortable-list-scenarios.json"
import { mountVue } from "./helpers/scenarios"

scenarioTests(data as ScenarioData, ({ props }) => {
  const restore = stubSortableLayout()
  const field = mountVue(
    (held, app) => {
      const { items = [], value, defaultValue, uncontrolled, disabled, mounted = true } = held as SortableHeld
      return mounted
        ? h(
            SortableList,
            { label: "Widgets", disabled, ...(uncontrolled ? { defaultValue } : { value }), "onUpdate:value": (next: string[]) => app.change("value", next) },
            { default: () => items.map(({ height = 48, ...item }) => h(SortableListItem, { ...item, key: item.value, style: { height: `${height}px` } })) },
          )
        : null
    },
    { ...sortableStart, ...props },
  )
  return { ...field, destroy: () => { field.destroy(); restore() } }
})

// Chromium gives a disabled button pointer events. The scenario runner gives it none, so this sends the press itself.
test("a press on a disabled handle starts no drag", async () => {
  const restore = stubSortableLayout()
  const field = mountVue(() => h(SortableList, { label: "Widgets", disabled: true }, { default: () => [h(SortableListItem, { value: "a", label: "Alpha" })] }), {})
  // Vue drops an event that carries the same time as the mount.
  await new Promise((resolve) => setTimeout(resolve, 5))
  document.querySelector("button:disabled")!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0 }))
  await nextTick()
  expect(document.querySelector("ul")!.hasAttribute("data-sorting")).toBe(false)
  field.destroy()
  restore()
})
