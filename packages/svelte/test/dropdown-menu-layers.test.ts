// A press outside a modal DropdownMenu or ContextMenu in a Svelte Dialog, Sheet or AlertDialog closes only the menu:
// the control behind it gets neither the press nor the click. A finger closes it at the click, a mouse or a pen at the
// press. jsdom sends the events by hand; the Chromium check is
// .claude/skills/verify/playground/examples/menu-dialog.mjs.
import { flushSync } from "svelte"
import { afterEach, describe, expect, test } from "vitest"

import { mountSvelte, sv, ui } from "./helpers/parity"

Element.prototype.scrollIntoView ||= () => {}

const tick = () => new Promise((resolve) => setTimeout(resolve, 30))

let destroy: () => void
afterEach(() => {
  destroy()
  document.body.innerHTML = ""
})

const layers = { Dialog: "dialog", Sheet: "sheet", AlertDialog: "alert-dialog" } as const
const dropdown = ui("dropdown-menu", "DropdownMenu", "DropdownMenuTrigger", "DropdownMenuContent", "DropdownMenuItem")
const context = ui("context-menu", "ContextMenu", "ContextMenuTrigger", "ContextMenuContent", "ContextMenuItem")

const menus = {
  DropdownMenu: (content: string) => `<DropdownMenu><DropdownMenuTrigger>Menu</DropdownMenuTrigger><DropdownMenuContent ${content}><DropdownMenuItem>One</DropdownMenuItem></DropdownMenuContent></DropdownMenu>`,
  ContextMenu: (content: string) => `<ContextMenu><ContextMenuTrigger>Area</ContextMenuTrigger><ContextMenuContent ${content}><ContextMenuItem>One</ContextMenuItem></ContextMenuContent></ContextMenu>`,
}

async function openMenu(layer: keyof typeof layers | "page", kind: keyof typeof menus, content = "") {
  const inside = `<button data-behind>Behind</button>${menus[kind](content)}`
  const markup = layer === "page" ? inside : `<${layer} open={true}><${layer}Content aria-describedby={undefined}><${layer}Title>First</${layer}Title>${inside}</${layer}Content></${layer}>`
  const imports = [dropdown, context, ...(layer === "page" ? [] : [ui(layers[layer], layer, `${layer}Content`, `${layer}Title`)])]
  destroy = (await mountSvelte(sv(imports, markup))).destroy
  flushSync()
  await tick()
  const trigger = [...document.querySelectorAll<HTMLElement>("button, [data-slot='context-menu-trigger']")].find((node) => node.textContent === (kind === "DropdownMenu" ? "Menu" : "Area"))!
  if (kind === "DropdownMenu") trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
  else trigger.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }))
  flushSync()
  await tick()
  expect(isOpen()).toBe(true)
  const behind = document.querySelector<HTMLElement>("[data-behind]")!
  const heard: string[] = []
  for (const type of ["pointerdown", "click", "contextmenu"]) behind.addEventListener(type, () => heard.push(type))
  return { behind, heard }
}

const isOpen = () => document.querySelector('[role="menu"][data-state="open"]') !== null

async function send(target: Element, type: string, pointerType = "touch", button = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button })
  Object.defineProperty(event, "pointerType", { value: pointerType })
  target.dispatchEvent(event)
  flushSync()
  await tick()
}

