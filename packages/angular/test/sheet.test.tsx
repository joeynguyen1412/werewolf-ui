import { describe, expect, test } from "vitest"

import * as RS from "@/registry/werewolf/ui/sheet"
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
const pointer = (type: string, clientY: number, timeStamp = 0) => {
  const event = Object.assign(new MouseEvent(type, { bubbles: true, clientY, button: 0 }), { pointerId: 1, isPrimary: true, pointerType: "touch" })
  Object.defineProperty(event, "timeStamp", { value: timeStamp })
  return event
}
