import { describe, expect, test, vi } from "vitest"
import { flushSync, tick } from "svelte"

import { SortableList as RList, SortableListItem as RItem } from "@/registry/werewolf/ui/sortable-list"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = ui("sortable-list", "SortableList", "SortableListItem")

function key(element: Element, value: string) {
  element.dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true }))
  flushSync()
}

describe("SortableList", () => {
  const dialog = async () => {
    const changed = vi.fn()
    const view = await mountSvelte(
      sv(
        [imports, ui("dialog", "Dialog", "DialogContent", "DialogTitle")],
        `<Dialog defaultOpen onOpenChange={p.changed}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Widgets</DialogTitle>
            <SortableList label="Widgets" disabled={off}>
              <SortableListItem value="a" label="Alpha" />
              <SortableListItem value="b" label="Beta" />
            </SortableList>
            <SortableList label="Others"><SortableListItem value="x" label="Other" /></SortableList>
          </DialogContent>
        </Dialog>`,
        "let p = $props()\nlet off = $state(false)\nexport const disable = () => (off = true)",
      ),
      { changed },
    )
    await tick()
    const row = document.querySelector<HTMLButtonElement>('button[aria-label="Move Alpha"]')!
    row.focus()
    const press = async (...keys: string[]) => {
      for (const name of keys) {
        key(row, name)
        await tick()
      }
    }
    return { view, changed, row, press }
  }

  test("Escape on a picked up row keeps a Dialog open, and the next Escape closes it", async () => {
    const { view, changed, row, press } = await dialog()
    await press(" ", "ArrowDown", "Escape")
    expect(changed).not.toHaveBeenCalled()
    expect(document.querySelector('[role="status"]')!.textContent).toBe("Move canceled. Alpha is back at position 1 of 2.")
    expect(document.activeElement).toBe(row)
    await press("Escape")
    expect(changed.mock.calls).toEqual([[false]])
    view.destroy()
  })

  test.each(["a drop", "the list is disabled"])("Escape after %s reaches the Dialog", async (end) => {
    const { view, changed, press } = await dialog()
    await press(" ")
    if (end === "a drop") await press(" ")
    else {
      ;(view.instance as unknown as { disable: () => void }).disable()
      await tick()
    }
    await press("Escape")
    expect(changed.mock.calls).toEqual([[false]])
    view.destroy()
  })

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
        sv(
          imports,
          `<SortableList label="Widgets" size={p.size} defaultValue={["c", "a"]}>
            <SortableListItem value="a" label="Revenue" />
            <SortableListItem value="b" label="Visitors" disabled />
            <SortableListItem value="c" label="Errors"><strong>Errors</strong></SortableListItem>
          </SortableList>`,
          "let p = $props()",
        ),
        { props: { size }, ignore: /^aria-describedby$/ },
      )
    })

  test("a row takes its own attributes and class", async () => {
    await expectParity(
      <RList label="Widgets" className="max-w-sm">
        <RItem value="a" label="Revenue" className="font-medium" title="Total" />
      </RList>,
      sv(imports, `<SortableList label="Widgets" class="max-w-sm"><SortableListItem value="a" label="Revenue" class="font-medium" title="Total" /></SortableList>`),
      { ignore: /^aria-describedby$/ },
    )
  })

  test("keyboard: pick up, move, drop, and Escape puts it back", async () => {
    const changes: string[][] = []
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<SortableList label="Widgets" {onValueChange}>{#each ["a", "b", "c"] as v (v)}<SortableListItem value={v} label={v.toUpperCase()} />{/each}</SortableList>`,
        "let { onValueChange } = $props()",
      ),
      { onValueChange: (v: string[]) => changes.push(v) },
    )
    const handle = (v: string) => host.querySelector<HTMLButtonElement>(`[aria-label="Move ${v}"]`)!
    const order = () => [...host.querySelectorAll('[data-slot="sortable-list-content"]')].map((c) => c.textContent?.trim())
    const status = () => host.querySelector('[role="status"]')!.textContent
    handle("A").focus()
    key(handle("A"), " ")
    expect(status()).toBe("Picked up A. Position 1 of 3.")
    expect(handle("A").getAttribute("aria-pressed")).toBe("true")
    key(handle("A"), "ArrowDown")
    await tick()
    expect(order()).toEqual(["B", "A", "C"])
    expect(status()).toBe("A moved to position 2 of 3.")
    expect(document.activeElement).toBe(handle("A"))
    key(handle("A"), "Escape")
    await tick()
    expect(order()).toEqual(["A", "B", "C"])
    expect(status()).toBe("Move canceled. A is back at position 1 of 3.")
    key(handle("C"), "Enter")
    key(handle("C"), "Home")
    key(handle("C"), "Enter")
    await tick()
    expect(order()).toEqual(["C", "A", "B"])
    expect(changes.at(-1)).toEqual(["c", "a", "b"])
    destroy()
  })

  test("bind:value follows the order and a new item is appended", async () => {
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<SortableList label="Widgets" bind:value>{#each items as v (v)}<SortableListItem value={v} label={v} />{/each}</SortableList><output>{value?.join(",")}</output><button onclick={() => (items = [...items, "d"])}>add</button>`,
        `let value = $state<string[] | undefined>(["b", "a"])\nlet items = $state(["a", "b", "c"])`,
      ),
    )
    const order = () => [...host.querySelectorAll('[data-slot="sortable-list-content"]')].map((c) => c.textContent?.trim())
    expect(order()).toEqual(["b", "a", "c"])
    host.querySelector<HTMLButtonElement>("button:not([data-slot])")!.click()
    flushSync()
    expect(order()).toEqual(["b", "a", "c", "d"])
    const handle = host.querySelector<HTMLButtonElement>('[aria-label="Move c"]')!
    key(handle, " ")
    key(handle, "ArrowUp")
    expect(host.querySelector("output")!.textContent).toBe("b,c,a,d")
    destroy()
  })
})
