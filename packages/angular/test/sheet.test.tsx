import { describe, expect, test } from "vitest"

import * as RS from "@/registry/werewolf/ui/sheet"
import { Portal, Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/registry/werewolf/angular/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/angular/ui/select"
import { show, wait } from "./helpers/act"
import { sameOnPage } from "./helpers/from-react"

// Focus guards, the scroll lock and the panel's own aria-modal are each primitive's own.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|aria-modal|data-dismissable-layer|dir|style)$/

describe("Sheet", () => {
  for (const side of ["top", "right", "bottom", "left"] as const)
    for (const size of ["sm", "full"] as const)
      test(`${side}, ${size}`, async () => {
        await sameOnPage(<RS.Sheet open>
            <RS.SheetContent side={side} size={size} className="gap-md">
              <RS.SheetHeader>
                <RS.SheetTitle>Filters</RS.SheetTitle>
                <RS.SheetDescription>Narrow the list.</RS.SheetDescription>
              </RS.SheetHeader>
              <p>Body</p>
              <RS.SheetFooter><RS.SheetClose>Done</RS.SheetClose></RS.SheetFooter>
            </RS.SheetContent>
          </RS.Sheet>, { ignore: IGNORE })
      })
  test("bottom without swipe or close button", async () => {
    await sameOnPage(<RS.Sheet open>
        <RS.SheetContent side="bottom" swipeToDismiss={false} showCloseButton={false}>
          <RS.SheetTitle>Share</RS.SheetTitle>
        </RS.SheetContent>
      </RS.Sheet>, { ignore: IGNORE })
  })
})

// jsdom has no PointerEvent; a MouseEvent with the pointer fields stands in for it.
const pointer = (type: string, clientY: number, timeStamp = 0, init: { pointerType?: string; buttons?: number } = {}) => {
  const event = Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0, buttons: init.buttons ?? 0 }), { pointerId: 1, isPrimary: true, pointerType: init.pointerType ?? "touch" })
  Object.defineProperty(event, "timeStamp", { value: timeStamp })
  return event
}

test("Sheet swipe ignores a Select trigger and cancels a stale swipe on mouse move with buttons === 0", async () => {
  Element.prototype.hasPointerCapture ||= () => false
  Element.prototype.scrollIntoView ||= () => {}
  const { destroy } = show(
    [Portal, Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, Select, SelectTrigger, SelectValue, SelectContent, SelectItem],
    `<ng-container wwSheet [open]="true">
      <ww-sheet-content *wwPortal side="bottom">
        <div wwSheetHeader><h2 wwSheetTitle>Edit</h2></div>
        <ww-select>
          <button wwSelectTrigger><span wwSelectValue placeholder="Pick"></span></button>
          <ww-select-content *wwPortal><div wwSelectItem value="a">Alpha</div></ww-select-content>
        </ww-select>
        <div wwSheetFooter><button type="button" id="save">Save</button></div>
      </ww-sheet-content>
    </ng-container>`,
  )
  await wait(20)
  const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
  const trigger = document.querySelector<HTMLElement>('[data-slot="select-trigger"]')!
  trigger.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "mouse", buttons: 1 }))
  panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
  panel.dispatchEvent(pointer("pointermove", 250, 50, { pointerType: "mouse", buttons: 0 }))
  expect(panel.dataset["swipe"]).toBeUndefined()
  expect(panel.style.translate).toBe("")

  const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
  body.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "mouse", buttons: 1 }))
  body.dispatchEvent(pointer("pointermove", 160, 50, { pointerType: "mouse", buttons: 1 }))
  expect(panel.dataset["swipe"]).toBe("dragging")
  panel.dispatchEvent(pointer("pointermove", 220, 100, { pointerType: "mouse", buttons: 0 }))
  expect(panel.dataset["swipe"]).toBeUndefined()
  expect(panel.style.translate).toBe("")
  destroy()
})
