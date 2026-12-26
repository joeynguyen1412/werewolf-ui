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
const pointer = (type: string, clientY: number, timeStamp = 0, init: { pointerType?: string; buttons?: number; cancelable?: boolean } = {}) => {
  const event = Object.assign(new MouseEvent(type, { bubbles: true, cancelable: init.cancelable ?? true, clientY, button: 0, buttons: init.buttons ?? 0 }), {
    pointerId: 1,
    isPrimary: true,
    pointerType: init.pointerType ?? "touch",
  })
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

  test("pressing a Select trigger inside a bottom sheet and hovering after Escape never drags the sheet", async () => {
    Element.prototype.hasPointerCapture ||= () => false
    Element.prototype.scrollIntoView ||= () => {}
    let clicked = false
    const { destroy } = await mountSvelte(
      sv(
        [
          parts,
          ui("select", "Select", "SelectTrigger", "SelectValue", "SelectContent", "SelectItem"),
        ],
        `<Sheet open>
  <SheetContent side="bottom">
    {#snippet header()}<SheetHeader><SheetTitle>Edit</SheetTitle></SheetHeader>{/snippet}
    <Select>
      <SelectTrigger><SelectValue placeholder="Pick" /></SelectTrigger>
      <SelectContent><SelectItem value="a">Alpha</SelectItem></SelectContent>
    </Select>
    {#snippet footer()}<SheetFooter><button type="button" id="save" onclick={onSave}>Save</button></SheetFooter>{/snippet}
  </SheetContent>
</Sheet>`,
        `let { onSave } = $props()`,
      ),
      { onSave: () => (clicked = true) },
    )
    await new Promise((resolve) => setTimeout(resolve, 30))
    const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
    const trigger = document.querySelector<HTMLElement>('[data-slot="select-trigger"]')!
    trigger.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "mouse", buttons: 1 }))
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 20))
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    flushSync()
    panel.dispatchEvent(pointer("pointermove", 260, 100, { pointerType: "mouse", buttons: 0 }))
    flushSync()
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")
    document.getElementById("save")!.click()
    expect(clicked).toBe(true)
    destroy()
  })

  test("a stale swipe cancels on mouse pointermove with buttons === 0 and on intercepted pointerup", async () => {
    const { destroy } = await mountSvelte(sv(parts, `<Sheet open><SheetContent side="bottom"><SheetTitle>Share</SheetTitle><p id="body">Body</p></SheetContent></Sheet>`))
    await new Promise((resolve) => setTimeout(resolve, 20))
    const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
    const body = document.getElementById("body")!

    // Active drag left open without pointerup cancels immediately on mouse move with no button held.
    body.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "mouse", buttons: 1 }))
    body.dispatchEvent(pointer("pointermove", 160, 50, { pointerType: "mouse", buttons: 1 }))
    expect(panel.dataset.swipe).toBe("dragging")
    expect(panel.style.translate).toBe("0 60px")
    panel.dispatchEvent(pointer("pointermove", 220, 100, { pointerType: "mouse", buttons: 0 }))
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")

    // Intercepted pointerup outside the panel cancels on the microtask without dragging later.
    body.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "touch" }))
    document.body.dispatchEvent(pointer("pointerup", 100, 20, { pointerType: "touch" }))
    await Promise.resolve()
    body.dispatchEvent(pointer("pointermove", 220, 40, { pointerType: "touch" }))
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")

    // Prevented pointerup cancels instead of leaving the swipe stuck.
    const handle = document.querySelector('[data-slot="sheet-handle-row"]')!
    handle.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "mouse", buttons: 1 }))
    handle.dispatchEvent(pointer("pointermove", 150, 20, { pointerType: "mouse", buttons: 1 }))
    const prevented = pointer("pointerup", 150, 40, { pointerType: "mouse", buttons: 0 })
    prevented.preventDefault()
    handle.dispatchEvent(prevented)
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")

    // Normal swipe from scrolled-to-top body still works.
    body.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "touch" }))
    body.dispatchEvent(pointer("pointermove", 160, 20, { pointerType: "touch" }))
    expect(panel.dataset.swipe).toBe("dragging")
    body.dispatchEvent(pointer("pointerup", 160, 40, { pointerType: "touch" }))
    destroy()
  })
})
