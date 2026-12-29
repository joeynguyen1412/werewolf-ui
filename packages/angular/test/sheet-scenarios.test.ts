import { afterEach, describe, expect, test, vi } from "vitest"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/werewolf/angular/ui/dialog"
import { Portal, Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/angular/ui/sheet"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/sheet-scenarios.json"
import { show, wait } from "./helpers/act"
import { mountScenarios } from "./helpers/scenarios"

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
    const slot = this.dataset?.["slot"]
    if (slot === "sheet-overlay") {
      return { height: 800, width: 1024, top: 0, left: 0, right: 1024, bottom: 800, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
    }
    if (slot === "sheet-content") {
      const side = this.dataset["side"]
      if (side === "right") {
        return { height: 800, width: 360, top: 0, left: 664, right: 1024, bottom: 800, x: 664, y: 0, toJSON: () => ({}) } as DOMRect
      }
      const size = this.dataset["size"]
      const detent = this.dataset["detent"]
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
      if (this.dataset?.["slot"] === "sheet-body" && this.querySelector("[data-tall]")) return 600
      return originalScrollHeight?.get ? originalScrollHeight.get.call(this) : 0
    },
  })
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get() {
      if (this.dataset?.["slot"] === "sheet-body" && this.querySelector("[data-tall]")) return 180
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

const SHEET = [Portal, Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter, SheetClose, Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription]
const template = `@if (held.mounted !== false) {
  <div>
    <button type="button" id="outside-before">Outside before</button>
    <ng-container wwSheet [open]="!!held.open" [modal]="held.modal ?? true" (openChange)="app.change('open', $event)">
      <button type="button" wwSheetTrigger id="sheet-trigger">Open sheet</button>
      <ww-sheet-content *wwPortal [side]="held.side ?? 'bottom'" [size]="held.size ?? 'md'" [swipeToDismiss]="held.swipeToDismiss ?? true" [showCloseButton]="held.showCloseButton ?? true">
        <div wwSheetHeader>
          <h2 wwSheetTitle>Edit details</h2>
          <p wwSheetDescription>Review and update settings.</p>
        </div>
        <input id="sheet-input" aria-label="Sheet name" />
        <div data-sheet-swipe-ignore id="swipe-ignore">Blocked drag area</div>
        <p id="selectable-text">Selectable content inside the sheet body.</p>
        @if (held.nested) {
          <ng-container wwDialog [open]="!!held.nestedOpen" (openChange)="app.change('nestedOpen', $event)">
            <button type="button" wwDialogTrigger id="nested-trigger">Open nested</button>
            <ww-dialog-content *wwPortal>
              <div wwDialogHeader>
                <h2 wwDialogTitle>Nested dialog</h2>
                <p wwDialogDescription>Nested overlay content.</p>
              </div>
              <input id="nested-input" aria-label="Nested name" />
            </ww-dialog-content>
          </ng-container>
        }
        @if (held.tall) {<div data-tall="true">Tall scrollable content</div>}
        <div wwSheetFooter>
          <button type="button" wwSheetClose id="sheet-close">Done</button>
        </div>
      </ww-sheet-content>
    </ng-container>
    <button type="button" id="outside-after">Outside after</button>
  </div>
}`

const scenarios = data as unknown as ScenarioData

scenarioTests({ ...scenarios, scenarios: scenarios.scenarios.filter(angularPlays) }, ({ props }) => {
  const restore = stubSheetLayout()
  const field = mountScenarios(SHEET, template, { open: false, nestedOpen: false, mounted: true, ...props })
  return { ...field, destroy: () => { field.destroy(); vi.advanceTimersByTime(10); restore() } }
})

describe("Sheet Angular interactions", () => {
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
    const { destroy } = show(
      [Portal, Sheet, SheetContent, SheetTitle, SheetDescription],
      `<ng-container wwSheet [open]="true"><ww-sheet-content *wwPortal side="right"><h2 wwSheetTitle>Settings</h2><p wwSheetDescription>Desc</p></ww-sheet-content></ng-container>`,
    )
    await wait(20)
    destroy()
    expect(document.body.style.overflow).toBe("hidden")
  })

  test("dialog.locks: closing a nested Dialog keeps Sheet scroll lock active until Sheet closes", async () => {
    const { draw, destroy } = show(
      SHEET,
      `<ng-container wwSheet [(open)]="open"><ww-sheet-content *wwPortal side="right"><h2 wwSheetTitle>Outer</h2><p wwSheetDescription>Desc</p>
        <ng-container wwDialog [(open)]="nestedOpen"><button type="button" wwDialogTrigger id="n-trigger">Open</button>
          <ww-dialog-content *wwPortal><h2 wwDialogTitle>Inner</h2><p wwDialogDescription>Inner desc</p></ww-dialog-content>
        </ng-container></ww-sheet-content></ng-container>`,
      { open: true, nestedOpen: false },
    )
    await wait(20)
    expect(document.body.style.overflow).toBe("hidden")
    document.getElementById("n-trigger")!.click()
    draw()
    await wait(20)
    document.querySelector('[data-slot="dialog-content"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    draw()
    await wait(20)
    expect(document.body.style.overflow).toBe("hidden")
    destroy()
    expect(document.body.style.overflow).toBe("")
  })

  test("drawer.snap: fast downward flick from expanded stops at resting instead of dismissing", async () => {
    restore = stubSheetLayout()
    const { state, draw, destroy } = show(
      [Portal, Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription],
      `<ng-container wwSheet [(open)]="open"><ww-sheet-content *wwPortal side="bottom" size="lg"><div wwSheetHeader><h2 wwSheetTitle>Sheet</h2><p wwSheetDescription>Desc</p></div><div data-tall="true">Tall content</div></ww-sheet-content></ng-container>`,
      { open: true },
    )
    await wait(20)
    const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
    const handle = document.querySelector<HTMLElement>('[data-slot="sheet-handle"]')!
    handle.click()
    draw()
    await wait(20)
    expect(panel.getAttribute("data-detent")).toBe("expanded")

    const pointer = (el: Element, type: string, clientY: number, timeStamp: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 })
      Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true }, timeStamp: { value: timeStamp } })
      el.dispatchEvent(event)
    }
    pointer(handle, "pointerdown", 200, 0)
    pointer(handle, "pointermove", 295, 50)
    pointer(handle, "pointerup", 295, 50)
    draw()
    expect(panel.getAttribute("data-detent")).toBe("resting")
    expect(state.open).toBe(true)
    destroy()
  })
})
