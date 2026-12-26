// A Dialog, Sheet or AlertDialog leaves alone an Escape that an earlier handler of the app already took.
import { afterEach, describe, expect, test } from "vitest"
import { h } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/vue/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/vue/ui/sheet"

let wrapper: VueWrapper<any>
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ""
})

const layers = { Dialog: [Dialog, DialogContent, DialogTitle], Sheet: [Sheet, SheetContent, SheetTitle], AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle] }
const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
const open = () => document.querySelectorAll('[role="dialog"]:not([data-state="closed"]), [role="alertdialog"]:not([data-state="closed"])').length
const escape = async () => {
  document.querySelector<HTMLElement>("[data-field]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
  await flushPromises()
  await tick()
}

describe("an Escape the app took first", () => {
  for (const [name, [root, content, title]] of Object.entries(layers))
    test(`${name}: it stays open, and the next Escape closes it`, async () => {
      let take = true
      const handler = (event: KeyboardEvent) => {
        if (take && event.key === "Escape") event.preventDefault()
      }
      wrapper = mount(root as any, {
        props: { defaultOpen: true },
        slots: { default: () => h(content as any, null, () => [h(title as any, null, () => "First"), h("input", { "data-field": "" })]) },
        attachTo: document.body,
      }) as VueWrapper<any>
      window.addEventListener("keydown", handler, true)
      await flushPromises()
      await tick()
      await escape()
      expect(open()).toBe(1)
      take = false
      await escape()
      expect(open()).toBe(0)
      window.removeEventListener("keydown", handler, true)
    })
})
