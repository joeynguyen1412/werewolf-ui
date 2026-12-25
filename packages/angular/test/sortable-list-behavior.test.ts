import { afterEach, describe, expect, test, vi } from "vitest"

import { Dialog, DialogContent, DialogTitle, Portal } from "@/registry/werewolf/angular/ui/dialog"
import { SortableList, SortableListItem } from "@/registry/werewolf/angular/ui/sortable-list"
import { escapeTaken, press } from "../../../apps/docs/test/helpers/sortable-app"
import { $, change, key, show, wait } from "./helpers/act"

const LIST = [SortableList, SortableListItem]

describe("SortableList", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  // Chromium gives a disabled button pointer events. The scenario runner gives it none, so this sends the press itself.
  test("a press on a disabled handle starts no drag", () => {
    const { host, draw } = show(LIST, `<ww-sortable-list label="Widgets" disabled><ww-sortable-list-item value="a" label="Alpha" /></ww-sortable-list>`)
    $(host, "button:disabled").dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0 }))
    draw()
    expect($(host, "ul").hasAttribute("data-sorting")).toBe(false)
  })

  // jsdom does not scroll, so this checks how focus is given back.
  test("focus kept after an order the app set does not scroll the page", () => {
    const { host, fixture } = show(LIST, `<ww-sortable-list label="Widgets" [value]="value">@for (row of rows; track row) {<ww-sortable-list-item [value]="row" [label]="row" />}</ww-sortable-list>`, { rows: ["a", "b", "c"], value: ["a", "b", "c"] })
    $(host, '[aria-label="Move a"]').focus()
    const focus = vi.spyOn(HTMLElement.prototype, "focus")
    change(fixture, { value: ["b", "c", "a"] })
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]])
    expect(document.activeElement).toBe($(host, '[aria-label="Move a"]'))
    focus.mockRestore()
  })

  const two = `<ww-sortable-list label="Widgets" [value]="value">@for (row of value; track row) {<ww-sortable-list-item [value]="row" [label]="row" />}</ww-sortable-list>`

  test("Escape is taken only while a pointer drags", () => {
    const { host, draw, destroy } = show(LIST, two, { value: ["a", "b"] })
    expect(escapeTaken()).toBe(false)
    press($(host, '[aria-label="Move a"]'), "pointerdown")
    draw()
    expect(escapeTaken()).toBe(true)
    expect(escapeTaken()).toBe(false)
    press($(host, '[aria-label="Move a"]'), "pointerdown")
    destroy()
    expect(escapeTaken()).toBe(false)
  })

  const dialog = () => {
    const view = show(
      [Dialog, DialogContent, DialogTitle, Portal, ...LIST],
      `<div wwDialog [(open)]="open">
        <ww-dialog-content *wwPortal>
          <h2 wwDialogTitle>Widgets</h2>
          <ww-sortable-list label="Widgets" [disabled]="off"><ww-sortable-list-item value="a" label="Alpha" /><ww-sortable-list-item value="b" label="Beta" /></ww-sortable-list>
          <ww-sortable-list label="Others"><ww-sortable-list-item value="x" label="Other" /></ww-sortable-list>
        </ww-dialog-content>
      </div>`,
      { open: true, off: false },
    )
    view.draw()
    const row = $(document.body, '[aria-label="Move Alpha"]')
    row.focus()
    const press = (...keys: string[]) => {
      for (const name of keys) key(row, name), view.draw()
    }
    return { ...view, row, press }
  }

  test("Escape on a picked up row keeps a Dialog open, and the next Escape closes it", () => {
    const { state, row, press, destroy } = dialog()
    press(" ", "ArrowDown", "Escape")
    expect(state.open).toBe(true)
    expect($(document.body, '[role="status"]').textContent).toBe("Move canceled. Alpha is back at position 1 of 2.")
    expect(document.activeElement).toBe(row)
    press("Escape")
    expect(state.open).toBe(false)
    destroy()
  })

  test.each(["a drop", "the list is disabled"])("Escape after %s reaches the Dialog", (end) => {
    const { state, fixture, press, destroy } = dialog()
    press(" ")
    if (end === "a drop") press(" ")
    else change(fixture, { off: true })
    press("Escape")
    expect(state.open).toBe(false)
    destroy()
  })

  // Angular redraws on a later frame, and a key can come first. Nothing is drawn between these presses.
  test("Escape right after a pick up, a move or a drop finds the pick up as it is", () => {
    const { state, row, destroy } = dialog()
    for (const name of [" ", "ArrowDown", "Escape"]) key(row, name)
    expect(state.open).toBe(true)
    for (const name of [" ", " ", "Escape"]) key(row, name)
    expect(state.open).toBe(false)
    destroy()
  })

  test("a keyboard move scrolls its row into view, and an order the app sets does not", () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    const { host, fixture, draw } = show(LIST, two, { value: ["a", "b"] })
    const handle = $(host, '[aria-label="Move a"]')
    handle.focus()
    for (const name of [" ", "ArrowDown"]) key(handle, name), draw()
    expect(scroll.mock.contexts).toEqual([handle])
    expect(scroll.mock.calls).toEqual([[{ block: "nearest" }]])
    change(fixture, { value: ["b", "a"] })
    expect(scroll).toHaveBeenCalledTimes(1)
    delete (Element.prototype as Partial<Element>).scrollIntoView
  })

  test("richer content in a row, its own attributes, and labels in another language", () => {
    const { host, state, draw } = show(
      LIST,
      `<ww-sortable-list label="Việc" [(value)]="value" [labels]="{ handle: 'Dời {label}', moved: '{label}: {position}/{total}' }">
        <ww-sortable-list-item value="a" label="Một" class="gap-xl" data-testid="one"><ng-template><b>Một</b></ng-template></ww-sortable-list-item>
        <ww-sortable-list-item value="b" label="Hai" />
      </ww-sortable-list>`,
      { value: ["b"] },
    )
    const row = $(host, '[data-testid="one"]')
    expect([row.tagName, row.className.includes("gap-xl"), $(row, "b").textContent]).toEqual(["LI", true, "Một"])
    const handle = $(host, '[aria-label="Dời Một"]')
    handle.focus()
    for (const name of [" ", "ArrowUp"]) key(handle, name), draw()
    expect(state.value).toEqual(["a", "b"])
    expect($(host, "[role=status]").textContent).toBe("Một: 1/2")
  })

  const widgets = () =>
    show(
      LIST,
      `<ww-sortable-list label="Widgets" [(value)]="value" [disabled]="off">@for (row of rows; track row) {<ww-sortable-list-item [value]="row" [label]="row" />}</ww-sortable-list>`,
      { rows: ["a", "b", "c"], value: ["a", "b", "c"], off: false },
    )
  const names = (host: HTMLElement) => [...host.querySelectorAll('[data-slot="sortable-list-content"]')].map((row) => row.textContent)
  const status = (host: HTMLElement) => $(host, "[role=status]").textContent

  test("keys pick a row up, move it and put it back, with the focus kept on its handle", () => {
    const { host, state, draw } = widgets()
    const handle = $(host, '[aria-label="Move a"]')
    const press = (name: string) => (key(handle, name), draw())
    handle.focus()
    press(" ")
    press("ArrowDown")
    press("ArrowDown")
    expect([names(host), status(host)]).toEqual([["b", "c", "a"], "a moved to position 3 of 3."])
    expect(document.activeElement).toBe(handle)
    press("Escape")
    expect([state.value, status(host)]).toEqual([["a", "b", "c"], "Move canceled. a is back at position 1 of 3."])
    press("Enter")
    press("End")
    handle.blur()
    draw()
    expect([names(host), status(host)]).toEqual([["b", "c", "a"], "Dropped a at position 3 of 3."])
  })

  test("a drag drops the row where the pointer lets go, and ends when the app changes the rows", () => {
    const { host, state, draw, fixture } = widgets()
    const measure = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const row = this.closest("li")
      const top = row ? [...row.parentElement!.children].indexOf(row) * 50 : 0
      return { top, height: 40 } as DOMRect
    })
    const drag = (type: string, clientY = 0) => {
      const event = new MouseEvent(type, { bubbles: true, clientY, button: 0 })
      Object.defineProperty(event, "pointerId", { value: 1 })
      $(host, '[aria-label="Move a"]').dispatchEvent(event)
      draw()
    }
    drag("pointerdown")
    drag("pointermove", 55)
    const [a, b, c] = [...host.querySelectorAll("li")].map((row) => row.style.translate)
    expect([a, b, c]).toEqual(["0 55px", "0 -50px", ""])
    drag("pointerup", 55)
    expect([state.value, status(host)]).toEqual([["b", "a", "c"], "Dropped a at position 2 of 3."])
    drag("pointerdown")
    change(fixture, { off: true })
    expect([$(host, "ul").hasAttribute("data-sorting"), status(host)]).toEqual([false, "Move canceled. a is back at position 2 of 3."])
    drag("pointermove", 55)
    drag("pointerup", 55)
    expect(state.value).toEqual(["b", "a", "c"])
    measure.mockRestore()
  })

  test("a key that moves nothing leaves focus where it goes", async () => {
    const { host, draw } = show([SortableList, SortableListItem], `<ww-sortable-list label="Widgets"><ww-sortable-list-item value="a" label="Alpha" /></ww-sortable-list><input />`)
    const handle = $(host, "button")
    const field = $(host, "input")
    // Tab from a handle at rest, and from one that is picked up. jsdom does not move focus itself.
    for (const before of [[], [" "]]) {
      handle.focus()
      for (const name of [...before, "Tab"]) key(handle, name)
      field.focus()
      draw()
      await wait(20)
      expect(document.activeElement).toBe(field)
    }
  })
})
