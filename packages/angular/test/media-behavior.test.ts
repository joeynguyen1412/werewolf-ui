import { describe, expect, test, vi } from "vitest"

import { Carousel, CarouselSlide } from "@/registry/werewolf/angular/ui/carousel"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/angular/ui/resizable-panels"
import { $, change, key, show } from "./helpers/act"

const slot = (name: string) => `[data-slot="${name}"]`
const all = <T extends HTMLElement = HTMLElement>(host: ParentNode, selector: string) => [...host.querySelectorAll<T>(selector)]
const pointer = (target: EventTarget, type: string, clientX: number, init: MouseEventInit = {}) =>
  target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, ...init }), { pointerId: 1 }))

describe("Carousel", () => {
  const photos = (attrs = "") =>
    show([Carousel, CarouselSlide], `<ww-carousel label="Photos" [(index)]="index" ${attrs}>@for (name of names; track name) {<ng-template wwCarouselSlide><button (click)="clicks = clicks + 1">{{ name }}</button></ng-template>}</ww-carousel>`, {
      names: ["One", "Two", "Three"],
      index: 0,
      clicks: 0,
      stop: false,
    })

  test("buttons, dots and keys move the slide, and a slide out of view takes no focus", () => {
    const { host, state, fixture, draw } = photos('(keydown)="stop ? $event.preventDefault() : null"')
    const root = $(host, slot("carousel"))
    const press = (name: string) => (key(root, name), draw(), state.index)
    $(host, slot("carousel-next")).click()
    draw()
    expect(state.index).toBe(1)
    expect(all(host, slot("carousel-item")).map((item) => item.hasAttribute("inert"))).toEqual([true, false, true])
    expect(press("End")).toBe(2)
    expect(press("ArrowRight")).toBe(0)
    all(host, slot("carousel-indicator"))[2].click()
    draw()
    expect(state.index).toBe(2)
    expect($(host, slot("carousel-track")).style.transform).toBe("translate3d(-200%, 0, 0)")
    change(fixture, { stop: true })
    expect(press("Home")).toBe(2)
    change(fixture, { names: ["One", "Two"], stop: false })
    expect(all(host, slot("carousel-indicator")).map((dot) => dot.getAttribute("aria-current"))).toEqual(["true", null])
  })

  test("a swipe moves one slide and does not press what is under it; a short one goes back", () => {
    const { host, state, draw } = photos('loop="false"')
    const viewport = $(host, slot("carousel-viewport"))
    const track = $(host, slot("carousel-track"))
    const drag = (to: number) => {
      pointer(viewport, "pointerdown", 200)
      pointer(viewport, "pointermove", to)
      const during = track.style.transform
      pointer(viewport, "pointerup", to)
      $(host, `${slot("carousel-item")}:not([inert]) button`).click()
      draw()
      return during
    }
    expect(drag(100)).toBe("translate3d(calc(0% + -100px), 0, 0)")
    expect([state.index, state.clicks]).toEqual([1, 0])
    expect(track.style.transform).toBe("translate3d(-100%, 0, 0)")
    drag(188)
    expect([state.index, state.clicks]).toEqual([1, 0])
    // Under the slop it is a press.
    drag(198)
    expect([state.index, state.clicks]).toEqual([1, 1])
    drag(300)
    expect(state.index).toBe(0)
    // Before the first slide the track gives way slowly.
    expect(drag(300)).toBe("translate3d(calc(0% + 35px), 0, 0)")
    expect(state.index).toBe(0)
  })
})

describe("ResizablePanels", () => {
  const imports = [ResizableHandle, ResizablePanel, ResizablePanelGroup]
  const app = () =>
    show(
      imports,
      `<div wwResizablePanelGroup (layout)="layouts.push($event)">
        @if (nav) {<div wwResizablePanel id="nav" defaultSize="20">Nav</div><div wwResizableHandle label="Resize nav"></div>}
        <div wwResizablePanel id="a" [defaultSize]="nav ? 30 : 40">A</div><div wwResizableHandle label="Resize" withHandle></div><div wwResizablePanel id="b">B</div>
      </div>`,
      { nav: false, layouts: [] as number[][] },
    )
  const grow = (host: ParentNode) => all(host, slot("resizable-panel")).map((panel) => Number(panel.style.flexGrow))

  test("arrow keys, Home and End move a handle within its limits and give the layout", () => {
    const { host, state, draw } = app()
    const handle = $(host, slot("resizable-handle"))
    const press = (name: string) => (key(handle, name), draw(), handle.getAttribute("aria-valuenow"))
    expect([handle.getAttribute("aria-controls"), handle.getAttribute("aria-valuenow")]).toEqual(["a", "40"])
    expect(press("ArrowRight")).toBe("45")
    expect(state.layouts.at(-1)).toEqual([45, 55])
    expect(press("Home")).toBe("10")
    expect(press("End")).toBe("90")
    expect(grow(host)).toEqual([90, 10])
    expect(press("ArrowDown")).toBe("90")
  })

  test("a drag follows the pointer and gives the layout once, when it ends", () => {
    const { host, state, draw } = app()
    const handle = $(host, slot("resizable-handle"))
    host.querySelector(slot("resizable-panel-group"))!.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100)
    pointer(handle, "pointerdown", 80)
    pointer(window, "pointermove", 100)
    draw()
    expect(grow(host)).toEqual([50, 50])
    expect(handle.dataset["dragging"]).toBe("true")
    expect(state.layouts).toEqual([])
    pointer(window, "pointerup", 100)
    draw()
    expect(state.layouts).toEqual([[50, 50]])
    expect(handle.dataset["dragging"]).toBeUndefined()
    pointer(window, "pointermove", 0)
    draw()
    expect(grow(host)).toEqual([50, 50])
  })

  test("a panel added in front takes its place, and each handle keeps to its own two", () => {
    const { host, fixture } = app()
    change(fixture, { nav: true })
    fixture.detectChanges()
    expect(grow(host)).toEqual([20, 30, 50])
    expect(all(host, slot("resizable-handle")).map((handle) => handle.getAttribute("aria-controls"))).toEqual(["nav", "a"])
  })

  test("a handle that is not between two panels says so", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    show(imports, '<div wwResizablePanelGroup><div wwResizablePanel>A</div><div wwResizableHandle label="Resize"></div></div>', {})
    expect(String(error.mock.calls[0])).toContain("between two ResizablePanels")
    error.mockRestore()
  })
})
