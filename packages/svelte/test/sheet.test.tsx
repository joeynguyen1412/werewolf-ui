import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RS from "@/registry/werewolf/ui/sheet"
import { expectClientParity, mountSvelte, sv, ui } from "./helpers/parity"

// Focus guards, the scroll lock and the panel's own aria-modal are each primitive's own.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|aria-modal|data-dismissable-layer|dir|style)$/
const parts = ui("sheet", "Sheet", "SheetContent", "SheetHeader", "SheetTitle", "SheetDescription", "SheetFooter", "SheetClose")

describe("Sheet", () => {
  for (const side of ["top", "right", "bottom", "left"] as const)
    for (const size of ["sm", "full"] as const)
      test(`${side}, ${size}`, async () => {
        await expectClientParity(
          <RS.Sheet open>
            <RS.SheetContent side={side} size={size} className="gap-md">
              <RS.SheetHeader>
                <RS.SheetTitle>Filters</RS.SheetTitle>
                <RS.SheetDescription>Narrow the list.</RS.SheetDescription>
              </RS.SheetHeader>
              <p>Body</p>
              <RS.SheetFooter><RS.SheetClose>Done</RS.SheetClose></RS.SheetFooter>
            </RS.SheetContent>
          </RS.Sheet>,
          sv(
            parts,
            `<Sheet open>
  <SheetContent side="${side}" size="${size}" class="gap-md">
    {#snippet header()}<SheetHeader><SheetTitle>Filters</SheetTitle><SheetDescription>Narrow the list.</SheetDescription></SheetHeader>{/snippet}
    <p>Body</p>
    {#snippet footer()}<SheetFooter><SheetClose>Done</SheetClose></SheetFooter>{/snippet}
  </SheetContent>
</Sheet>`,
          ),
          { ignore: IGNORE },
        )
      })
  test("bottom without swipe or close button", async () => {
    await expectClientParity(
      <RS.Sheet open>
        <RS.SheetContent side="bottom" swipeToDismiss={false} showCloseButton={false}>
          <RS.SheetTitle>Share</RS.SheetTitle>
        </RS.SheetContent>
      </RS.Sheet>,
      sv(parts, `<Sheet open><SheetContent side="bottom" swipeToDismiss={false} showCloseButton={false}><SheetTitle>Share</SheetTitle></SheetContent></Sheet>`),
      { ignore: IGNORE },
    )
  })
})

// jsdom has no PointerEvent; a MouseEvent with the pointer fields stands in for it.
const pointer = (type: string, clientY: number, timeStamp = 0) => {
  const event = Object.assign(new MouseEvent(type, { bubbles: true, clientY, button: 0 }), { pointerId: 1, isPrimary: true, pointerType: "touch" })
  Object.defineProperty(event, "timeStamp", { value: timeStamp })
  return event
}

describe("Sheet swipe", () => {
  test("a drag down past the release rule closes a bottom sheet", async () => {
    const { destroy } = await mountSvelte(sv(parts, `<Sheet bind:open><SheetContent side="bottom"><SheetTitle>Share</SheetTitle></SheetContent></Sheet><output>{String(open)}</output>`, "let open = $state(true)"))
    await new Promise((resolve) => setTimeout(resolve, 20))
    const handle = document.querySelector('[data-slot="sheet-handle-row"]')!
    handle.dispatchEvent(pointer("pointerdown", 100))
    handle.dispatchEvent(pointer("pointermove", 150))
    expect(document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!.dataset.swipe).toBe("dragging")
    handle.dispatchEvent(pointer("pointermove", 300))
    handle.dispatchEvent(pointer("pointerup", 300))
    await new Promise((resolve) => setTimeout(resolve, 20))
    flushSync()
    expect(document.querySelector("output")!.textContent).toBe("false")
    destroy()
  })
})
