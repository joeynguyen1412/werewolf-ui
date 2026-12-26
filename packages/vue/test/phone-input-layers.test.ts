// PhoneInput's country list inside a Vue Dialog, Sheet or AlertDialog: in the browser's top layer, so the layer's edges do
// not clip it. The Chromium check is .claude/skills/verify/playground/examples/phone-input-dialog.mjs.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest"
import { h } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/vue/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { PhoneInput } from "@/registry/werewolf/vue/ui/phone-input"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/vue/ui/sheet"

const layers = { Dialog: [Dialog, DialogContent, DialogTitle], Sheet: [Sheet, SheetContent, SheetTitle], AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle] }
const tick = () => new Promise((resolve) => setTimeout(resolve, 30))

// jsdom has no popovers. Chromium shows where the list is drawn.
const shown: Element[] = []
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
  HTMLElement.prototype.showPopover = function (this: HTMLElement) { shown.push(this) }
})
afterAll(() => {
  delete (HTMLElement.prototype as { showPopover?: unknown }).showPopover
})

let wrapper: VueWrapper<any>
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ""
})

const openList = async () => {
  await flushPromises()
  await tick()
  document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
  await flushPromises()
  await tick()
  return document.querySelector<HTMLElement>('[data-slot="phone-input-content"][data-state="open"]')!
}

describe("the country list in a layer", () => {
  for (const [name, [root, content, title]] of Object.entries(layers))
    test(`${name}: it is inside, as a popover in the top layer`, async () => {
      wrapper = mount(root as any, {
        props: { defaultOpen: true },
        slots: { default: () => h(content as any, null, () => [h(title as any, null, () => "First"), h(PhoneInput)]) },
        attachTo: document.body,
      }) as VueWrapper<any>
      const list = await openList()
      expect(document.querySelector('[role="dialog"], [role="alertdialog"]')!.contains(list)).toBe(true)
      expect([list.getAttribute("popover"), shown.at(-1) === list]).toEqual(["manual", true])
    })
})

test("outside a layer the list is on the page, as before", async () => {
  wrapper = mount(PhoneInput, { attachTo: document.body }) as VueWrapper<any>
  const list = await openList()
  expect([list.parentElement, list.getAttribute("popover")]).toEqual([document.body, null])
})
