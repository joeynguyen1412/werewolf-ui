// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { expectKeySteps } from "./helpers/keyboard"
import { escapeTaken, press } from "./helpers/sortable-app"
import spec from "../../../components/sortable-list.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { SortableList, SortableListItem, moveValue, resolveOrder } from "@/registry/werewolf/ui/sortable-list"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const sortableSpec = spec as ComponentSpec
const ROW = 40
const GAP = 4

function list(props: Partial<React.ComponentProps<typeof SortableList>> = {}) {
  return (
    <SortableList label="Widgets" {...props}>
      <SortableListItem value="a" label="Alpha" />
      <SortableListItem value="b" label="Beta" />
      <SortableListItem value="c" label="Gamma" />
      <SortableListItem value="d" label="Delta" />
    </SortableList>
  )
}

describe("order helpers", () => {
  test("moveValue moves one value", () => {
    expect(moveValue(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"])
    expect(moveValue(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"])
  })
  test("resolveOrder drops missing values and appends new items", () => {
    expect(resolveOrder(["c", "x", "a"], ["a", "b", "c"])).toEqual(["c", "a", "b"])
  })
})

describe("SortableList", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const names = () => [...container.querySelectorAll('[data-slot="sortable-list-item"]')].map((row) => row.textContent)
  const handle = (label: string) => container.querySelector<HTMLButtonElement>(`button[aria-label="Move ${label}"]`)!
  const status = () => container.querySelector('[role="status"]')!.textContent
  const key = async (target: HTMLElement, k: string) => {
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
    })
  }

  test("renders a named list with one described handle per row", () => {
    const out = document.createElement("div")
    out.innerHTML = renderToStaticMarkup(list())
    expect(out.querySelector("ul")?.getAttribute("aria-label")).toBe("Widgets")
    const handles = out.querySelectorAll("button")
    expect(handles).toHaveLength(4)
    document.body.append(out)
    const described = document.getElementById(handles[0].getAttribute("aria-describedby")!)
    expect(described?.textContent).toContain("Press Space or Enter to pick up")
    expect(handles[0].getAttribute("aria-pressed")).toBe("false")
    out.remove()
  })

  test("defaultValue orders the rows; value controls them", async () => {
    await act(async () => root.render(list({ defaultValue: ["c", "a"] })))
    expect(names()).toEqual(["Gamma", "Alpha", "Beta", "Delta"])
    await act(async () => root.render(list({ value: ["d", "c", "b", "a"] })))
    expect(names()).toEqual(["Delta", "Gamma", "Beta", "Alpha"])
  })

  test("Escape is taken only while a pointer drags", async () => {
    await act(async () => root.render(list()))
    expect(escapeTaken()).toBe(false)
    for (const end of ["escape", "unmount"]) {
      await act(async () => { press(handle("Alpha"), "pointerdown") })
      if (end === "unmount") await act(async () => root.render(null))
      else await act(async () => { expect(escapeTaken()).toBe(true) })
      expect(escapeTaken()).toBe(false)
    }
  })

  // The Dialog renders into document.body, so these look there. The second list has no row picked up.
  test("Escape on a picked up row keeps a Dialog open, and the next Escape closes it", async () => {
    const changed = vi.fn()
    await act(async () =>
      root.render(
        <Dialog defaultOpen onOpenChange={changed}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Widgets</DialogTitle>
            {list()}
            <SortableList label="Others">
              <SortableListItem value="x" label="Other" />
            </SortableList>
          </DialogContent>
        </Dialog>
      )
    )
    const row = document.querySelector<HTMLButtonElement>('button[aria-label="Move Alpha"]')!
    await act(async () => row.focus())
    for (const k of [" ", "ArrowDown", "Escape"]) await key(row, k)
    expect(changed).not.toHaveBeenCalled()
    expect(document.querySelector('[role="status"]')!.textContent).toBe("Move canceled. Alpha is back at position 1 of 4.")
    expect(document.activeElement).toBe(row)
    await key(row, "Escape")
    expect(changed.mock.calls).toEqual([[false]])
  })

  test.each(["a drop", "the list is disabled"])("Escape after %s reaches the Dialog", async (end) => {
    const changed = vi.fn()
    const view = (disabled: boolean) => (
      <Dialog defaultOpen onOpenChange={changed}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Widgets</DialogTitle>
          {list({ disabled })}
        </DialogContent>
      </Dialog>
    )
    await act(async () => root.render(view(false)))
    const row = document.querySelector<HTMLButtonElement>('button[aria-label="Move Alpha"]')!
    await act(async () => row.focus())
    await key(row, " ")
    if (end === "a drop") await key(row, " ")
    else await act(async () => root.render(view(true)))
    await key(row, "Escape")
    expect(changed.mock.calls).toEqual([[false]])
  })

  test("a keyboard move scrolls its row into view, and an order the app sets does not", async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    await act(async () => root.render(list()))
    handle("Alpha").focus()
    await key(handle("Alpha"), " ")
    await key(handle("Alpha"), "ArrowDown")
    expect(scroll.mock.contexts).toEqual([handle("Alpha")])
    expect(scroll.mock.calls).toEqual([[{ block: "nearest" }]])
    await act(async () => root.render(list({ value: ["d", "c", "b", "a"] })))
    expect(scroll).toHaveBeenCalledTimes(1)
    delete (Element.prototype as Partial<Element>).scrollIntoView
  })

  test("the keyboard picks up, moves, and drops with announcements", async () => {
    const changes: string[][] = []
    await act(async () => root.render(list({ onValueChange: (v) => changes.push(v) })))
    handle("Alpha").focus()
    await key(handle("Alpha"), " ")
    expect(handle("Alpha").getAttribute("aria-pressed")).toBe("true")
    expect(container.querySelector('[data-dragging="true"]')?.textContent).toBe("Alpha")
    expect(status()).toBe("Picked up Alpha. Position 1 of 4.")
    await key(handle("Alpha"), "ArrowDown")
    expect(names()).toEqual(["Beta", "Alpha", "Gamma", "Delta"])
    expect(status()).toBe("Alpha moved to position 2 of 4.")
    expect(document.activeElement).toBe(handle("Alpha"))
    await key(handle("Alpha"), "End")
    expect(names()).toEqual(["Beta", "Gamma", "Delta", "Alpha"])
    await key(handle("Alpha"), "Enter")
    expect(status()).toBe("Dropped Alpha at position 4 of 4.")
    expect(handle("Alpha").getAttribute("aria-pressed")).toBe("false")
    expect(changes.at(-1)).toEqual(["b", "c", "d", "a"])
  })

  test("shared keyboard behaviors: a picked up row steps with arrows and jumps with Home and End", async () => {
    await act(async () => root.render(list()))
    await key(handle("Beta"), " ")
    await expectKeySteps(handle("Beta"), () => names().join(","), [
      { key: "ArrowDown", expected: "Alpha,Gamma,Beta,Delta" },
      { key: "ArrowUp", expected: "Alpha,Beta,Gamma,Delta" },
      { key: "End", expected: "Alpha,Gamma,Delta,Beta" },
      { key: "ArrowDown", expected: "Alpha,Gamma,Delta,Beta" },
      { key: "Home", expected: "Beta,Alpha,Gamma,Delta" },
    ])
  })

  test("arrows do nothing until a row is picked up, and stop at the ends", async () => {
    await act(async () => root.render(list()))
    await key(handle("Alpha"), "ArrowDown")
    expect(names()).toEqual(["Alpha", "Beta", "Gamma", "Delta"])
    await key(handle("Alpha"), "Enter")
    await key(handle("Alpha"), "ArrowUp")
    expect(names()).toEqual(["Alpha", "Beta", "Gamma", "Delta"])
  })

  test("Escape puts the row back where it was picked up", async () => {
    const changes: string[][] = []
    await act(async () => root.render(list({ onValueChange: (v) => changes.push(v) })))
    await key(handle("Beta"), " ")
    await key(handle("Beta"), "ArrowDown")
    await key(handle("Beta"), "ArrowDown")
    expect(names()).toEqual(["Alpha", "Gamma", "Delta", "Beta"])
    await key(handle("Beta"), "Escape")
    expect(names()).toEqual(["Alpha", "Beta", "Gamma", "Delta"])
    expect(status()).toBe("Move canceled. Beta is back at position 2 of 4.")
    expect(changes.at(-1)).toEqual(["a", "b", "c", "d"])
  })

  test("labels translate the handle name and the announcements", async () => {
    await act(async () => root.render(list({ labels: { handle: "Di chuyển {label}", pickedUp: "Đã nhấc {label}, {position}/{total}" } })))
    const button = container.querySelector<HTMLButtonElement>('button[aria-label="Di chuyển Alpha"]')!
    await key(button, " ")
    expect(status()).toBe("Đã nhấc Alpha, 1/4")
  })

  test("a disabled row or list has no working handle", async () => {
    await act(async () =>
      root.render(
        <SortableList label="Columns">
          <SortableListItem value="name" label="Name" disabled />
          <SortableListItem value="email" label="Email" />
        </SortableList>
      )
    )
    expect(handle("Name").disabled).toBe(true)
    expect(handle("Email").disabled).toBe(false)
    await act(async () => root.render(list({ disabled: true })))
    expect([...container.querySelectorAll("button")].every((button) => button.disabled)).toBe(true)
  })

  test("a pointer drag slides the rows in between and drops at the new place", async () => {
    const changes: string[][] = []
    await act(async () => root.render(list({ onValueChange: (v) => changes.push(v) })))
    const rows = [...container.querySelectorAll<HTMLElement>('[data-slot="sortable-list-item"]')]
    rows.forEach((row, index) => {
      const top = index * (ROW + GAP)
      row.getBoundingClientRect = () => ({ top, bottom: top + ROW, height: ROW, left: 0, right: 200, width: 200, x: 0, y: top, toJSON() {} })
    })
    const grip = handle("Alpha")
    const pointer = (type: string, clientY: number) =>
      act(async () => {
        const event = new MouseEvent(type, { bubbles: true, clientY, button: 0 })
        Object.defineProperty(event, "pointerId", { value: 1 })
        grip.dispatchEvent(event)
      })
    await pointer("pointerdown", 20)
    expect(container.querySelector("ul")?.getAttribute("data-sorting")).toBe("true")
    await pointer("pointermove", 20 + 2 * (ROW + GAP))
    const moved = [...container.querySelectorAll<HTMLElement>('[data-slot="sortable-list-item"]')]
    expect(moved[0].style.translate).toBe(`0 ${2 * (ROW + GAP)}px`)
    expect(moved[1].style.translate).toBe(`0 ${-(ROW + GAP)}px`)
    expect(moved[2].style.translate).toBe(`0 ${-(ROW + GAP)}px`)
    expect(moved[3].style.translate).toBe("")
    await pointer("pointerup", 20 + 2 * (ROW + GAP))
    expect(names()).toEqual(["Beta", "Gamma", "Alpha", "Delta"])
    expect(changes).toEqual([["b", "c", "a", "d"]])
    expect(container.querySelector("ul")?.hasAttribute("data-sorting")).toBe(false)
    expect([...container.querySelectorAll<HTMLElement>('[data-slot="sortable-list-item"]')].every((row) => row.style.translate === "")).toBe(true)
    expect(status()).toBe("Dropped Alpha at position 3 of 4.")
  })

  test("the dragged row follows the pointer with no lag and glides into its slot on drop", async () => {
    const classes = (element: Element) => element.className.split(/\s+/)
    await act(async () => root.render(list()))
    const rowsNow = () => [...container.querySelectorAll<HTMLElement>('[data-slot="sortable-list-item"]')]
    // Each row sits by its place in the list, plus its translate, like a browser lays it out.
    for (const row of rowsNow()) {
      row.getBoundingClientRect = () => {
        const index = [...row.parentElement!.children].indexOf(row)
        const top = index * (ROW + GAP) + (Number.parseFloat(row.style.translate.split(" ")[1] ?? "0") || 0)
        return { top, bottom: top + ROW, height: ROW, left: 0, right: 200, width: 200, x: 0, y: top, toJSON() {} }
      }
    }
    const grip = handle("Alpha")
    const pointer = (type: string, clientY: number) =>
      act(async () => {
        const event = new MouseEvent(type, { bubbles: true, clientY, button: 0 })
        Object.defineProperty(event, "pointerId", { value: 1 })
        grip.dispatchEvent(event)
      })
    await pointer("pointerdown", 20)
    // The translate transition is only on the rows that make way, never on the one under the pointer.
    const item = classes(rowsNow()[0])
    expect(item).toContain("motion-safe:in-data-sorting:not-data-dragging:transition-[translate,box-shadow,background-color]")
    expect(item.some((c) => /^motion-safe:in-data-sorting:transition-/.test(c))).toBe(false)
    // Let go 10px past the third slot: the row lands there and eases back the last 10px.
    await pointer("pointermove", 20 + 2 * (ROW + GAP) + 10)
    await pointer("pointerup", 20 + 2 * (ROW + GAP) + 10)
    expect(names()).toEqual(["Beta", "Gamma", "Alpha", "Delta"])
    const alpha = rowsNow()[2]
    expect(alpha.hasAttribute("data-settling")).toBe(true)
    expect(alpha.style.translate).toBe("")
    expect(classes(alpha)).toEqual(expect.arrayContaining(["motion-safe:data-settling:transition-[translate,box-shadow,background-color]", "data-settling:z-sticky"]))
    act(() => {
      const end = new Event("transitionend") as Event & { propertyName?: string }
      Object.defineProperty(end, "propertyName", { value: "translate" })
      alpha.dispatchEvent(end)
    })
    expect(alpha.hasAttribute("data-settling")).toBe(false)
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const slots: Record<string, string> = {
      root: "sortable-list",
      list: "sortable-list-list",
      sortableItem: "sortable-list-item",
      handle: "sortable-list-handle",
      icon: "sortable-list-handle",
      hitArea: "sortable-list-handle",
      content: "sortable-list-content",
    }
    for (const size of ["sm", "md"]) {
      const out = document.createElement("div")
      out.innerHTML = renderToStaticMarkup(list({ size: size as "sm" | "md" }))
      for (const binding of bindingsFor(sortableSpec, { size })) {
        const element = out.querySelector(`[data-slot="${slots[binding.part]}"]`)
        expect(element?.classList.contains(binding.className), `${size} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
      }
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="sortable-list"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the Vietnamese preview passes translated labels", () => {
    const defaults = defaultValues(controlsFor(sortableSpec))
    const code = previewCode(previewTree(sortableSpec, defaults, "vi"), "vi")
    expect(code).toContain('handle: "Di chuyển {label}"')
    expect(code).toContain("<SortableListItem")
  })
})