describe.each(["DropdownMenu", "ContextMenu"] as const)("%s in a layer", (kind) => {
  test.each(Object.keys(layers) as (keyof typeof layers)[])("%s: a tap behind the menu only closes it", async (layer) => {
    const { behind, heard } = await openMenu(layer, kind)
    await send(behind, "pointerdown")
    await send(behind, "pointerup")
    await send(behind, "click")
    expect([heard, isOpen()]).toEqual([[], false])
    await send(behind, "click")
    expect(heard).toEqual(["click"])
  })

  test("a long press that brings no click closes it too", async () => {
    const { behind, heard } = await openMenu("Dialog", kind)
    await send(behind, "pointerdown")
    await send(behind, "contextmenu")
    await send(behind, "pointerup")
    await new Promise((resolve) => setTimeout(resolve, 450))
    flushSync()
    expect([heard, isOpen()]).toEqual([[], false])
  })

  test("a swipe (pointercancel) closes it and swallows nothing later", async () => {
    const { behind, heard } = await openMenu("Dialog", kind)
    await send(behind, "pointerdown")
    await send(behind, "pointercancel")
    expect(isOpen()).toBe(false)
    await send(behind, "click")
    expect(heard).toEqual(["click"])
  })

  test("a swipe with pointerup and no click closes it after 400ms", async () => {
    const { behind } = await openMenu("Dialog", kind)
    await send(behind, "pointerdown")
    await send(behind, "pointerup")
    expect(isOpen()).toBe(true)
    await new Promise((resolve) => setTimeout(resolve, 450))
    flushSync()
    expect(isOpen()).toBe(false)
  })

  test("an app that keeps the menu open keeps the press from the control too", async () => {
    const { behind, heard } = await openMenu("Dialog", kind, "onInteractOutside={(event) => event.preventDefault()}")
    await send(behind, "pointerdown")
    await send(behind, "click")
    expect([heard, isOpen()]).toEqual([[], true])
  })

  test.each(["touch", "mouse", "pen"])("a non-modal menu leaves a %s press to the primitive", async (pointerType) => {
    const inside = `<button data-behind>Behind</button><DropdownMenu modal={false}><DropdownMenuTrigger>Menu</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>One</DropdownMenuItem></DropdownMenuContent></DropdownMenu>`
    destroy = (await mountSvelte(sv([dropdown, ui("dialog", "Dialog", "DialogContent", "DialogTitle")], `<Dialog open={true}><DialogContent aria-describedby={undefined}><DialogTitle>First</DialogTitle>${inside}</DialogContent></Dialog>`))).destroy
    flushSync()
    await tick()
    const trigger = [...document.querySelectorAll("button")].find((node) => node.textContent === "Menu")!
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    flushSync()
    await tick()
    const behind = document.querySelector("[data-behind]")!
    const heard: string[] = []
    behind.addEventListener("pointerdown", () => heard.push("pointerdown"))
    await send(behind, "pointerdown", pointerType)
    expect(heard).toEqual(["pointerdown"])
  })

  describe.each(["mouse", "pen"])("a %s", (pointerType) => {
    test.each(Object.keys(layers) as (keyof typeof layers)[])("%s: a press behind the menu closes it and reaches nothing", async (layer) => {
      const { behind, heard } = await openMenu(layer, kind)
      await send(behind, "pointerdown", pointerType)
      expect([heard, isOpen()]).toEqual([[], false])
      await send(behind, "pointerup", pointerType)
      await send(behind, "click", pointerType)
      expect(heard).toEqual([])
      await send(behind, "click", pointerType)
      expect(heard).toEqual(["click"])
    })

    // No click follows a right press, so nothing may still be waiting for one when the next press comes.
    test("a right press closes it, lets the contextmenu through and eats no later click", async () => {
      const { behind, heard } = await openMenu("Dialog", kind)
      await send(behind, "pointerdown", pointerType, 2)
      expect([heard, isOpen()]).toEqual([[], false])
      await send(behind, "contextmenu", pointerType, 2)
      await send(behind, "pointerup", pointerType, 2)
      await send(behind, "pointerdown", pointerType)
      await send(behind, "click", pointerType)
      expect(heard).toEqual(["contextmenu", "pointerdown", "click"])
    })

    test("a middle press closes it and its auxclick reaches nothing", async () => {
      const { behind, heard } = await openMenu("Dialog", kind)
      behind.addEventListener("auxclick", () => heard.push("auxclick"))
      await send(behind, "pointerdown", pointerType, 1)
      await send(behind, "pointerup", pointerType, 1)
      await send(behind, "auxclick", pointerType, 1)
      expect([heard, isOpen()]).toEqual([[], false])
    })

    test("an app that keeps the menu open keeps the press, the click and the contextmenu from the control", async () => {
      const { behind, heard } = await openMenu("Dialog", kind, "onInteractOutside={(event) => event.preventDefault()}")
      for (const [button, after] of [[0, "click"], [0, "click"], [2, "contextmenu"]] as const) {
        await send(behind, "pointerdown", pointerType, button)
        await send(behind, "pointerup", pointerType, button)
        await send(behind, after, pointerType, button)
      }
      expect([heard, isOpen()]).toEqual([[], true])
      // The last press brought no click, so its listeners go with their timer.
      await new Promise((resolve) => setTimeout(resolve, 450))
    })
  })
})

