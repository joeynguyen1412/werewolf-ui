// @vitest-environment jsdom
import { act } from "react"
import { expect, test } from "vitest"

import { SortableList, SortableListItem } from "@/registry/werewolf/ui/sortable-list"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import { sortableStart, type SortableHeld } from "./helpers/sortable-app"
import { stubSortableLayout } from "./helpers/sortable-layout"
import data from "./sortable-list-scenarios.json"

scenarioTests(data as ScenarioData, ({ props }) => {
  const restore = stubSortableLayout()
  const field = mountReact<SortableHeld>(
    ({ items = [], value, defaultValue, uncontrolled, disabled, mounted = true }, app) =>
      mounted && (
        <SortableList label="Widgets" disabled={disabled} {...(uncontrolled ? { defaultValue } : { value })} onValueChange={next => app.change("value", next)}>
          {items.map(({ height = 48, ...item }) => <SortableListItem key={item.value} {...item} style={{ height }} />)}
        </SortableList>
      ),
    { ...sortableStart, ...(props as SortableHeld) })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})

// Chromium gives a disabled button pointer events. The scenario runner gives it none, so this sends the press itself.
test("a press on a disabled handle starts no drag", () => {
  const restore = stubSortableLayout()
  const field = mountReact(() => <SortableList label="Widgets" disabled><SortableListItem value="a" label="Alpha" /></SortableList>, {})
  act(() => { document.querySelector("button:disabled")!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0 })) })
  expect(document.querySelector("ul")!.hasAttribute("data-sorting")).toBe(false)
  field.destroy()
  restore()
})
