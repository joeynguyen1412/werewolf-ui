import { describe, expect, test, vi } from "vitest"
import { h } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RS from "@/registry/werewolf/ui/sheet"
import * as VS from "@/registry/werewolf/vue/ui/sheet"
import { expectClientParity } from "./helpers/parity"

const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|dir|style)$/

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
          VS.Sheet,
          { open: true },
          {
            default: () =>
              h(VS.SheetContent, { side, size, class: "gap-md" }, () => [
                h(VS.SheetHeader, null, () => [h(VS.SheetTitle, null, () => "Filters"), h(VS.SheetDescription, null, () => "Narrow the list.")]),
                h("p", "Body"),
                h(VS.SheetFooter, null, () => h(VS.SheetClose, null, () => "Done")),
              ]),
          },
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
      VS.Sheet,
      { open: true },
      { default: () => h(VS.SheetContent, { side: "bottom", swipeToDismiss: false, showCloseButton: false }, () => h(VS.SheetTitle, null, () => "Share")) },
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
    const wrapper = mount(VS.Sheet, {
      props: { open: true },
      slots: { default: () => h(VS.SheetContent, { side: "bottom" }, () => h(VS.SheetTitle, null, () => "Share")) },
      attachTo: document.body,
    })
    await flushPromises()
    const handle = document.querySelector('[data-slot="sheet-handle-row"]')!
    handle.dispatchEvent(pointer("pointerdown", 100))
    handle.dispatchEvent(pointer("pointermove", 150))
    expect(document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!.dataset.swipe).toBe("dragging")
    handle.dispatchEvent(pointer("pointermove", 300))
    handle.dispatchEvent(pointer("pointerup", 300))
    await flushPromises()
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false])
    wrapper.unmount()
  })
  test("a short drag settles back", async () => {
    // jsdom lays nothing out: give the panel a height, so 10px is under a quarter of it.
    const box = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ height: 600 } as DOMRect)
    const wrapper = mount(VS.Sheet, {
      props: { open: true },
      slots: { default: () => h(VS.SheetContent, { side: "bottom" }, () => h(VS.SheetTitle, null, () => "Share")) },
      attachTo: document.body,
    })
    await flushPromises()
    const handle = document.querySelector('[data-slot="sheet-handle-row"]')!
    handle.dispatchEvent(pointer("pointerdown", 100))
    // The finger moves 10px in half a second, too slow to fling the sheet away.
    handle.dispatchEvent(pointer("pointermove", 110, 500))
    handle.dispatchEvent(pointer("pointerup", 110, 500))
    await flushPromises()
    expect(wrapper.emitted("update:open")).toBeUndefined()
    expect(document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!.dataset.swipe).toBe("settling")
    wrapper.unmount()
    box.mockRestore()
  })
})