test.each([["DropdownMenu", "touch"], ["DropdownMenu", "mouse"], ["ContextMenu", "touch"], ["ContextMenu", "mouse"]] as const)("%s on the page: a %s press outside only closes it", async (kind, pointerType) => {
  const { behind, heard } = await openMenu("page", kind)
  await send(behind, "pointerdown", pointerType)
  await send(behind, "pointerup", pointerType)
  await send(behind, "click", pointerType)
  expect([heard, isOpen()]).toEqual([[], false])
})

// The primitive closes a non-modal menu for a left press only. The press goes on to the control either way.
test.each([["DropdownMenu", 1], ["DropdownMenu", 2], ["ContextMenu", 1], ["ContextMenu", 2]] as const)("a non-modal %s closes for button %i and lets it through", async (kind, button) => {
  const nonModal = menus[kind]("").replace(`<${kind}>`, `<${kind} modal={false}>`)
  destroy = (await mountSvelte(sv([dropdown, context], `<button data-behind>Behind</button>${nonModal}`))).destroy
  flushSync()
  await tick()
  const trigger = [...document.querySelectorAll<HTMLElement>("button, [data-slot='context-menu-trigger']")].find((node) => node.textContent === (kind === "DropdownMenu" ? "Menu" : "Area"))!
  if (kind === "DropdownMenu") trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
  else trigger.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }))
  flushSync()
  await tick()
  expect(isOpen()).toBe(true)
  const behind = document.querySelector("[data-behind]")!
  const heard: string[] = []
  behind.addEventListener("pointerdown", () => heard.push("pointerdown"))
  await send(behind, "pointerdown", "mouse", button)
  expect([heard, isOpen()]).toEqual([["pointerdown"], false])
})

// The primitive closes the menu for a left press only. A right or a middle one is the menu's to take.
describe.each(["DropdownMenu", "ContextMenu"] as const)("%s on the page", (kind) => {
  test.each(["mouse", "pen"])("a %s right or middle press outside closes it", async (pointerType) => {
    for (const button of [2, 1]) {
      const { behind, heard } = await openMenu("page", kind)
      await send(behind, "pointerdown", pointerType, button)
      // The body takes pointers again at once after a right press, for the contextmenu that follows.
      if (button === 2) expect(document.body.style.pointerEvents).not.toBe("none")
      expect([heard, isOpen()]).toEqual([[], false])
      await send(behind, "pointerup", pointerType, button)
      destroy()
      document.body.innerHTML = ""
    }
    await openMenu("page", kind)
  })
})

// The primitive closes the menu for a left press only. A right or a middle one is the menu's to take.
describe.each(["DropdownMenu", "ContextMenu"] as const)("%s on the page", (kind) => {
  test.each(["mouse", "pen"])("a %s right or middle press outside closes it", async (pointerType) => {
    for (const button of [2, 1]) {
      const { behind, heard } = await openMenu("page", kind)
      await send(behind, "pointerdown", pointerType, button)
      // The body takes pointers again at once after a right press, for the contextmenu that follows.
      if (button === 2) expect(document.body.style.pointerEvents).not.toBe("none")
      expect([heard, isOpen()]).toEqual([[], false])
      await send(behind, "pointerup", pointerType, button)
      destroy()
      document.body.innerHTML = ""
    }
    await openMenu("page", kind)
  })
})

