// A finger outside a modal DropdownMenu or ContextMenu in a Svelte Dialog, Sheet or AlertDialog closes only the menu:
// the control behind it gets neither the press nor the click. jsdom sends the events by hand; the Chromium check is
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

async function send(target: Element, type: string, pointerType = "touch") {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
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

  test("a swipe leaves it open and swallows nothing later", async () => {
    const { behind, heard } = await openMenu("Dialog", kind)
    await send(behind, "pointerdown")
    await send(behind, "pointercancel")
    expect(isOpen()).toBe(true)
    await send(behind, "click")
    expect(heard).toEqual(["click"])
  })

  test("an app that keeps the menu open keeps the press from the control too", async () => {
    const { behind, heard } = await openMenu("Dialog", kind, "onInteractOutside={(event) => event.preventDefault()}")
    await send(behind, "pointerdown")
    await send(behind, "click")
    expect([heard, isOpen()]).toEqual([[], true])
  })

  test("a non-modal menu leaves the press to the primitive", async () => {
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
    await send(behind, "pointerdown")
    expect(heard).toEqual(["pointerdown"])
  })

  test.each(["mouse", "pen"])("a %s press is left to the primitive", async (pointerType) => {
    const { behind, heard } = await openMenu("Dialog", kind)
    await send(behind, "pointerdown", pointerType)
    expect(heard).toEqual(["pointerdown"])
  })
})

test.each(["DropdownMenu", "ContextMenu"] as const)("%s on the page leaves the press to the primitive", async (kind) => {
  const { behind, heard } = await openMenu("page", kind)
  await send(behind, "pointerdown")
  expect(heard).toEqual(["pointerdown"])
})

test("a Dialog that opened after the menu keeps its presses", async () => {
  await openMenu("Dialog", "DropdownMenu")
  const later = document.body.appendChild(document.createElement("div"))
  later.setAttribute("role", "dialog")
  const button = later.appendChild(document.createElement("button"))
  const heard: string[] = []
  for (const type of ["pointerdown", "click"]) button.addEventListener(type, () => heard.push(type))
  await send(button, "pointerdown")
  await send(button, "click")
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

test("a tap on the menu's own trigger is left to the primitive", async () => {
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
  await send(trigger, "pointerdown")
  await send(trigger, "pointerup")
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
