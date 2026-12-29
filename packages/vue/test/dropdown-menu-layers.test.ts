// A non-modal DropdownMenu in a layer is drawn at the end of the page. Tab has to go on from its trigger, or focus leaves
// the layer. A right press on the page has to reach what is under a modal menu, such as the area of a ContextMenu, which
// opens it again. The Chromium check, which shows where Tab and focus go, is .claude/skills/verify/playground/examples/menu-dialog.mjs.
import { afterEach, beforeAll, describe, expect, test } from "vitest"
import { h } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/registry/werewolf/vue/ui/context-menu"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/registry/werewolf/vue/ui/dropdown-menu"

beforeAll(() => {
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
})

let wrapper: VueWrapper<any>
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ""
})

const tick = async () => {
  await flushPromises()
  await new Promise((resolve) => setTimeout(resolve, 30))
}

const menu = () =>
  h(DropdownMenu, { modal: false, defaultOpen: true }, () => [h(DropdownMenuTrigger, null, () => "Menu"), h(DropdownMenuContent, null, () => h(DropdownMenuItem, null, () => "One"))])
const tab = async () => {
  const content = document.querySelector<HTMLElement>('[role="menu"]')!
  content.focus()
  content.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }))
  await tick()
}

describe("Tab out of a non-modal menu", () => {
  test("in a Dialog, it goes on from the trigger and the menu closes", async () => {
    wrapper = mount(Dialog as any, {
      props: { defaultOpen: true },
      slots: { default: () => h(DialogContent, null, () => [h(DialogTitle, null, () => "First"), menu()]) },
      attachTo: document.body,
    }) as VueWrapper<any>
    await tick()
    await tab()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(document.activeElement?.getAttribute("data-slot")).toBe("dropdown-menu-trigger")
  })
})

const area = () => document.querySelector<HTMLElement>('[data-slot="context-menu-trigger"]')!
// jsdom has no PointerEvent.
const press = (target: Element, button: number) =>
  target.dispatchEvent(Object.defineProperty(new MouseEvent("pointerdown", { bubbles: true, cancelable: true, button }), "pointerType", { value: "mouse" }))
const rightClickArea = async () => {
  area().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }))
  await tick()
}
const contextMenu = () => h(ContextMenu, null, () => [h(ContextMenuTrigger, null, () => "Area"), h(ContextMenuContent, null, () => h(ContextMenuItem, null, () => "One"))])

describe("a right press outside a modal menu", () => {
  test.each([[2, "auto"], [0, "none"]])("on the page, button %i leaves the body's pointer events %s", async (button, expected) => {
    wrapper = mount({ render: contextMenu }, { attachTo: document.body }) as VueWrapper<any>
    await tick()
    await rightClickArea()
    expect(document.body.style.pointerEvents).toBe("none")
    press(document.body, button)
    expect(document.body.style.pointerEvents || "auto").toBe(expected)
  })
})

const touch = (target: Element, type: string) =>
  target.dispatchEvent(Object.defineProperty(new MouseEvent(type, { bubbles: true, cancelable: true }), "pointerType", { value: "touch" }))

describe("a swipe outside a modal menu", () => {
  test.each(["DropdownMenu", "ContextMenu"] as const)("%s: pointercancel after touch pointerdown closes it", async (kind) => {
    const comp =
      kind === "DropdownMenu"
        ? () => h(DropdownMenu, { defaultOpen: true }, () => [h(DropdownMenuTrigger, null, () => "Menu"), h(DropdownMenuContent, null, () => h(DropdownMenuItem, null, () => "One"))])
        : contextMenu
    wrapper = mount({ render: comp }, { attachTo: document.body }) as VueWrapper<any>
    await tick()
    if (kind === "ContextMenu") await rightClickArea()
    expect(document.querySelector('[role="menu"]')).not.toBeNull()
    touch(document.documentElement, "pointerdown")
    touch(document.documentElement, "pointercancel")
    await tick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })

  test.each(["DropdownMenu", "ContextMenu"] as const)("%s: pointerup with no click closes it after 400ms", async (kind) => {
    const comp =
      kind === "DropdownMenu"
        ? () => h(DropdownMenu, { defaultOpen: true }, () => [h(DropdownMenuTrigger, null, () => "Menu"), h(DropdownMenuContent, null, () => h(DropdownMenuItem, null, () => "One"))])
        : contextMenu
    wrapper = mount({ render: comp }, { attachTo: document.body }) as VueWrapper<any>
    await tick()
    if (kind === "ContextMenu") await rightClickArea()
    expect(document.querySelector('[role="menu"]')).not.toBeNull()
    touch(document.documentElement, "pointerdown")
    touch(document.documentElement, "pointerup")
    await new Promise((resolve) => setTimeout(resolve, 450))
    await flushPromises()
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })
})