test.each(["touch", "mouse"])("a Dialog that opened after the menu keeps its %s presses", async (pointerType) => {
  await openMenu("Dialog", "DropdownMenu")
  const later = document.body.appendChild(document.createElement("div"))
  later.setAttribute("role", "dialog")
  const button = later.appendChild(document.createElement("button"))
  const heard: string[] = []
  for (const type of ["pointerdown", "click"]) button.addEventListener(type, () => heard.push(type))
  await send(button, "pointerdown", pointerType)
  await send(button, "click", pointerType)
  expect(heard).toEqual(["pointerdown", "click"])
})

test.each(["DropdownMenu", "ContextMenu"] as const)("%s the app keeps open: a later tap is not let through by an earlier one", async (kind) => {
  const { behind, heard } = await openMenu("Dialog", kind, "onInteractOutside={(event) => event.preventDefault()}")
  await send(behind, "pointerdown")
  await send(behind, "pointerup")
  await send(behind, "click")
  await new Promise((resolve) => setTimeout(resolve, 250))
  await send(behind, "pointerdown")
  // The first tap's finger lifted more than 400ms ago by now.
  await new Promise((resolve) => setTimeout(resolve, 200))
  await send(behind, "click")
  expect([heard, isOpen()]).toEqual([[], true])
})

test.each(["touch", "mouse"])("a %s press on the menu's own trigger is left to the primitive", async (pointerType) => {
  const calls: string[] = []
  Object.assign(window, { calls })
  const menu = `<DropdownMenu onOpenChange={(open) => window.calls.push("open " + open)}><DropdownMenuTrigger>Menu</DropdownMenuTrigger><DropdownMenuContent onInteractOutside={() => window.calls.push("outside")}><DropdownMenuItem>One</DropdownMenuItem></DropdownMenuContent></DropdownMenu>`
  destroy = (await mountSvelte(sv([dropdown, ui("dialog", "Dialog", "DialogContent", "DialogTitle")], `<Dialog open={true}><DialogContent aria-describedby={undefined}><DialogTitle>First</DialogTitle>${menu}</DialogContent></Dialog>`))).destroy
  flushSync()
  await tick()
  const trigger = [...document.querySelectorAll("button")].find((node) => node.textContent === "Menu")!
  trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
  flushSync()
  await tick()
  calls.length = 0
  const heard: string[] = []
  for (const type of ["pointerdown", "click"]) trigger.addEventListener(type, () => heard.push(type))
  await send(trigger, "pointerdown", pointerType)
  await send(trigger, "pointerup", pointerType)
  // detail 1, as a tap has: the primitive takes a click with none as a press of its own.
  trigger.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }))
  flushSync()
  await tick()
  expect(heard).toEqual(["pointerdown", "click"])
  expect(calls.filter((call) => call !== "open false")).toEqual([])
  expect(calls.length).toBeLessThan(2)
})

// An id the app sets need not be one a CSS selector can hold.
describe.each(["row:1", "1", "a.b"])("a menu with the id %s", (id) => {
  test("a tap behind it only closes it", async () => {
    const { behind, heard } = await openMenu("Dialog", "DropdownMenu", `id="${id}"`)
    await send(behind, "pointerdown")
    await send(behind, "pointerup")
    await send(behind, "click")
    expect([heard, isOpen()]).toEqual([[], false])
  })

  test("a tap on its trigger is still left to the primitive", async () => {
    await openMenu("Dialog", "DropdownMenu", `id="${id}"`)
    const trigger = [...document.querySelectorAll("button")].find((node) => node.textContent === "Menu")!
    expect(trigger.getAttribute("aria-controls")).toBe(id)
    const heard: string[] = []
    trigger.addEventListener("pointerdown", () => heard.push("pointerdown"))
    await send(trigger, "pointerdown")
    expect(heard).toEqual(["pointerdown"])
  })
})
