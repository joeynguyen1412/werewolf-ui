import { describe, expect, test } from "vitest"

import { Button } from "@/registry/werewolf/angular/ui/button"
import * as Context from "@/registry/werewolf/angular/ui/context-menu"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, Portal } from "@/registry/werewolf/angular/ui/dropdown-menu"
import { key, show, wait } from "./helpers/act"

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!
/** jsdom has no PointerEvent; a MouseEvent with the pointer fields stands in for it. */
const pointer = (type: string, init: MouseEventInit = {}, pointerType = "mouse") => Object.assign(new MouseEvent(type, { bubbles: !/enter|leave/.test(type), cancelable: true, ...init }), { pointerType })
const item = (label: string) => [...document.querySelectorAll<HTMLElement>("[role^=menuitem]")].find((element) => element.textContent?.trim().startsWith(label))!
const press = (element: HTMLElement) => {
  element.dispatchEvent(pointer("pointerdown"))
  element.dispatchEvent(pointer("pointerup"))
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }))
}
const focused = () => document.activeElement?.textContent?.trim()

describe("DropdownMenu", () => {
  const imports = [Button, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, Portal]
  const template = `<main><ng-container wwDropdownMenu [(open)]="open" [modal]="modal">
    <button wwButton wwDropdownMenuTrigger>Actions</button>
    <ww-dropdown-menu-content *wwPortal [loop]="loop">
      <button wwDropdownMenuItem (select)="chosen.push('rename')">Rename</button>
      <div wwDropdownMenuItem disabled (select)="chosen.push('settings')">Settings</div>
      <div wwDropdownMenuCheckboxItem [(checked)]="grid" (select)="$event.preventDefault()">Grid</div>
      <div wwDropdownMenuRadioGroup [(value)]="sort">
        <div wwDropdownMenuRadioItem value="edited">Last edited</div>
        <div wwDropdownMenuRadioItem value="name">Name</div>
      </div>
      <ng-container wwDropdownMenuSub>
        <div wwDropdownMenuSubTrigger>Move to</div>
        <ww-dropdown-menu-sub-content *wwPortal>
          <div wwDropdownMenuItem (select)="chosen.push('drafts')">Drafts</div>
          <div wwDropdownMenuItem>Archive</div>
        </ww-dropdown-menu-sub-content>
      </ng-container>
      <a wwDropdownMenuItem href="#team">Team</a>
    </ww-dropdown-menu-content>
  </ng-container><button id="other">Other</button></main>`
  const start = (over = {}) => show(imports, template, { open: false, modal: true, loop: false, grid: false, sort: "edited", chosen: [] as string[], ...over })
  const open = async (how: "pointer" | "ArrowDown" | "Enter" = "ArrowDown", over = {}) => {
    const shown = start(over)
    slot("dropdown-menu-trigger").focus()
    if (how === "pointer") slot("dropdown-menu-trigger").dispatchEvent(pointer("pointerdown"))
    else key(slot("dropdown-menu-trigger"), how)
    shown.draw()
    await wait(10)
    return shown
  }

  test("a press opens it with the menu itself focused; a key opens it on the first item", async () => {
    const pressed = await open("pointer")
    expect(document.activeElement).toBe(slot("dropdown-menu-content"))
    expect(slot("dropdown-menu-content").getAttribute("aria-labelledby")).toBe(slot("dropdown-menu-trigger").id)
    expect(slot("dropdown-menu-trigger").getAttribute("aria-controls")).toBe(slot("dropdown-menu-content").id)
    pressed.destroy()
    for (const name of ["ArrowDown", "Enter"] as const) {
      const shown = await open(name)
      expect(focused()).toBe("Rename")
      expect(item("Rename").hasAttribute("data-highlighted")).toBe(true)
      shown.destroy()
    }
  })

  test("a right press, or Ctrl with a press, does not open it", () => {
    const { state } = start()
    slot("dropdown-menu-trigger").dispatchEvent(pointer("pointerdown", { button: 2 }))
    slot("dropdown-menu-trigger").dispatchEvent(pointer("pointerdown", { ctrlKey: true }))
    expect(state.open).toBe(false)
  })

  test("arrow keys, Home and End move past disabled items and stop at the ends, or wrap with loop", async () => {
    const shown = await open()
    const active = () => document.activeElement as HTMLElement
    key(active(), "ArrowDown")
    expect(focused()).toBe("Grid")
    key(active(), "ArrowUp")
    key(active(), "ArrowUp")
    expect(focused()).toBe("Rename")
    key(active(), "End")
    key(active(), "ArrowDown")
    expect(focused()).toBe("Team")
    key(active(), "Home")
    expect(focused()).toBe("Rename")
    shown.destroy()
    await open("ArrowDown", { loop: true })
    key(active(), "ArrowUp")
    expect(focused()).toBe("Team")
    key(active(), "ArrowDown")
    expect(focused()).toBe("Rename")
  })

  test("typing finds an item, also with a space in what is typed", async () => {
    const { state } = await open()
    key(document.activeElement as HTMLElement, "n")
    expect(focused()).toBe("Name")
    await wait(1010)
    for (const letter of "last ed") key(document.activeElement as HTMLElement, letter)
    expect(focused()).toBe("Last edited")
    expect(state.open).toBe(true)
  })

  test("choosing an item reports it, closes the menu and gives focus back", async () => {
    const { state, draw } = await open("pointer")
    press(item("Rename"))
    draw()
    await wait(10)
    expect(state.chosen).toEqual(["rename"])
    expect(state.open).toBe(false)
    expect(document.activeElement).toBe(slot("dropdown-menu-trigger"))
  })

  test("a press that starts on the trigger and ends on an item chooses it", async () => {
    const { state } = await open("pointer")
    item("Rename").dispatchEvent(pointer("pointerup"))
    expect(state.chosen).toEqual(["rename"])
  })

  test("a disabled item does nothing", async () => {
    const { state } = await open("pointer")
    press(item("Settings"))
    key(item("Settings"), "Enter")
    expect(state.chosen).toEqual([])
    expect(state.open).toBe(true)
  })

  test("checkbox and radio items change their value; preventDefault in select keeps the menu open", async () => {
    const { state, draw } = await open()
    item("Grid").focus()
    key(item("Grid"), " ")
    draw()
    expect(state.grid).toBe(true)
    expect(item("Grid").getAttribute("aria-checked")).toBe("true")
    expect(state.open).toBe(true)
    press(item("Name"))
    expect(state.sort).toBe("name")
    expect(state.open).toBe(false)
  })

  test("Escape, and a press outside, close it", async () => {
    const byKey = await open()
    key(document.activeElement as HTMLElement, "Escape")
    expect(byKey.state.open).toBe(false)
    byKey.destroy()
    const byPress = await open("pointer")
    document.body.dispatchEvent(pointer("pointerdown"))
    expect(byPress.state.open).toBe(false)
  })

  test("a touch swipe outside a modal menu (pointercancel or pointerup without click) closes it", async () => {
    const cancelled = await open("pointer")
    document.documentElement.dispatchEvent(pointer("pointerdown", {}, "touch"))
    document.documentElement.dispatchEvent(pointer("pointercancel", {}, "touch"))
    expect(cancelled.state.open).toBe(false)
    cancelled.destroy()

    const lifted = await open("pointer")
    document.documentElement.dispatchEvent(pointer("pointerdown", {}, "touch"))
    document.documentElement.dispatchEvent(pointer("pointerup", {}, "touch"))
    expect(lifted.state.open).toBe(true)
    await wait(450)
    expect(lifted.state.open).toBe(false)
  })

  test("modal hides the page behind; without it the page stays in reach", async () => {
    const modal = await open()
    expect(modal.host.getAttribute("aria-hidden")).toBe("true")
    modal.destroy()
    const { host, state } = await open("ArrowDown", { modal: false })
    expect(host.hasAttribute("aria-hidden")).toBe(false)
    document.getElementById("other")!.focus()
    expect(state.open).toBe(false)
  })

  test("the pointer highlights the item under it, and leaving gives focus back to the menu", async () => {
    await open("pointer")
    item("Grid").dispatchEvent(pointer("pointermove"))
    expect(focused()).toBe("Grid")
    item("Grid").dispatchEvent(pointer("pointerleave"))
    expect(document.activeElement).toBe(slot("dropdown-menu-content"))
    item("Rename").dispatchEvent(pointer("pointermove"))
    item("Settings").dispatchEvent(pointer("pointermove"))
    expect(document.activeElement).toBe(slot("dropdown-menu-content"))
  })

  describe("a submenu", () => {
    test("ArrowRight opens it on its first item and ArrowLeft goes back", async () => {
      const { draw, state } = await open()
      item("Move to").focus()
      key(item("Move to"), "ArrowRight")
      draw()
      await wait(10)
      expect(focused()).toBe("Drafts")
      expect(item("Move to").getAttribute("aria-expanded")).toBe("true")
      key(document.activeElement as HTMLElement, "ArrowLeft")
      draw()
      await wait(10)
      expect(focused()).toBe("Move to")
      expect(slot("dropdown-menu-sub-content")).toBeNull()
      expect(state.open).toBe(true)
    })

    test("resting on its trigger opens it, and another item closes it", async () => {
      const { draw, state } = await open("pointer")
      item("Move to").dispatchEvent(pointer("pointermove"))
      await wait(120)
      draw()
      await wait(10)
      expect(slot("dropdown-menu-sub-content")).not.toBeNull()
      expect(focused()).toBe("Move to")
      item("Rename").dispatchEvent(pointer("pointermove"))
      draw()
      await wait(10)
      expect(slot("dropdown-menu-sub-content")).toBeNull()
      expect(state.open).toBe(true)
    })

    test("choosing in it closes the whole menu; so does Escape", async () => {
      const inSub = async () => {
        const shown = await open()
        item("Move to").focus()
        key(item("Move to"), "Enter")
        shown.draw()
        await wait(10)
        expect(focused()).toBe("Drafts")
        return shown
      }
      const chosen = await inSub()
      key(item("Drafts"), "Enter")
      chosen.draw()
      await wait(10)
      expect(chosen.state.chosen).toEqual(["drafts"])
      expect(chosen.state.open).toBe(false)
      expect(document.querySelector("[role=menu]")).toBeNull()
      chosen.destroy()
      const escaped = await inSub()
      key(item("Drafts"), "Escape")
      expect(escaped.state.open).toBe(false)
    })
  })
})

