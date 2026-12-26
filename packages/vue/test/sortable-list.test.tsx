import { describe, expect, test, vi } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"

import { SortableList as RList, SortableListItem as RItem } from "@/registry/werewolf/ui/sortable-list"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { SortableList as VList, SortableListItem as VItem } from "@/registry/werewolf/vue/ui/sortable-list"
import { expectParity } from "./helpers/parity"

describe("SortableList", () => {
  for (const size of ["sm", "md"] as const)
    test(`${size}, a saved order, a disabled item`, async () => {
      await expectParity(
        <RList label="Widgets" size={size} defaultValue={["c", "a"]}>
          <RItem value="a" label="Revenue" />
          <RItem value="b" label="Visitors" disabled />
          <RItem value="c" label="Errors">
            <strong>Errors</strong>
          </RItem>
        </RList>,
        VList,
        { label: "Widgets", size, defaultValue: ["c", "a"] },
        {
          default: () => [
            h(VItem, { value: "a", label: "Revenue" }),
            h(VItem, { value: "b", label: "Visitors", disabled: true }),
            h(VItem, { value: "c", label: "Errors" }, () => h("strong", "Errors")),
          ],
        },
        { ignore: /^aria-describedby$/ },
      )
    })

  // Vue's Dialog already leaves a handled Escape alone; this keeps it so.
  test("Escape on a picked up row keeps a Dialog open, and the next Escape closes it", async () => {
    const changed = vi.fn()
    const wrapper = mount(
      {
        render: () =>
          h(Dialog, { defaultOpen: true, "onUpdate:open": changed }, () =>
            h(DialogContent, { "aria-describedby": undefined }, () => [
              h(DialogTitle, () => "Widgets"),
              h(VList, { label: "Widgets" }, () => ["a", "b"].map((v) => h(VItem, { value: v, label: v, key: v }))),
            ]),
          ),
      },
      { attachTo: document.body },
    )
    await nextTick()
    const row = document.querySelector<HTMLButtonElement>('button[aria-label="Move a"]')!
    row.focus()
    const press = async (...keys: string[]) => {
      for (const key of keys) {
        row.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
        await nextTick()
      }
    }
    await press(" ", "ArrowDown", "Escape")
    expect(changed).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(row)
    await press("Escape")
    expect(changed.mock.calls).toEqual([[false]])
    wrapper.unmount()
  })

  test("keyboard: pick up, move, drop, and Escape puts it back", async () => {
    const wrapper = mount(VList, {
      props: { label: "Widgets" },
      slots: { default: () => ["a", "b", "c"].map((v) => h(VItem, { value: v, label: v.toUpperCase(), key: v })) },
      attachTo: document.body,
    })
    const handle = (v: string) => wrapper.find(`[aria-label="Move ${v}"]`)
    const order = () => wrapper.findAll('[data-slot="sortable-list-content"]').map((c) => c.text())
    const status = () => wrapper.find('[role="status"]').text()
    ;(handle("A").element as HTMLButtonElement).focus()
    await handle("A").trigger("keydown", { key: " " })
    expect(status()).toBe("Picked up A. Position 1 of 3.")
    expect(handle("A").attributes("aria-pressed")).toBe("true")
    await handle("A").trigger("keydown", { key: "ArrowDown" })
    await nextTick()
    expect(order()).toEqual(["B", "A", "C"])
    expect(status()).toBe("A moved to position 2 of 3.")
    expect(document.activeElement).toBe(handle("A").element)
    await handle("A").trigger("keydown", { key: "Escape" })
    await nextTick()
    expect(order()).toEqual(["A", "B", "C"])
    expect(status()).toBe("Move canceled. A is back at position 1 of 3.")
    await handle("C").trigger("keydown", { key: "Enter" })
    await handle("C").trigger("keydown", { key: "Home" })
    await handle("C").trigger("keydown", { key: "Enter" })
    await nextTick()
    expect(order()).toEqual(["C", "A", "B"])
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([["C", "A", "B"].map((v) => v.toLowerCase())])
    wrapper.unmount()
  })
})
