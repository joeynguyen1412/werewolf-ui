// A Dialog, Sheet or AlertDialog leaves alone an Escape that an earlier handler of the app already took.
import { afterEach, describe, expect, test } from "vitest"

import { AlertDialog, AlertDialogContent } from "@/registry/werewolf/angular/ui/alert-dialog"
import { Dialog, DialogContent } from "@/registry/werewolf/angular/ui/dialog"
import { Sheet, SheetContent } from "@/registry/werewolf/angular/ui/sheet"
import { Portal } from "@/registry/werewolf/angular/lib/overlay"
import { key, show, wait } from "./helpers/act"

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

describe("an Escape the app took first", () => {
  for (const [name, root, content, attribute, tag] of layers)
    test(`${name}: it stays open, and the next Escape closes it`, async () => {
      shown = show([root, content, Portal], `<ng-container ${attribute} [open]="true"><${tag} *wwPortal><input data-field /></${tag}></ng-container>`)
      document.body.append(shown.host)
      const settle = async () => {
        shown.draw()
        await wait(20)
        shown.draw()
      }
      const open = () => document.querySelectorAll('[role="dialog"]:not([data-state="closed"]), [role="alertdialog"]:not([data-state="closed"])').length
      let take = true
      const handler = (event: KeyboardEvent) => {
        if (take && event.key === "Escape") event.preventDefault()
      }
      window.addEventListener("keydown", handler, true)
      await settle()
      key(document.querySelector<HTMLElement>("[data-field]")!, "Escape")
      await settle()
      expect(open()).toBe(1)
      take = false
      key(document.querySelector<HTMLElement>("[data-field]")!, "Escape")
      await settle()
      expect(open()).toBe(0)
      window.removeEventListener("keydown", handler, true)
    })
})