describe("ContextMenu", () => {
  const imports = Object.values(Context).filter((part) => typeof part === "function")
  const template = `<ng-container wwContextMenu [(open)]="open" [longPressDelay]="20">
    <div wwContextMenuTrigger [disabled]="disabled" aria-label="Row">Area <button>Open</button></div>
    <ww-context-menu-content *wwPortal aria-label="File actions"><div wwContextMenuItem>Rename</div></ww-context-menu-content>
  </ng-container>`
  const start = (over = {}) => show(imports, template, { open: false, disabled: false, ...over })
  const rightClick = (element: HTMLElement) => {
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60 })
    element.dispatchEvent(event)
    return event.defaultPrevented
  }

  test("a right click opens it; choosing gives focus back to the area", async () => {
    const { draw, state } = start()
    expect(rightClick(slot("context-menu-trigger"))).toBe(true)
    draw()
    await wait(10)
    expect(document.activeElement).toBe(slot("context-menu-content"))
    press(item("Rename"))
    draw()
    await wait(10)
    expect(state.open).toBe(false)
    expect(document.activeElement).toBe(slot("context-menu-trigger"))
  })

  test("Shift+F10 opens it on the first item", async () => {
    const { draw } = start()
    key(slot("context-menu-trigger"), "F10", { shiftKey: true })
    draw()
    await wait(10)
    expect(focused()).toBe("Rename")
  })

  test("a disabled area, and a button inside, keep the browser's own menu", () => {
    const { host, destroy } = start()
    expect(rightClick(host.querySelector("button")!)).toBe(false)
    destroy()
    start({ disabled: true })
    expect(rightClick(slot("context-menu-trigger"))).toBe(false)
  })

  test("a touch held still opens it; one that moves does not", async () => {
    const { state } = start()
    const area = slot("context-menu-trigger")
    area.dispatchEvent(pointer("pointerdown", { clientX: 0 }, "touch"))
    area.dispatchEvent(pointer("pointermove", { clientX: 20 }, "touch"))
    await wait(40)
    expect(state.open).toBe(false)
    area.dispatchEvent(pointer("pointerdown", { clientX: 0 }, "touch"))
    await wait(40)
    expect(state.open).toBe(true)
    // The browser's own long-press menu that follows is swallowed.
    expect(rightClick(area)).toBe(true)
  })

  test("a table row takes no aria-haspopup, which ARIA does not allow there", () => {
    show(imports, `<table><tbody><ng-container wwContextMenu><tr wwContextMenuTrigger><td>report.pdf</td></tr></ng-container></tbody></table>`)
    expect(slot("context-menu-trigger").hasAttribute("aria-haspopup")).toBe(false)
    expect(slot("context-menu-trigger").getAttribute("aria-expanded")).toBe("false")
  })
})
