// A non-modal DropdownMenu in a layer is drawn at the end of the page. Tab has to go on from its trigger, or focus leaves
// the layer. The Chromium check, which shows where Tab goes next, is .claude/skills/verify/playground/examples/menu-dialog.mjs.
import { afterEach, beforeAll, describe, expect, test } from "vitest"
import { h } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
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
