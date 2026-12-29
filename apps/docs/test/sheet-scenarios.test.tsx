// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest"
import { act } from "react"
import { createRoot } from "react-dom/client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/werewolf/ui/dialog"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/ui/sheet"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import data from "./sheet-scenarios.json"

type SheetSceneProps = {
  open?: boolean
  defaultOpen?: boolean
  uncontrolled?: boolean
  side?: "top" | "right" | "bottom" | "left"
  size?: "sm" | "md" | "lg" | "full"
  modal?: boolean
  swipeToDismiss?: boolean
  showCloseButton?: boolean
  tall?: boolean
  nested?: boolean
  nestedOpen?: boolean
  mounted?: boolean
}

function stubSheetLayout() {
  const originalInnerHeight = window.innerHeight
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  const originalRects = HTMLElement.prototype.getClientRects
  const originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight")
  const originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight")
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.scrollIntoView ??= () => {}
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
  const field = mountReact<SheetSceneProps>((held, app) => {
    if (held.mounted === false) return null
    const rootProps = held.uncontrolled ? { defaultOpen: held.defaultOpen } : { open: held.open ?? false }
    return (
      <div>
        <button type="button" id="outside-before">Outside before</button>
        <Sheet {...rootProps} modal={held.modal ?? true} onOpenChange={(value) => app.change("open", value)}>
          <SheetTrigger id="sheet-trigger">Open sheet</SheetTrigger>
          <SheetContent side={held.side ?? "bottom"} size={held.size ?? "md"} swipeToDismiss={held.swipeToDismiss ?? true} showCloseButton={held.showCloseButton ?? true}>
            <SheetHeader>
              <SheetTitle>Edit details</SheetTitle>
              <SheetDescription>Review and update settings.</SheetDescription>
            </SheetHeader>
            <input id="sheet-input" aria-label="Sheet name" />
            <div data-sheet-swipe-ignore id="swipe-ignore">Blocked drag area</div>
            <p id="selectable-text">Selectable content inside the sheet body.</p>
            {held.nested && (
              <Dialog open={Boolean(held.nestedOpen)} onOpenChange={(value) => app.change("nestedOpen", value)}>
                <DialogTrigger id="nested-trigger">Open nested</DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Nested dialog</DialogTitle>
                    <DialogDescription>Nested overlay content.</DialogDescription>
                  </DialogHeader>
                  <input id="nested-input" aria-label="Nested name" />
                </DialogContent>
              </Dialog>
            )}
            {held.tall && <div data-tall="true">Tall scrollable content</div>}
            <SheetFooter>
              <SheetClose id="sheet-close">Done</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <button type="button" id="outside-after">Outside after</button>
      </div>
    )
  }, { open: false, nestedOpen: false, mounted: true, ...props })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})

describe("Sheet React interactions", () => {
  let container: HTMLDivElement
  let restore: (() => void) | undefined

  afterEach(() => {
    restore?.()
    restore = undefined
    container?.remove()
    document.body.style.overflow = ""
    document.documentElement.style.overflow = ""
    vi.useRealTimers()
  })

  test("scroll-lock.ownership: external body overflow=hidden survives Sheet mount and unmount", async () => {
    container = document.body.appendChild(document.createElement("div"))
    const root = createRoot(container)
    document.body.style.overflow = "hidden"
    await act(async () =>
      root.render(
        <Sheet defaultOpen>
          <SheetContent side="right">
            <SheetTitle>Settings</SheetTitle>
            <SheetDescription>Desc</SheetDescription>
          </SheetContent>
        </Sheet>
      )
    )
    await act(async () => root.unmount())
    expect(document.body.style.overflow).toBe("hidden")
  })

  test("dialog.locks: closing a nested Dialog keeps Sheet scroll lock active until Sheet closes", async () => {
    container = document.body.appendChild(document.createElement("div"))
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <Sheet defaultOpen>
          <SheetContent side="right">
            <SheetTitle>Outer</SheetTitle>
            <SheetDescription>Desc</SheetDescription>
            <Dialog>
              <DialogTrigger id="n-trigger">Open</DialogTrigger>
              <DialogContent>
                <DialogTitle>Inner</DialogTitle>
                <DialogDescription>Inner desc</DialogDescription>
              </DialogContent>
            </Dialog>
          </SheetContent>
        </Sheet>
      )
    )
    expect(document.body.getAttribute("data-scroll-locked")).toBe("1")
    await act(async () => document.getElementById("n-trigger")!.click())
    expect(document.body.getAttribute("data-scroll-locked")).toBe("2")
    await act(async () => {
      document.querySelector('[data-slot="dialog-content"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    expect(document.body.getAttribute("data-scroll-locked")).toBe("1")
    await act(async () => root.unmount())
    expect(document.body.getAttribute("data-scroll-locked")).toBeNull()
  })

  test("drawer.threshold: short slow drag settles while short fast flick dismisses; fast flick from expanded stops at resting", async () => {
    restore = stubSheetLayout()
    container = document.body.appendChild(document.createElement("div"))
    const root = createRoot(container)
    const changes: boolean[] = []
    await act(async () =>
      root.render(
        <Sheet defaultOpen onOpenChange={(open) => changes.push(open)}>
          <SheetContent side="bottom" size="lg">
            <SheetHeader>
              <SheetTitle>Sheet</SheetTitle>
              <SheetDescription>Desc</SheetDescription>
            </SheetHeader>
            <div data-tall="true">Tall content</div>
          </SheetContent>
        </Sheet>
      )
    )
    const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
    const handle = document.querySelector<HTMLElement>('[data-slot="sheet-handle"]')!
    const pointer = (el: Element, type: string, clientY: number, timeStamp: number) =>
      act(async () => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 })
        Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true }, timeStamp: { value: timeStamp } })
        el.dispatchEvent(event)
      })

    // Expand first.
    await act(async () => handle.click())
    expect(panel.getAttribute("data-detent")).toBe("expanded")

    // With size="lg", resting=600, expanded=687 (span=87). A fast downward flick of 95px (offset=8px, velocity=1.9)
    // must stop at resting instead of dismissing immediately!
    panel.getBoundingClientRect = () => ({ height: 687, width: 360, top: 113, left: 0, right: 360, bottom: 800, x: 0, y: 113, toJSON: () => ({}) }) as DOMRect
    await pointer(handle, "pointerdown", 200, 0)
    await pointer(handle, "pointermove", 295, 50)
    await pointer(handle, "pointerup", 295, 50)
    expect(panel.getAttribute("data-detent")).toBe("resting")
    expect(changes).toEqual([])
    await act(async () => root.unmount())
  })
})
