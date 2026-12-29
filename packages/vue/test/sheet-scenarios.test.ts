import { afterEach, describe, expect, test } from "vitest"
import { h } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/werewolf/vue/ui/dialog"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/vue/ui/sheet"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/sheet-scenarios.json"
import { mountVue } from "./helpers/scenarios"

function stubSheetLayout() {
  const originalInnerHeight = window.innerHeight
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  const originalRects = HTMLElement.prototype.getClientRects
  const originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight")
  const originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight")
  Element.prototype.hasPointerCapture ||= () => false
  Element.prototype.scrollIntoView ||= () => {}
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 })
  HTMLElement.prototype.getBoundingClientRect = function () {
    const slot = this.dataset?.slot
    if (slot === "sheet-overlay") {
      return { height: 800, width: 1024, top: 0, left: 0, right: 1024, bottom: 800, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
    }
    if (slot === "sheet-content") {
      const side = this.dataset.side
      if (side === "right") {
        return { height: 800, width: 360, top: 0, left: 664, right: 1024, bottom: 800, x: 664, y: 0, toJSON: () => ({}) } as DOMRect
      }
      const size = this.dataset.size
      const detent = this.dataset.detent
      const height = detent === "expanded" ? 687 : size === "sm" ? 267 : size === "lg" ? 600 : 400
      return { height, width: 360, top: 800 - height, left: 332, right: 692, bottom: 800, x: 332, y: 800 - height, toJSON: () => ({}) } as DOMRect
    }
    if (slot || this.id) return { height: 40, width: 320, top: 420, left: 350, right: 670, bottom: 460, x: 350, y: 420, toJSON: () => ({}) } as DOMRect
    return originalRect.call(this)
  }
  HTMLElement.prototype.getClientRects = function () {
    if (!this.isConnected) return [] as unknown as DOMRectList
    const rect = this.getBoundingClientRect()
    return [rect] as unknown as DOMRectList
  }
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get() {
      if (this.dataset?.slot === "sheet-body" && this.querySelector("[data-tall]")) return 600
      return originalScrollHeight?.get ? originalScrollHeight.get.call(this) : 0
    },
  })
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get() {
      if (this.dataset?.slot === "sheet-body" && this.querySelector("[data-tall]")) return 180
      return originalClientHeight?.get ? originalClientHeight.get.call(this) : 0
    },
  })
  return () => {
    Object.defineProperty(window, "innerHeight", { configurable: true, value: originalInnerHeight })
    HTMLElement.prototype.getBoundingClientRect = originalRect
    HTMLElement.prototype.getClientRects = originalRects
    if (originalScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", originalScrollHeight)
    else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight
    if (originalClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", originalClientHeight)
    else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight
  }
}

const scenarios = data as unknown as ScenarioData

scenarioTests(scenarios, ({ props }) => {
  const restore = stubSheetLayout()
  const field = mountVue(
    (held, app) => {
      if (held.mounted === false) return null
      const rootProps = {
        ...(held.uncontrolled ? { defaultOpen: held.defaultOpen as boolean | undefined } : { open: Boolean(held.open) }),
        modal: (held.modal as boolean | undefined) ?? true,
        "onUpdate:open": (value: boolean | undefined) => app.change("open", Boolean(value)),
      }
      return h("div", [
        h("button", { type: "button", id: "outside-before" }, "Outside before"),
        h(Sheet, rootProps, {
          default: () => [
            h(SheetTrigger, { id: "sheet-trigger" }, () => "Open sheet"),
            h(
              SheetContent,
              {
                side: (held.side as any) ?? "bottom",
                size: (held.size as any) ?? "md",
                swipeToDismiss: (held.swipeToDismiss as boolean | undefined) ?? true,
                showCloseButton: (held.showCloseButton as boolean | undefined) ?? true,
              },
              () => [
                h(SheetHeader, null, () => [
                  h(SheetTitle, null, () => "Edit details"),
                  h(SheetDescription, null, () => "Review and update settings."),
                ]),
                h("input", { id: "sheet-input", "aria-label": "Sheet name" }),
                h("div", { "data-sheet-swipe-ignore": "", id: "swipe-ignore" }, "Blocked drag area"),
                h("p", { id: "selectable-text" }, "Selectable content inside the sheet body."),
                held.nested
                  ? h(
                      Dialog,
                      { open: Boolean(held.nestedOpen), "onUpdate:open": (value: boolean | undefined) => app.change("nestedOpen", Boolean(value)) },
                      () => [
                        h(DialogTrigger, { id: "nested-trigger" }, () => "Open nested"),
                        h(DialogContent, null, () => [
                          h(DialogHeader, null, () => [
                            h(DialogTitle, null, () => "Nested dialog"),
                            h(DialogDescription, null, () => "Nested overlay content."),
                          ]),
                          h("input", { id: "nested-input", "aria-label": "Nested name" }),
                        ]),
                      ],
                    )
                  : null,
                held.tall ? h("div", { "data-tall": "true" }, "Tall scrollable content") : null,
                h(SheetFooter, null, () => h(SheetClose, { id: "sheet-close" }, () => "Done")),
              ],
            ),
          ],
        }),
        h("button", { type: "button", id: "outside-after" }, "Outside after"),
      ])
    },
    { open: false, nestedOpen: false, mounted: true, ...props },
  )
  return { ...field, destroy: () => { field.destroy(); restore() } }
})

describe("Sheet Vue interactions", () => {
  let restore: (() => void) | undefined

  afterEach(() => {
    restore?.()
    restore = undefined
    document.body.innerHTML = ""
    document.body.style.overflow = ""
    document.documentElement.style.overflow = ""
  })

  test("scroll-lock.ownership: external body overflow=hidden survives Sheet mount and unmount", async () => {
    document.body.style.overflow = "hidden"
    const wrapper = mount(Sheet, {
      props: { defaultOpen: true },
      slots: {
        default: () => h(SheetContent, { side: "right" }, () => [h(SheetTitle, null, () => "Settings"), h(SheetDescription, null, () => "Desc")]),
      },
      attachTo: document.body,
    })
    await flushPromises()
    wrapper.unmount()
    await flushPromises()
    expect(document.body.style.overflow).toBe("hidden")
  })

  test("dialog.locks: closing a nested Dialog keeps Sheet scroll lock active until Sheet closes", async () => {
    const wrapper = mount(Sheet, {
      props: { defaultOpen: true },
      slots: {
        default: () =>
          h(SheetContent, { side: "right" }, () => [
            h(SheetTitle, null, () => "Outer"),
            h(SheetDescription, null, () => "Desc"),
            h(Dialog, null, () => [
              h(DialogTrigger, { id: "n-trigger" }, () => "Open"),
              h(DialogContent, null, () => [h(DialogTitle, null, () => "Inner"), h(DialogDescription, null, () => "Inner desc")]),
            ]),
          ]),
      },
      attachTo: document.body,
    })
    await flushPromises()
    expect(document.body.style.overflow).toBe("hidden")
    document.getElementById("n-trigger")!.click()
    await flushPromises()
    document.querySelector('[data-slot="dialog-content"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    await flushPromises()
    expect(document.body.style.overflow).toBe("hidden")
    wrapper.unmount()
    await flushPromises()
    expect(document.body.style.overflow).toBe("")
  })

  test("drawer.snap: fast downward flick from expanded stops at resting instead of dismissing", async () => {
    restore = stubSheetLayout()
    const wrapper = mount(Sheet, {
      props: { defaultOpen: true },
      slots: {
        default: () =>
          h(SheetContent, { side: "bottom", size: "lg" }, () => [
            h(SheetHeader, null, () => [h(SheetTitle, null, () => "Sheet"), h(SheetDescription, null, () => "Desc")]),
            h("div", { "data-tall": "true" }, "Tall content"),
          ]),
      },
      attachTo: document.body,
    })
    await flushPromises()
    const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
    const handle = document.querySelector<HTMLElement>('[data-slot="sheet-handle"]')!
    handle.click()
    await flushPromises()
    expect(panel.getAttribute("data-detent")).toBe("expanded")

    const pointer = (el: Element, type: string, clientY: number, timeStamp: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 })
      Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true }, timeStamp: { value: timeStamp } })
      el.dispatchEvent(event)
    }
    pointer(handle, "pointerdown", 200, 0)
    pointer(handle, "pointermove", 295, 50)
    pointer(handle, "pointerup", 295, 50)
    await flushPromises()
    expect(panel.getAttribute("data-detent")).toBe("resting")
    expect(wrapper.emitted("update:open")).toBeUndefined()
    wrapper.unmount()
  })
})
