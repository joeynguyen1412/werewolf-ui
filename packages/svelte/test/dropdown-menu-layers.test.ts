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
