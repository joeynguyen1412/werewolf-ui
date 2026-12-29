import { afterEach, describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"

import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/sheet-scenarios.json"
import { mountSvelte, sv, ui } from "./helpers/parity"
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

const parts = [
  ui("sheet", "Sheet", "SheetTrigger", "SheetContent", "SheetHeader", "SheetTitle", "SheetDescription", "SheetFooter", "SheetClose"),
  ui("dialog", "Dialog", "DialogTrigger", "DialogContent", "DialogHeader", "DialogTitle", "DialogDescription"),
]
const markup = `{#if held.mounted !== false}
  <div>
    <button type="button" id="outside-before">Outside before</button>
    <Sheet open={held.open ?? false} modal={held.modal ?? true} onOpenChange={(value) => app.change("open", value)}>
      <SheetTrigger id="sheet-trigger">Open sheet</SheetTrigger>
      <SheetContent side={held.side ?? "bottom"} size={held.size ?? "md"} swipeToDismiss={held.swipeToDismiss ?? true} showCloseButton={held.showCloseButton ?? true}>
        {#snippet header()}
          <SheetHeader>
            <SheetTitle>Edit details</SheetTitle>
            <SheetDescription>Review and update settings.</SheetDescription>
          </SheetHeader>
        {/snippet}
        <input id="sheet-input" aria-label="Sheet name" />
        <div data-sheet-swipe-ignore id="swipe-ignore">Blocked drag area</div>
        <p id="selectable-text">Selectable content inside the sheet body.</p>
        {#if held.nested}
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
        {/if}
        {#if held.tall}<div data-tall="true">Tall scrollable content</div>{/if}
        {#snippet footer()}
          <SheetFooter>
            <SheetClose id="sheet-close">Done</SheetClose>
          </SheetFooter>
        {/snippet}
      </SheetContent>
    </Sheet>
    <button type="button" id="outside-after">Outside after</button>
  </div>
{/if}`

const scenarios = data as unknown as ScenarioData

scenarioTests(scenarios, async ({ props }) => {
  const restore = stubSheetLayout()
  const field = await mountScenarios(parts, markup, { open: false, nestedOpen: false, mounted: true, ...props })
  return { ...field, destroy: () => { field.destroy(); vi.advanceTimersByTime(30); restore() } }
})

describe("Sheet Svelte interactions", () => {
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
    const { destroy } = await mountSvelte(
      sv(parts, `<Sheet defaultOpen><SheetContent side="right"><SheetTitle>Settings</SheetTitle><SheetDescription>Desc</SheetDescription></SheetContent></Sheet>`),
    )
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 40))
    destroy()
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(document.body.style.overflow).toBe("hidden")
  })

  test("dialog.locks: closing a nested Dialog keeps Sheet scroll lock active until Sheet closes", async () => {
    const { destroy } = await mountSvelte(
      sv(
        parts,
        `<Sheet defaultOpen><SheetContent side="right"><SheetTitle>Outer</SheetTitle><SheetDescription>Desc</SheetDescription><Dialog><DialogTrigger id="n-trigger">Open</DialogTrigger><DialogContent><DialogTitle>Inner</DialogTitle><DialogDescription>Inner desc</DialogDescription></DialogContent></Dialog></SheetContent></Sheet>`,
      ),
    )
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(document.body.style.overflow).toBe("hidden")
    document.getElementById("n-trigger")!.click()
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 30))
    document.querySelector('[data-slot="dialog-content"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(document.body.style.overflow).toBe("hidden")
    destroy()
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(document.body.style.overflow).toBe("")
  })

  test("drawer.snap: fast downward flick from expanded stops at resting instead of dismissing", async () => {
    restore = stubSheetLayout()
    const changes: boolean[] = []
    const { destroy } = await mountSvelte(
      sv(
        parts,
        `<Sheet defaultOpen onOpenChange={onChange}><SheetContent side="bottom" size="lg">{#snippet header()}<SheetHeader><SheetTitle>Sheet</SheetTitle><SheetDescription>Desc</SheetDescription></SheetHeader>{/snippet}<div data-tall="true">Tall content</div></SheetContent></Sheet>`,
        `let { onChange } = $props()`,
      ),
      { onChange: (value: boolean) => changes.push(value) },
    )
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 30))
    const panel = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!
    const handle = document.querySelector<HTMLElement>('[data-slot="sheet-handle"]')!
    handle.click()
    flushSync()
    expect(panel.getAttribute("data-detent")).toBe("expanded")

    const pointer = (el: Element, type: string, clientY: number, timeStamp: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 })
      Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true }, timeStamp: { value: timeStamp } })
      el.dispatchEvent(event)
    }
    pointer(handle, "pointerdown", 200, 0)
    pointer(handle, "pointermove", 295, 50)
    pointer(handle, "pointerup", 295, 50)
    flushSync()
    expect(panel.getAttribute("data-detent")).toBe("resting")
    expect(changes).toEqual([])
    destroy()
  })
})
