// PhoneInput's country list inside an Angular Dialog, Sheet or AlertDialog: the first Escape closes only the list.
import { afterEach, describe, expect, test } from "vitest"

import { AlertDialog, AlertDialogContent } from "@/registry/werewolf/angular/ui/alert-dialog"
import { Dialog, DialogContent } from "@/registry/werewolf/angular/ui/dialog"
import { PhoneInput } from "@/registry/werewolf/angular/ui/phone-input"
import { Sheet, SheetContent } from "@/registry/werewolf/angular/ui/sheet"
import { Portal } from "@/registry/werewolf/angular/lib/overlay"
import { $, key, show, wait } from "./helpers/act"

Element.prototype.scrollIntoView ||= () => {}

let shown: ReturnType<typeof show>
afterEach(() => {
  shown.destroy()
  document.body.innerHTML = ""
})

const layers = [
  ["Dialog", Dialog, DialogContent, "wwDialog", "ww-dialog-content"],
  ["Sheet", Sheet, SheetContent, "wwSheet", "ww-sheet-content"],
  ["AlertDialog", AlertDialog, AlertDialogContent, "wwAlertDialog", "ww-alert-dialog-content"],
] as const

describe("Escape with the country list open in a layer", () => {
  for (const [name, root, content, attribute, tag] of layers)
    test(`${name}: the first closes the list and focuses its trigger, the next closes the layer`, async () => {
      shown = show([root, content, PhoneInput, Portal], `<ng-container ${attribute} [open]="true"><${tag} *wwPortal><ww-phone-input /></${tag}></ng-container>`)
      document.body.append(shown.host)
      const settle = async () => {
        shown.draw()
        await wait(20)
        shown.draw()
      }
      const dialogs = () => document.querySelectorAll('[role="dialog"]:not([data-state="closed"]), [role="alertdialog"]:not([data-state="closed"])').length
      const list = () => document.querySelector('[data-slot="phone-input-content"][data-state="open"]')
      await settle()
      const trigger = $(document, '[data-slot="phone-input-country"]')
      trigger.click()
      await settle()
      expect(list()).not.toBeNull()
      expect(document.activeElement?.getAttribute("data-slot")).toBe("phone-input-search-input")
      key(document.activeElement as HTMLElement, "Escape")
      await settle()
      expect([dialogs(), list()]).toEqual([1, null])
      expect(document.activeElement).toBe(trigger)
      key(trigger, "Escape")
      await settle()
      expect(dialogs()).toBe(0)
    })
})

test("outside a layer, an input method's Escape keeps the list and the next one closes it", async () => {
  shown = show([PhoneInput], `<ww-phone-input />`)
  document.body.append(shown.host)
  const settle = async () => {
    shown.draw()
    await wait(20)
    shown.draw()
  }
  const list = () => document.querySelector('[data-slot="phone-input-content"][data-state="open"]')
  await settle()
  $(document, '[data-slot="phone-input-country"]').click()
  await settle()
  const escape = async (init: KeyboardEventInit = {}) => {
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init }))
    await settle()
  }
  await escape({ isComposing: true })
  expect(list()).not.toBeNull()
  // Safari marks the key this way instead.
  await escape({ keyCode: 229 })
  expect(list()).not.toBeNull()
  await escape()
  expect(list()).toBeNull()
})
