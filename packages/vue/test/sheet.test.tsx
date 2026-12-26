import { describe, expect, test, vi } from "vitest"
import { h } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RS from "@/registry/werewolf/ui/sheet"
import * as VS from "@/registry/werewolf/vue/ui/sheet"
import * as VSelect from "@/registry/werewolf/vue/ui/select"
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
const pointer = (type: string, clientY: number, timeStamp = 0, init: { pointerType?: string; buttons?: number } = {}) => {
  const event = Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0, buttons: init.buttons ?? 0 }), { pointerId: 1, isPrimary: true, pointerType: init.pointerType ?? "touch" })
  Object.defineProperty(event, "timeStamp", { value: timeStamp })
  return event
}

describe("Sheet swipe", () => {
  test("a Select trigger and stale swipe never leave a bottom sheet dragging", async () => {
    Element.prototype.hasPointerCapture ||= () => false
    Element.prototype.scrollIntoView ||= () => {}
    const wrapper = mount(VS.Sheet, {
      props: { open: true },
      slots: {
        default: () =>
          h(VS.SheetContent, { side: "bottom" }, () => [
            h(VS.SheetHeader, null, () => h(VS.SheetTitle, null, () => "Edit")),
            h(VSelect.Select, null, () => [
              h(VSelect.SelectTrigger, null, () => h(VSelect.SelectValue, { placeholder: "Pick" })),
              h(VSelect.SelectContent, null, () => h(VSelect.SelectItem, { value: "a" }, () => "Alpha")),
            ]),
            h(VS.SheetFooter, null, () => h("button", { type: "button", id: "save" }, "Save")),
          ]),
      },
      attachTo: document.body,
    })
    await flushPromises()
    const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
    const trigger = document.querySelector<HTMLElement>('[data-slot="select-trigger"]')!
    trigger.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "mouse", buttons: 1 }))
    await flushPromises()
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    await flushPromises()
    panel.dispatchEvent(pointer("pointermove", 250, 50, { pointerType: "mouse", buttons: 0 }))
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")

    const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
    body.dispatchEvent(pointer("pointerdown", 100, 0, { pointerType: "mouse", buttons: 1 }))
    body.dispatchEvent(pointer("pointermove", 160, 50, { pointerType: "mouse", buttons: 1 }))
    expect(panel.dataset.swipe).toBe("dragging")
    panel.dispatchEvent(pointer("pointermove", 220, 100, { pointerType: "mouse", buttons: 0 }))
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")
    wrapper.unmount()
  })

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

  describe("an expandable bottom sheet", () => {
    const mountExpandable = async () => {
      const originalInnerHeight = window.innerHeight
      Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 })
      const wrapper = mount(VS.Sheet, {
        props: { open: true },
        slots: {
          default: () =>
            h(VS.SheetContent, { side: "bottom", size: "sm" }, () => [
              h(VS.SheetHeader, null, () => h(VS.SheetTitle, null, () => "Filters")),
              h("div", "Lots of filters"),
            ]),
        },
        attachTo: document.body,
      })
      await flushPromises()
      const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
      const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
      const setHeight = (height: number) => {
        panel.getBoundingClientRect = () => ({ height, width: 360, top: 800 - height, left: 0, right: 360, bottom: 800, x: 0, y: 800 - height, toJSON: () => ({}) })
      }
      setHeight(267)
      Object.defineProperty(body, "scrollHeight", { configurable: true, value: 600 })
      Object.defineProperty(body, "clientHeight", { configurable: true, value: 180 })
      window.dispatchEvent(new Event("resize"))
      await flushPromises()
      return {
        wrapper,
        panel,
        body,
        setHeight,
        restore: () => {
          wrapper.unmount()
          Object.defineProperty(window, "innerHeight", { configurable: true, value: originalInnerHeight })
        },
      }
    }

    test("the handle is an adjustable slider: tap and ArrowUp expand, ArrowDown and wheel behave, none of them closes", async () => {
      const { wrapper, panel, body, restore } = await mountExpandable()
      expect(panel.getAttribute("data-detent")).toBe("resting")
      const bar = document.querySelector<HTMLElement>('[data-slot="sheet-handle"]')!
      expect(bar.getAttribute("role")).toBe("slider")
      expect(bar.getAttribute("aria-label")).toBe("Resize sheet")
      expect(bar.getAttribute("aria-valuenow")).toBe("0")
      expect(bar.getAttribute("aria-valuetext")).toBe("Collapsed")

      bar.click()
      await flushPromises()
      expect(panel.getAttribute("data-detent")).toBe("expanded")
      expect(bar.getAttribute("aria-valuenow")).toBe("1")
      expect(bar.getAttribute("aria-valuetext")).toBe("Expanded")

      bar.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
      await flushPromises()
      expect(panel.getAttribute("data-detent")).toBe("resting")

      body.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true }))
      await flushPromises()
      expect(panel.getAttribute("data-detent")).toBe("expanded")
      expect(wrapper.emitted("update:open")).toBeUndefined()
      restore()
    })

    test("a drag up expands, a drag down collapses, and neither closes the sheet", async () => {
      const { wrapper, panel, setHeight, restore } = await mountExpandable()
      const header = panel.querySelector('[data-slot="sheet-header"]')!
      header.dispatchEvent(pointer("pointerdown", 500, 0))
      header.dispatchEvent(pointer("pointermove", 360, 400))
      header.dispatchEvent(pointer("pointerup", 360, 400))
      await flushPromises()
      expect(panel.getAttribute("data-detent")).toBe("expanded")

      setHeight(687)
      header.dispatchEvent(pointer("pointerdown", 200, 0))
      header.dispatchEvent(pointer("pointermove", 340, 400))
      header.dispatchEvent(pointer("pointerup", 340, 400))
      await flushPromises()
      expect(panel.getAttribute("data-detent")).toBe("resting")
      expect(wrapper.emitted("update:open")).toBeUndefined()
      restore()
    })
  })
})
