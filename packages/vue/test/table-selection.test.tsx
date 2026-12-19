import { describe, expect, test } from "vitest"
import { h, nextTick, ref } from "vue"
import { mount } from "@vue/test-utils"

import { Table as RTable, TableBody as RBody, TableCell as RCell, TableRow as RRow } from "@/registry/werewolf/ui/table"
import { TableRowSelect as RRowSelect, TableSelectAll as RAll, TableSelection as RSelection, TableSelectionBar as RBar } from "@/registry/werewolf/ui/table-selection"
import { Table as VTable, TableBody as VBody, TableCell as VCell, TableRow as VRow } from "@/registry/werewolf/vue/ui/table"
import { TableRowSelect as VRowSelect, TableSelectAll as VAll, TableSelection as VSelection, TableSelectionBar as VBar } from "@/registry/werewolf/vue/ui/table"
import { expectClientParity, expectParity } from "./helpers/parity"

const people = [
  { id: "a", name: "Linh" },
  { id: "b", name: "An" },
  { id: "c", name: "Minh" },
  { id: "d", name: "Hoa" },
  { id: "e", name: "Tuan" },
]

const react = (defaultValue: string[]) => (
  <RSelection defaultValue={defaultValue}>
    <RBar max={2}>
      <button type="button">Archive</button>
    </RBar>
    <RTable>
      <RBody>
        <RRow>
          <RCell>
            <RAll />
          </RCell>
        </RRow>
        {people.map((p) => (
          <RRow key={p.id}>
            <RCell>
              <RRowSelect value={p.id} label={p.name} />
            </RCell>
          </RRow>
        ))}
      </RBody>
    </RTable>
  </RSelection>
)
const vueSlots = {
  default: () => [
    h(VBar, { max: 2 }, () => h("button", { type: "button" }, "Archive")),
    h(VTable, null, () =>
      h(VBody, null, () => [
        h(VRow, null, () => h(VCell, null, () => h(VAll))),
        ...people.map((p) => h(VRow, { key: p.id }, () => h(VCell, null, () => h(VRowSelect, { value: p.id, label: p.name })))),
      ]),
    ),
  ],
}

describe("TableSelection", () => {
  test("on the server: no bar, the select-all box disabled", async () => {
    await expectParity(react(["a"]), VSelection, { defaultValue: ["a"] }, vueSlots)
  })

  test("in the browser: bar with names and +N, partly on", async () => {
    await expectClientParity(react(["c", "a", "d"]), VSelection, { defaultValue: ["c", "a", "d"] }, vueSlots)
  })

  test("in the browser: all picked hides Select all", async () => {
    const all = people.map((p) => p.id)
    await expectClientParity(react(all), VSelection, { defaultValue: all }, vueSlots)
  })

  test("select all, clear, and focus moves", async () => {
    const value = ref<string[]>([])
    const wrapper = mount(
      () => h(VSelection, { value: value.value, "onUpdate:value": (v: string[] | undefined) => (value.value = v ?? []) }, vueSlots),
      { attachTo: document.body },
    )
    await nextTick()
    expect(wrapper.find('[data-slot="table-selection-bar"]').exists()).toBe(false)
    await wrapper.findAll('[data-slot="table-row-select"]')[1].trigger("click")
    expect(value.value).toEqual(["b"])
    expect(wrapper.find('[data-slot="table-select-all"]').attributes("data-state")).toBe("indeterminate")
    expect(wrapper.find('[data-slot="table-selection"] > p[role="status"]').text()).toBe("1 of 5 rows selected")
    await wrapper.findAll('[data-slot="table-selection-bar"] button').find((b) => b.text() === "Select all")!.trigger("click")
    await nextTick()
    expect(value.value).toEqual(["b", "a", "c", "d", "e"])
    expect(document.activeElement?.textContent).toBe("Clear selection")
    await wrapper.findAll('[data-slot="table-selection-bar"] button').find((b) => b.text() === "Clear selection")!.trigger("click")
    await nextTick()
    expect(value.value).toEqual([])
    expect(document.activeElement?.getAttribute("data-slot")).toBe("table-select-all")
    await wrapper.find('[data-slot="table-select-all"]').trigger("click")
    expect(value.value).toEqual(["a", "b", "c", "d", "e"])
    await wrapper.find('[data-slot="table-select-all"]').trigger("click")
    expect(value.value).toEqual([])
    wrapper.unmount()
  })
})
