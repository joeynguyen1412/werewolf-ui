import { expect, test, vi } from "vitest"
import { mount } from "@vue/test-utils"
import { h, nextTick } from "vue"

import { SortableList, SortableListItem } from "@/registry/werewolf/vue/ui/sortable-list"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { escapeTaken, press, sortableStart, type SortableHeld } from "../../../apps/docs/test/helpers/sortable-app"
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

// jsdom does not scroll, so this checks how focus is given back. examples/sortable-list-scroll.mjs checks the page.
test("focus kept after an order the app set does not scroll the page", async () => {
  const restore = stubSortableLayout()
  const field = mountVue(
    (held) => h(SortableList, { label: "Widgets", value: held.value as string[] }, { default: () => sortableStart.items.map((item) => h(SortableListItem, { ...item, key: item.value })) }),
    { value: sortableStart.value },
  )
  document.querySelector<HTMLElement>('[aria-label="Move Alpha"]')!.focus()
  const focus = vi.spyOn(HTMLElement.prototype, "focus")
  field.set({ value: ["b", "c", "d", "a"] })
  await nextTick()
  await nextTick()
  expect(focus.mock.calls).toEqual([[{ preventScroll: true }]])
  focus.mockRestore()
  field.destroy()
  restore()
})

// The compiler keys the two branches of a v-if 0 and 1, the same in every turn of a v-for.
test("rows written as v-if and v-else reorder by their values", async () => {
  const wrapper = mount(
    {
      components: { SortableList, SortableListItem },
      props: ["value"],
      template: `<SortableList label="Widgets" :value="value"><template v-for="v in ['a', 'b', 'c']" :key="v"><SortableListItem v-if="v === 'b'" :value="v" :label="v" /><SortableListItem v-else :value="v" :label="v" /></template></SortableList>`,
    },
    { props: { value: ["a", "b", "c"] } },
  )
  for (const value of [["c", "a", "b"], ["b", "c", "a"]]) {
    await wrapper.setProps({ value })
    expect(wrapper.findAll('[data-slot="sortable-list-content"]').map((row) => row.text())).toEqual(value)
  }
  wrapper.unmount()
})

const two = (held: { value?: string[] }) =>
  h(SortableList, { label: "Widgets", value: held.value }, { default: () => [h(SortableListItem, { key: "a", value: "a", label: "Alpha" }), h(SortableListItem, { key: "b", value: "b", label: "Beta" })] })
const alpha = () => document.querySelector<HTMLElement>('[aria-label="Move Alpha"]')!

test("Escape is taken only while a pointer drags", async () => {
  const field = mountVue(two, {})
  // The rows report their elements a tick after they mount.
  await nextTick()
  expect(escapeTaken()).toBe(false)
  press(alpha(), "pointerdown")
  await nextTick()
  expect(escapeTaken()).toBe(true)
  expect(escapeTaken()).toBe(false)
  press(alpha(), "pointerdown")
  field.destroy()
  expect(escapeTaken()).toBe(false)
})

test("a keyboard move scrolls its row into view, and an order the app sets does not", async () => {
  const scroll = vi.fn()
  Element.prototype.scrollIntoView = scroll
  const field = mountVue(two, { value: ["a", "b"] })
  alpha().focus()
  press(alpha(), "keydown", " ")
  press(alpha(), "keydown", "ArrowDown")
  await nextTick()
  expect(scroll.mock.contexts).toEqual([alpha()])
  expect(scroll.mock.calls).toEqual([[{ block: "nearest" }]])
  field.set({ value: ["b", "a"] })
  await nextTick()
  expect(scroll).toHaveBeenCalledTimes(1)
  field.destroy()
  delete (Element.prototype as Partial<Element>).scrollIntoView
})
