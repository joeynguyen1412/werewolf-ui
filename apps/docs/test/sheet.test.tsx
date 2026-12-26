// @vitest-environment jsdom
// Markup and token bindings, then opening and closing in jsdom. Keyboard from the WAI-ARIA APG modal dialog pattern.
import fs from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/sheet.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"
import { contentsWithout } from "./helpers/dialog-title"
import {
  dialogCloseClassName,
  dialogDescriptionClassName,
  dialogHeaderClassName,
  dialogOverlayClassName,
  dialogTitleClassName,
} from "@/registry/werewolf/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  sheetContentVariants,
  sheetFooterClassName,
  sheetHandleClassName,
  sheetOverlayClassName,
  sheetSwipeDismiss,
} from "@/registry/werewolf/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const sheetSpec = spec as unknown as ComponentSpec
type Side = "top" | "right" | "bottom" | "left"
type Size = "sm" | "md" | "lg" | "full"
const sides = sheetSpec.props.side.values as Side[]
const sizes = sheetSpec.props.size.values as Size[]
// The primitive moves focus back to the trigger on the next task.
const tick = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
const classesOf = (side: Side, size: Size) => sheetContentVariants({ side, size }).split(" ")

describe("Sheet markup", () => {
  test("the trigger opens a dialog", () => {
    const out = renderToStaticMarkup(
      <Sheet>
        <SheetTrigger>Edit project</SheetTrigger>
      </Sheet>
    )
    expect(out).toContain('aria-haspopup="dialog"')
    expect(out).toContain('data-slot="sheet-trigger"')
  })

  test.each([
    ["top", "border-b", "rounded-b-shell"],
    ["right", "border-s", "rounded-s-shell"],
    ["bottom", "border-t", "rounded-t-shell"],
    ["left", "border-e", "rounded-e-shell"],
  ] as const)("side=%s: the border and shell corners only on the side that faces the content", (side, border, corner) => {
    const classes = classesOf(side, "md")
    expect(classes).toEqual(expect.arrayContaining([border, corner]))
    expect(classes.filter((c) => c.startsWith("rounded-"))).toEqual([corner])
    expect(classes.filter((c) => /^border-[tbse]$/.test(c))).toEqual([border])
  })

  test("size sets the width on the sides and the height on the top and bottom; bottom full keeps top shell corners", () => {
    expect(sizes.map((size) => classesOf("right", size).filter((c) => c.startsWith("max-w-")))).toEqual([["max-w-panel-sm"], ["max-w-panel-lg"], ["max-w-2xl"], []])
    expect(sizes.map((size) => classesOf("bottom", size).filter((c) => /^(max-)?h-/.test(c)))).toEqual([
      ["max-h-1/3"],
      ["max-h-1/2"],
      ["max-h-3/4"],
      ["h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]"],
    ])
    expect(classesOf("bottom", "md")).toEqual(expect.arrayContaining(["mx-auto", "w-full", "max-w-panel-xl"]))
    expect(classesOf("bottom", "md")).toContain("data-[detent=expanded]:max-h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]")
    for (const side of ["top", "right", "left"] as const) expect(classesOf(side, "full").filter((c) => c.startsWith("rounded-")), side).toEqual([])
    expect(classesOf("bottom", "full").filter((c) => c.startsWith("rounded-"))).toEqual(["rounded-t-shell"])
  })

  test("it slides in only when the user allows motion; otherwise it fades in", () => {
    for (const side of sides) {
      const classes = classesOf(side, "md")
      const slide = classes.filter((c) => /translate-[xy]-/.test(c))
      expect(slide.length, side).toBe(1)
      expect(slide[0], side).toMatch(/^motion-safe:starting:-?translate-[xy]-full$/)
      expect(classes).toEqual(expect.arrayContaining(["starting:opacity-0", "duration-slow", "ease-enter"]))
    }
  })

  test("the footer sits at the end of the panel", () => {
    expect(sheetFooterClassName.split(" ")).toContain("mt-auto")
  })

  test("the drag handle is a small rounded bar with a hit area of at least size-target-min", () => {
    expect(sheetHandleClassName.split(" ")).toEqual(
      expect.arrayContaining(["w-11", "h-(--spacing-xs)", "rounded-full", "bg-(--color-border-strong)", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"])
    )
  })

  test("the swipe follows the finger, then settles back on the spring; under reduced motion it jumps", () => {
    const classes = classesOf("bottom", "md")
    expect(classes).toEqual(
      expect.arrayContaining([
        "data-[swipe=dragging]:transition-none",
        "data-[swipe=settling]:duration-spring",
        "data-[swipe=settling]:ease-spring",
        "motion-reduce:data-[swipe=settling]:transition-none",
      ])
    )
    expect(sheetOverlayClassName.split(" ")).toContain("data-[swipe=dragging]:transition-none")
  })

  test("a bottom sheet presents and dismisses on the spring without fading, like the iOS system sheet; reduced motion fades", () => {
    const bottom = classesOf("bottom", "md")
    expect(bottom).toEqual(
      expect.arrayContaining([
        "motion-safe:starting:translate-y-full",
        "motion-safe:transition-[translate,height,max-height]",
        "motion-safe:duration-spring",
        "motion-safe:ease-spring",
        "data-[state=closed]:animate-exit-spring-bottom",
        // Under reduced motion the base fade still applies.
        "transition-[translate,opacity]",
        "starting:opacity-0",
      ])
    )
    expect(bottom).not.toContain("data-[state=closed]:animate-exit-slide-bottom")
    // The other sides keep ease-enter on open and the ease-exit slide on close.
    for (const side of ["top", "right", "left"] as const) {
      const classes = classesOf(side, "md")
      // Only a bottom sheet swipes, so the settle classes are the only spring ones the other sides carry.
      expect(classes.filter((c) => c.includes("spring") && !c.startsWith("data-[swipe=settling]:")), side).toEqual([])
      expect(classes, side).toContain(`data-[state=closed]:animate-exit-slide-${side}`)
    }
  })

  test("behind a bottom sheet the scrim is color-overlay-scrim-sheet and fades on the spring", () => {
    expect(sheetOverlayClassName.split(" ")).toEqual(
      expect.arrayContaining([
        "bg-overlay-scrim",
        "data-[side=bottom]:bg-overlay-scrim-sheet",
        "data-[side=bottom]:motion-safe:duration-spring",
        "data-[side=bottom]:motion-safe:ease-spring",
        "data-[side=bottom]:data-[state=closed]:animate-exit-spring-fade",
      ])
    )
  })

  test("the release rule equals the numbers in the spec's swipeToDismiss text", () => {
    const text = sheetSpec.props.swipeToDismiss.description as string
    expect(text).toContain(`${sheetSwipeDismiss.fraction * 100} percent of the travel distance or ${sheetSwipeDismiss.distance}px`)
    expect(text).toContain(`at least ${sheetSwipeDismiss.velocity} px/ms in the travel direction`)
  })
})

describe("Sheet in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const content = () => document.querySelector('[data-slot="sheet-content"]') as HTMLElement | null

  function Example({ side, swipeToDismiss, onOpenChange }: { side?: Side; swipeToDismiss?: boolean; onOpenChange?: (open: boolean) => void }) {
    return (
      <Sheet onOpenChange={onOpenChange}>
        <SheetTrigger id="trigger">Edit project</SheetTrigger>
        <SheetContent side={side} swipeToDismiss={swipeToDismiss}>
          <SheetHeader>
            <SheetTitle>Edit project</SheetTitle>
            <SheetDescription>Changes are visible to everyone on your team.</SheetDescription>
          </SheetHeader>
          <SheetFooter>
            <button type="button">Save</button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    )
  }

  test("opens a modal dialog named by its title, on the right by default, with a named close button", async () => {
    await act(async () => root.render(<Example />))
    await act(async () => (document.getElementById("trigger") as HTMLButtonElement).click())
    const panel = content()!
    expect(panel.getAttribute("role")).toBe("dialog")
    expect(panel.getAttribute("data-side")).toBe("right")
    expect(document.querySelector('[data-slot="sheet-overlay"]')!.getAttribute("data-side")).toBe("right")
    const title = document.getElementById(panel.getAttribute("aria-labelledby")!)
    expect(title?.textContent).toBe("Edit project")
    expect(panel.querySelector('[data-slot="sheet-close-button"]')!.textContent).toBe("Close")
    expect(document.querySelector('[data-slot="sheet-overlay"]')).not.toBeNull()
  })

  test("Escape closes it and returns focus to the trigger", async () => {
    await act(async () => root.render(<Example side="left" />))
    const trigger = document.getElementById("trigger") as HTMLButtonElement
    await act(async () => trigger.focus())
    await act(async () => trigger.click())
    await act(async () => {
      content()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    await tick()
    expect(content()).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  const handle = () => document.querySelector('[data-slot="sheet-handle"]') as HTMLElement | null

  async function openBottom(props: { swipeToDismiss?: boolean; onOpenChange?: (open: boolean) => void } = {}) {
    await act(async () => root.render(<Example side="bottom" {...props} />))
    const trigger = document.getElementById("trigger") as HTMLButtonElement
    await act(async () => trigger.focus())
    await act(async () => trigger.click())
    const panel = content()!
    panel.getBoundingClientRect = () => ({ height: 400, width: 360, top: 0, left: 0, right: 360, bottom: 400, x: 0, y: 0, toJSON: () => ({}) })
    return { trigger, panel }
  }

  // jsdom has no PointerEvent, so the pointer fields are set on a MouseEvent.
  const pointer = (el: Element, type: string, clientY: number, timeStamp: number) =>
    act(async () => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 })
      Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true }, timeStamp: { value: timeStamp } })
      el.dispatchEvent(event)
    })

  test("a bottom sheet has a decorative drag handle, like the iOS grabber: not a button, hidden from assistive tech", async () => {
    await openBottom()
    const bar = handle()!
    expect(bar.tagName).toBe("DIV")
    expect(bar.getAttribute("aria-hidden")).toBe("true")
    expect(bar.hasAttribute("role")).toBe(false)
    expect(bar.hasAttribute("tabindex")).toBe(false)
    expect(document.activeElement).not.toBe(bar)
    expect(content()!.firstElementChild?.getAttribute("data-slot")).toBe("sheet-handle-row")
    // The internal close a swipe uses is not rendered, so the corner Close is the only named close button.
    const swipeClose = content()!.querySelector<HTMLButtonElement>('[data-slot="sheet-swipe-close"]')!
    expect(swipeClose.hidden).toBe(true)
    expect([...content()!.querySelectorAll("button")].filter((b) => !b.hidden).map((b) => b.textContent)).toEqual(["Save", "Close"])
  })

  test("no handle on the other sides or with swipeToDismiss={false}", async () => {
    await act(async () => root.render(<Example side="right" />))
    await act(async () => (document.getElementById("trigger") as HTMLButtonElement).click())
    expect(handle()).toBeNull()
    await act(async () => root.render(<></>))
    await openBottom({ swipeToDismiss: false })
    expect(handle()).toBeNull()
  })

  test("a tap on the handle does not close the sheet; it is only a drag affordance", async () => {
    const changes: boolean[] = []
    const { panel } = await openBottom({ onOpenChange: (open) => changes.push(open) })
    changes.length = 0
    const bar = handle()!
    await pointer(bar, "pointerdown", 100, 0)
    await pointer(bar, "pointerup", 100, 50)
    await act(async () => bar.click())
    await tick()
    expect(changes).toEqual([])
    expect(content()).toBe(panel)
  })

  test("a swipe down past 80px closes it once, and focus returns to the trigger", async () => {
    const changes: boolean[] = []
    const { trigger, panel } = await openBottom({ onOpenChange: (open) => changes.push(open) })
    changes.length = 0
    const header = panel.querySelector('[data-slot="sheet-header"]')!
    await pointer(header, "pointerdown", 100, 0)
    await pointer(header, "pointermove", 140, 400)
    expect(panel.getAttribute("data-swipe")).toBe("dragging")
    expect(panel.style.translate).toBe("0 40px")
    expect(document.querySelector<HTMLElement>('[data-slot="sheet-overlay"]')!.style.opacity).toBe("0.9")
    await pointer(header, "pointermove", 190, 800)
    await pointer(header, "pointerup", 190, 800)
    await tick()
    expect(changes).toEqual([false])
    expect(content()).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  test("a fast flick closes it even when it is short", async () => {
    const { panel } = await openBottom()
    const row = panel.querySelector('[data-slot="sheet-handle-row"]')!
    await pointer(row, "pointerdown", 100, 0)
    await pointer(row, "pointermove", 110, 100)
    await pointer(row, "pointermove", 130, 120)
    await pointer(row, "pointerup", 130, 120)
    await tick()
    expect(content()).toBeNull()
  })

  test("a short, slow drag settles back and leaves it open; dragging up never grows it", async () => {
    const { panel } = await openBottom()
    const header = panel.querySelector('[data-slot="sheet-header"]')!
    await pointer(header, "pointerdown", 100, 0)
    await pointer(header, "pointermove", 130, 1000)
    await pointer(header, "pointermove", 60, 2000)
    expect(panel.style.translate).toBe("")
    await pointer(header, "pointermove", 130, 3000)
    await pointer(header, "pointerup", 130, 4000)
    expect(content()).not.toBeNull()
    expect(panel.getAttribute("data-swipe")).toBe("settling")
    expect(panel.style.translate).toBe("")
  })

  test("a Select trigger and stale swipe never leave a bottom sheet dragging", async () => {
    Element.prototype.hasPointerCapture ??= () => false
    Element.prototype.scrollIntoView ??= () => {}
    await act(async () =>
      root.render(
        <Sheet defaultOpen>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Edit</SheetTitle>
            </SheetHeader>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Pick" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">Alpha</SelectItem>
              </SelectContent>
            </Select>
            <SheetFooter>
              <button type="button" id="save">Save</button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      )
    )
    const panel = content()!
    const trigger = panel.querySelector<HTMLElement>('[data-slot="select-trigger"]')!
    const mousePointer = (el: Element, type: string, clientY: number, buttons: number) =>
      act(async () => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0, buttons })
        Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true }, pointerType: { value: "mouse" } })
        el.dispatchEvent(event)
      })
    await mousePointer(trigger, "pointerdown", 100, 1)
    await act(async () => {
      panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    await mousePointer(panel, "pointermove", 250, 0)
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")

    const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
    await mousePointer(body, "pointerdown", 100, 1)
    await mousePointer(body, "pointermove", 160, 1)
    expect(panel.dataset.swipe).toBe("dragging")
    await mousePointer(panel, "pointermove", 220, 0)
    expect(panel.dataset.swipe).toBeUndefined()
    expect(panel.style.translate).toBe("")
  })

  test("the body starts a swipe only when it is scrolled to the top", async () => {
    const { panel } = await openBottom()
    const footer = panel.querySelector('[data-slot="sheet-footer"]')!
    panel.scrollTop = 20
    await pointer(footer, "pointerdown", 100, 0)
    await pointer(footer, "pointermove", 200, 100)
    expect(panel.hasAttribute("data-swipe")).toBe(false)
    await pointer(footer, "pointerup", 200, 100)
    expect(content()).not.toBeNull()
  })

  test("an expandable bottom sheet exposes an adjustable handle, expands on tap/ArrowUp/wheel, and collapses on ArrowDown without closing", async () => {
    const changes: boolean[] = []
    await act(async () =>
      root.render(
        <Sheet onOpenChange={(open) => changes.push(open)}>
          <SheetTrigger id="trigger">Filters</SheetTrigger>
          <SheetContent side="bottom" size="sm">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
            </SheetHeader>
            <div id="tall-content">Lots of filters</div>
          </SheetContent>
        </Sheet>
      )
    )
    const originalInnerHeight = window.innerHeight
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 })
    try {
      await act(async () => (document.getElementById("trigger") as HTMLButtonElement).click())
      changes.length = 0
      const panel = content()!
      const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
      panel.getBoundingClientRect = () => ({ height: 267, width: 360, top: 533, left: 0, right: 360, bottom: 800, x: 0, y: 533, toJSON: () => ({}) })
      Object.defineProperty(body, "scrollHeight", { configurable: true, value: 600 })
      Object.defineProperty(body, "clientHeight", { configurable: true, value: 180 })
      await act(async () => {
        window.dispatchEvent(new Event("resize"))
      })
      expect(panel.getAttribute("data-detent")).toBe("resting")
      const bar = handle()!
      expect(bar.getAttribute("role")).toBe("slider")
      expect(bar.getAttribute("aria-label")).toBe("Resize sheet")
      expect(bar.getAttribute("aria-valuenow")).toBe("0")
      expect(bar.getAttribute("aria-valuetext")).toBe("Collapsed")

      // Tap toggles resting -> expanded.
      await act(async () => bar.click())
      expect(panel.getAttribute("data-detent")).toBe("expanded")
      expect(bar.getAttribute("aria-valuenow")).toBe("1")
      expect(bar.getAttribute("aria-valuetext")).toBe("Expanded")
      expect(changes).toEqual([])

      // ArrowDown collapses back to resting without closing.
      await act(async () => {
        bar.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
      })
      expect(panel.getAttribute("data-detent")).toBe("resting")
      expect(changes).toEqual([])

      // Scrolling down (wheel deltaY > 0) in the resting body expands first.
      await act(async () => {
        body.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true }))
      })
      expect(panel.getAttribute("data-detent")).toBe("expanded")
      expect(changes).toEqual([])
    } finally {
      Object.defineProperty(window, "innerHeight", { configurable: true, value: originalInnerHeight })
    }
  })

  test("an expandable bottom sheet drags up to expand, drags down to collapse, then closes past resting", async () => {
    const changes: boolean[] = []
    await act(async () =>
      root.render(
        <Sheet onOpenChange={(open) => changes.push(open)}>
          <SheetTrigger id="trigger">Filters</SheetTrigger>
          <SheetContent side="bottom" size="sm">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
            </SheetHeader>
            <div>Lots of filters</div>
          </SheetContent>
        </Sheet>
      )
    )
    const originalInnerHeight = window.innerHeight
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 })
    try {
      await act(async () => (document.getElementById("trigger") as HTMLButtonElement).click())
      changes.length = 0
      const panel = content()!
      const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
      panel.getBoundingClientRect = () => ({ height: 267, width: 360, top: 533, left: 0, right: 360, bottom: 800, x: 0, y: 533, toJSON: () => ({}) })
      Object.defineProperty(body, "scrollHeight", { configurable: true, value: 600 })
      Object.defineProperty(body, "clientHeight", { configurable: true, value: 180 })
      await act(async () => {
        window.dispatchEvent(new Event("resize"))
      })
      const header = panel.querySelector('[data-slot="sheet-header"]')!
      await pointer(header, "pointerdown", 500, 0)
      await pointer(header, "pointermove", 360, 400)
      await pointer(header, "pointerup", 360, 400)
      expect(panel.getAttribute("data-detent")).toBe("expanded")
      expect(changes).toEqual([])

      // Drag down from expanded to collapse to resting.
      panel.getBoundingClientRect = () => ({ height: 687, width: 360, top: 113, left: 0, right: 360, bottom: 800, x: 0, y: 113, toJSON: () => ({}) })
      await pointer(header, "pointerdown", 200, 0)
      await pointer(header, "pointermove", 340, 400)
      await pointer(header, "pointerup", 340, 400)
      expect(panel.getAttribute("data-detent")).toBe("resting")
      expect(changes).toEqual([])
    } finally {
      Object.defineProperty(window, "innerHeight", { configurable: true, value: originalInnerHeight })
    }
  })
})

describe("Sheet matches components/sheet.spec.json", () => {
  test.each(sides.flatMap((side) => sizes.map((size) => [side, size] as const)))("side=%s size=%s applies every bound token", (side, size) => {
    const byPart: Record<string, Set<string>> = {
      overlay: new Set(dialogOverlayClassName.split(" ")),
      content: new Set(classesOf(side, size)),
      header: new Set(dialogHeaderClassName.split(" ")),
      title: new Set(dialogTitleClassName.split(" ")),
      description: new Set(dialogDescriptionClassName.split(" ")),
      footer: new Set(sheetFooterClassName.split(" ")),
      close: new Set(dialogCloseClassName.split(" ")),
      icon: new Set(dialogCloseClassName.split(" ")),
      hitArea: new Set(dialogCloseClassName.split(" ")),
      handle: new Set(sheetHandleClassName.split(" ")),
    }
    const missing = bindingsFor(sheetSpec, { side, size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

// The dialog primitive does not warn when the title is missing, so the repo checks every SheetContent statically.
describe("every SheetContent has a SheetTitle", () => {
  const skip = new Set(["node_modules", ".next", "dist", ".git", "test"])
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      if (skip.has(e.name)) return []
      const full = path.join(dir, e.name)
      return e.isDirectory() ? walk(full) : /\.(tsx|jsx)$/.test(e.name) ? [full] : []
    })
  const missing = (code: string, file?: string) => contentsWithout(code, "SheetContent", "SheetTitle", file)

  test("source files", () => {
    const files = [path.join(repoRoot, "registry"), path.join(repoRoot, "apps/docs")].flatMap(walk)
    expect(files.filter((f) => missing(fs.readFileSync(f, "utf8"), f) > 0).map((f) => path.relative(repoRoot, f))).toEqual([])
  })

  test("spec examples", () => {
    const examples = fs
      .readdirSync(path.join(repoRoot, "components"))
      .filter((f) => f.endsWith(".spec.json"))
      .flatMap((f) =>
        (JSON.parse(fs.readFileSync(path.join(repoRoot, "components", f), "utf8")).examples ?? []).map((e: { title: string; code: string }) => ({
          where: `${f} example "${e.title}"`,
          code: e.code,
        }))
      )
    expect(examples.filter((e: { code: string }) => missing(`export const Example = () => (<>\n${e.code}\n</>)`) > 0).map((e: { where: string }) => e.where)).toEqual([])
  })
})

// jsdom has no visualViewport, so a fake one stands in for the on-screen keyboard: innerHeight is the layout viewport,
// the fake's height and offsetTop are the part above the keyboard.
describe("a bottom Sheet stays above the on-screen keyboard", () => {
  let container: HTMLDivElement
  let root: Root
  let viewport: EventTarget & { height: number; offsetTop: number; scale: number }
  const original = { visualViewport: Object.getOwnPropertyDescriptor(window, "visualViewport"), innerHeight: window.innerHeight }

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 })
    Object.defineProperty(window, "visualViewport", { configurable: true, value: viewport })
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 })
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    if (original.visualViewport) Object.defineProperty(window, "visualViewport", original.visualViewport)
    else delete (window as { visualViewport?: unknown }).visualViewport
    Object.defineProperty(window, "innerHeight", { configurable: true, value: original.innerHeight })
  })

  const content = () => document.querySelector('[data-slot="sheet-content"]') as HTMLElement

  async function open(side: "bottom" | "right" = "bottom", size: "md" | "full" = "md") {
    await act(async () =>
      root.render(
        <Sheet>
          <SheetTrigger id="trigger">Rename</SheetTrigger>
          <SheetContent side={side} size={size}>
            <SheetHeader>
              <SheetTitle>Rename project</SheetTitle>
            </SheetHeader>
            <input id="name" aria-label="Name" />
          </SheetContent>
        </Sheet>
      )
    )
    await act(async () => (document.getElementById("trigger") as HTMLButtonElement).click())
    return content()
  }

  const keyboard = (height: number, offsetTop = 0, type = "resize") =>
    act(async () => {
      viewport.height = 800 - height - offsetTop
      viewport.offsetTop = offsetTop
      viewport.dispatchEvent(new Event(type))
    })

  test("without a keyboard nothing changes: no inset, no cap, desktop untouched", async () => {
    const panel = await open()
    expect(panel.hasAttribute("data-keyboard")).toBe(false)
    expect(panel.style.getPropertyValue("--sheet-keyboard-inset")).toBe("")
  })

  test("Android Chrome: the visual viewport shrinks, so the sheet pads out the covered part and is capped to what is visible", async () => {
    const panel = await open()
    await keyboard(300)
    expect(panel.getAttribute("data-keyboard")).toBe("open")
    expect(panel.style.getPropertyValue("--sheet-keyboard-inset")).toBe("300px")
    expect(panel.style.getPropertyValue("--sheet-visible-height")).toBe("500px")
    await keyboard(0)
    expect(panel.hasAttribute("data-keyboard")).toBe(false)
    expect(panel.style.getPropertyValue("--sheet-keyboard-inset")).toBe("")
  })

  test("iOS Safari: the visual viewport also scrolls down (offsetTop), which the inset leaves out", async () => {
    const panel = await open()
    await keyboard(320, 40, "scroll")
    expect(panel.style.getPropertyValue("--sheet-keyboard-inset")).toBe("320px")
    expect(panel.style.getPropertyValue("--sheet-visible-height")).toBe("440px")
  })

  test("pinch zoom shrinks the visual viewport too, and is not a keyboard", async () => {
    const panel = await open()
    viewport.scale = 2
    await keyboard(400)
    expect(panel.hasAttribute("data-keyboard")).toBe(false)
  })

  test("the sheet reaches behind the keyboard, so no gap shows the page where a browser reports the viewport too short", () => {
    const classes = classesOf("bottom", "md")
    expect(classes).toEqual(
      expect.arrayContaining([
        "bottom-0",
        "data-[keyboard]:max-h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))]",
        "data-[keyboard]:border-b-(length:--sheet-keyboard-inset)",
        "data-[keyboard]:border-b-transparent",
        "data-[keyboard]:pb-xl",
        "data-[keyboard=tight]:overflow-y-auto",
      ])
    )
    expect(classesOf("bottom", "full")).toContain(
      "data-[keyboard]:h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))]"
    )
    expect(classesOf("right", "md").some((c) => c.includes("keyboard"))).toBe(false)
  })

  test("the focused field is scrolled into view inside the sheet body; smooth only when motion is allowed", async () => {
    expect(classesOf("bottom", "md")).toContain("motion-safe:scroll-smooth")
    expect(classesOf("bottom", "md")).not.toContain("scroll-smooth")
    const panel = await open()
    const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
    expect(body).not.toBeNull()
    expect(body.className).toContain("motion-safe:scroll-smooth")
    const calls: ScrollToOptions[] = []
    body.scrollBy = ((options: ScrollToOptions) => calls.push(options)) as typeof body.scrollBy
    body.getBoundingClientRect = () => ({ top: 300, bottom: 500, height: 200, width: 360, left: 0, right: 360, x: 0, y: 300, toJSON: () => ({}) })
    const field = document.getElementById("name") as HTMLInputElement
    field.getBoundingClientRect = () => ({ top: 540, bottom: 580, height: 40, width: 300, left: 0, right: 300, x: 0, y: 540, toJSON: () => ({}) })
    await act(async () => field.focus())
    expect(calls).toEqual([])
    await keyboard(300)
    expect(calls).toEqual([{ top: 88 }])
    // Focus moving to another field while the keyboard is open reveals it at once.
    field.getBoundingClientRect = () => ({ top: 260, bottom: 300, height: 40, width: 300, left: 0, right: 300, x: 0, y: 260, toJSON: () => ({}) })
    await act(async () => {
      field.blur()
      field.focus()
    })
    expect(calls).toEqual([{ top: 88 }, { top: -40 }])
  })

  test("a side sheet ignores the keyboard, and closing clears the inset", async () => {
    const side = await open("right")
    await keyboard(300)
    expect(side.hasAttribute("data-keyboard")).toBe(false)
    await act(async () => root.render(<></>))
    await keyboard(0)
    const panel = await open()
    await keyboard(300)
    expect(panel.getAttribute("data-keyboard")).toBe("open")
    await act(async () => panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))
    expect(panel.style.getPropertyValue("--sheet-keyboard-inset")).toBe("")
  })

  test("falsy conditional children do not mount an empty sheet-body wrapper", async () => {
    await act(async () =>
      root.render(
        <Sheet defaultOpen>
          <SheetContent side="bottom" size="sm">
            <SheetHeader>
              <SheetTitle>Confirm</SheetTitle>
            </SheetHeader>
            {false && <p>Hidden</p>}
            {null}
            <SheetFooter>
              <button type="button">OK</button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      )
    )
    const panel = content()
    expect(panel.querySelector('[data-slot="sheet-body"]')).toBeNull()
  })

  test("a bottom sheet with a handle uses pt-xs, aligns its close button with the header, and bleeds sheet-body so field halos are never clipped", async () => {
    await act(async () =>
      root.render(
        <Sheet defaultOpen>
          <SheetContent side="bottom" size="md">
            <SheetHeader>
              <SheetTitle>Edit project</SheetTitle>
            </SheetHeader>
            <input id="name" aria-label="Name" />
          </SheetContent>
        </Sheet>
      )
    )
    const panel = content()
    expect(panel.className.split(" ")).toEqual(expect.arrayContaining(["pt-xs", "sm:border-x"]))
    const close = panel.querySelector<HTMLElement>('[data-slot="sheet-close-button"]')!
    expect(close.className.split(" ")).toEqual(expect.arrayContaining(["top-xl", "right-[calc(var(--spacing-xl)+var(--spacing-safe-right))]"]))
    const body = panel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
    expect(body.className.split(" ")).toEqual(expect.arrayContaining(["-mx-xl", "px-xl", "-my-sm", "py-sm", "gap-lg"]))

    await act(async () =>
      root.render(
        <Sheet defaultOpen>
          <SheetContent side="bottom" swipeToDismiss={false} className="gap-0 p-0">
            <SheetTitle>Custom</SheetTitle>
            <div>Flush body</div>
          </SheetContent>
        </Sheet>
      )
    )
    const flushPanel = content()
    expect(flushPanel.className.split(" ")).not.toContain("pt-xs")
    const flushBody = flushPanel.querySelector<HTMLElement>('[data-slot="sheet-body"]')!
    expect(flushBody.className.split(" ")).not.toContain("-mx-xl")
    expect(flushBody.className.split(" ")).not.toContain("-my-sm")
    expect(flushBody.className.split(" ")).not.toContain("gap-lg")
  })
})
