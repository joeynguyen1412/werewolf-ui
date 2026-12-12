// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { useControllableState } from "@/registry/werewolf/lib/behaviors-state"
import { CompositeFocusContext, useCompositeFocus, useInsideCompositeFocus } from "@/registry/werewolf/lib/behaviors-focus"
import { reorderOffset, reorderTarget, startPointerDrag, useReorder, useResize } from "@/registry/werewolf/lib/behaviors-pointer"
import { nextSelection, selectRange, useSelection } from "@/registry/werewolf/lib/behaviors-selection"
import { useDismiss, useHideOthers, usePopup, useScrollLock } from "@/registry/werewolf/lib/behaviors-popup"
import { keepInView, nearestScrollOffset, useElementSize } from "@/registry/werewolf/lib/behaviors-viewport"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/lib/indicator"
import { offsetForIndex, useVirtualList, virtualLayout, visibleRange } from "@/registry/werewolf/lib/behaviors-virtual"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  host = document.createElement("div")
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const key = (target: Element, name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init })
  act(() => void target.dispatchEvent(event))
  return event
}

function pointer(type: string, init: { clientX?: number; clientY?: number; button?: number } = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init }) as MouseEvent & { pointerId: number }
  Object.defineProperty(event, "pointerId", { value: 1 })
  return event
}

function box(top: number, height: number, left = 0, width = 100): DOMRect {
  return { top, height, bottom: top + height, left, width, right: left + width, x: left, y: top, toJSON: () => ({}) } as DOMRect
}

describe("useControllableState", () => {
  test("keeps its own state without a value and reports each change", () => {
    const changes: number[] = []
    let set!: (next: number | ((current: number) => number)) => void
    function Harness() {
      const [value, setValue] = useControllableState({ defaultValue: 1, onChange: (next: number) => changes.push(next) })
      set = setValue
      return <output>{value}</output>
    }
    act(() => root.render(<Harness />))
    act(() => set((current) => current + 1))
    expect(host.textContent).toBe("2")
    act(() => set(2))
    expect(changes).toEqual([2])
  })

  test("follows the value when controlled", () => {
    const changes: number[] = []
    let set!: (next: number) => void
    function Harness({ value }: { value: number }) {
      const [current, setValue] = useControllableState({ value, defaultValue: 0, onChange: (next: number) => changes.push(next) })
      set = setValue
      return <output>{current}</output>
    }
    act(() => root.render(<Harness value={5} />))
    act(() => set(6))
    expect(host.textContent).toBe("5")
    expect(changes).toEqual([6])
  })
})

describe("useCompositeFocus", () => {
  function Bar({ disabledSecond = false, dir }: { disabledSecond?: boolean; dir?: "rtl" }) {
    const ref = React.useRef<HTMLDivElement>(null)
    const { containerProps } = useCompositeFocus(ref, { dir })
    return (
      <div ref={ref} role="toolbar" {...containerProps}>
        <button>One</button>
        <button disabled={disabledSecond}>Two</button>
        <input aria-label="Search" />
        <button>Three</button>
      </div>
    )
  }
  const buttons = () => [...host.querySelectorAll("button")]

  test("one item takes the Tab stop and the arrows move between items in DOM order", () => {
    act(() => root.render(<Bar />))
    expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1, -1])
    buttons()[0].focus()
    key(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[1])
    expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0, -1])
    key(buttons()[1], "End")
    expect(document.activeElement).toBe(buttons()[2])
    key(buttons()[2], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
  })

  test("a text field keeps its arrow keys", () => {
    act(() => root.render(<Bar />))
    const field = host.querySelector("input")!
    field.focus()
    expect(key(field, "ArrowLeft").defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(field)
  })

  test("disabled items are skipped", () => {
    act(() => root.render(<Bar disabledSecond />))
    buttons()[0].focus()
    key(buttons()[0], "ArrowRight")
    expect(document.activeElement?.tagName).toBe("INPUT")
  })

  test("follows the writing direction", () => {
    act(() => root.render(<Bar dir="rtl" />))
    buttons()[1].focus()
    key(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
  })

  test("nested groups learn that a parent owns the keys", () => {
    function Child() {
      return <span>{String(useInsideCompositeFocus())}</span>
    }
    act(() => root.render(<><Child /><CompositeFocusContext.Provider value><Child /></CompositeFocusContext.Provider></>))
    expect(host.textContent).toBe("falsetrue")
  })
})

describe("pointer reorder", () => {
  test("reorderTarget counts the middles the dragged item passed", () => {
    const centers = [10, 30, 50, 70]
    expect(reorderTarget(centers, 0, 10)).toBe(0)
    expect(reorderTarget(centers, 0, 30)).toBe(1)
    expect(reorderTarget(centers, 0, 69)).toBe(2)
    expect(reorderTarget(centers, 3, 29)).toBe(1)
    expect(reorderTarget(centers, 3, 5)).toBe(0)
  })

  test("reorderOffset moves the dragged item with the pointer and slides the ones it passed", () => {
    const down = { from: 0, to: 2, delta: 45 }
    expect([0, 1, 2, 3].map((index) => reorderOffset(down, index, 20))).toEqual([45, -20, -20, 0])
    const up = { from: 3, to: 1, delta: -45 }
    expect([0, 1, 2, 3].map((index) => reorderOffset(up, index, 20))).toEqual([0, 20, 20, -45])
    expect(reorderOffset(null, 1, 20)).toBe(0)
  })

  test("useReorder measures, follows the pointer and reports the drop", () => {
    const ends: { from: number; to: number; canceled: boolean }[] = []
    const starts: number[] = []
    function List() {
      const items = React.useRef<HTMLLIElement[]>([])
      const reorder = useReorder({
        count: 3,
        getElement: (index) => items.current[index],
        onStart: (from) => starts.push(from),
        onEnd: (result) => ends.push(result),
      })
      return (
        <ul data-dragging={reorder.drag ? reorder.drag.to : undefined}>
          {[0, 1, 2].map((index) => (
            <li
              key={index}
              ref={(element) => {
                if (element) {
                  items.current[index] = element
                  element.getBoundingClientRect = () => box(index * 24, 20)
                }
              }}
              data-offset={reorder.offsetFor(index)}
              onPointerDown={(event) => reorder.onPointerDown(index, event)}
            />
          ))}
        </ul>
      )
    }
    act(() => root.render(<List />))
    const rows = [...host.querySelectorAll("li")]
    act(() => void rows[0].dispatchEvent(pointer("pointerdown", { clientY: 10 })))
    expect(starts).toEqual([0])
    act(() => void rows[0].dispatchEvent(pointer("pointermove", { clientY: 40 })))
    expect(host.querySelector("ul")!.getAttribute("data-dragging")).toBe("1")
    expect(rows.map((row) => row.getAttribute("data-offset"))).toEqual(["30", "-24", "0"])
    act(() => void rows[0].dispatchEvent(pointer("pointerup", { clientY: 60 })))
    expect(ends).toEqual([{ from: 0, to: 2, canceled: false }])
    expect(host.querySelector("ul")!.hasAttribute("data-dragging")).toBe(false)

    act(() => void rows[2].dispatchEvent(pointer("pointerdown", { clientY: 58 })))
    act(() => void rows[2].dispatchEvent(pointer("pointercancel", { clientY: 0 })))
    expect(ends[1]).toEqual({ from: 2, to: 2, canceled: true })
  })

  test("startPointerDrag stops listening once the pointer lifts", () => {
    const target = document.createElement("div")
    const moves: number[] = []
    startPointerDrag({ currentTarget: target, pointerId: 1, clientX: 5, clientY: 0 }, { onMove: (delta) => moves.push(delta.x) })
    target.dispatchEvent(pointer("pointermove", { clientX: 15 }))
    target.dispatchEvent(pointer("pointerup", { clientX: 15 }))
    target.dispatchEvent(pointer("pointermove", { clientX: 30 }))
    expect(moves).toEqual([10])
  })
})

describe("useResize", () => {
  function Handle({ onChange, onCommit }: { onChange: (value: number) => void; onCommit: () => void }) {
    const [value, setValue] = React.useState(50)
    const resize = useResize({
      value,
      min: 20,
      max: 80,
      step: 5,
      largeStep: 20,
      getUnitsPerPixel: () => 0.5,
      onChange: (next) => {
        setValue(next)
        onChange(next)
      },
      onCommit,
    })
    return <div role="separator" tabIndex={0} aria-valuenow={value} data-dragging={resize.dragging || undefined} onKeyDown={resize.onKeyDown} onPointerDown={resize.onPointerDown} />
  }

  test("keys step, jump to the limits and commit", () => {
    const changes: number[] = []
    const commit = vi.fn()
    act(() => root.render(<Handle onChange={(value) => changes.push(value)} onCommit={commit} />))
    const handle = host.querySelector('[role="separator"]')!
    key(handle, "ArrowRight")
    key(handle, "PageDown")
    key(handle, "End")
    key(handle, "Home")
    expect(changes).toEqual([55, 35, 80, 20])
    expect(commit).toHaveBeenCalledTimes(4)
    expect(key(handle, "Enter").defaultPrevented).toBe(false)
  })

  test("a drag moves by the distance dragged, clamped, and commits once", () => {
    const changes: number[] = []
    const commit = vi.fn()
    act(() => root.render(<Handle onChange={(value) => changes.push(value)} onCommit={commit} />))
    const handle = host.querySelector('[role="separator"]')!
    act(() => void handle.dispatchEvent(pointer("pointerdown", { clientX: 100 })))
    expect(handle.hasAttribute("data-dragging")).toBe(true)
    act(() => void handle.dispatchEvent(pointer("pointermove", { clientX: 120 })))
    act(() => void handle.dispatchEvent(pointer("pointermove", { clientX: 400 })))
    act(() => void handle.dispatchEvent(pointer("pointerup", { clientX: 400 })))
    expect(changes).toEqual([60, 80])
    expect(commit).toHaveBeenCalledTimes(1)
    expect(handle.hasAttribute("data-dragging")).toBe(false)
  })
})

describe("selection", () => {
  const items = ["a", "b", "c", "d", "e"]

  test("selectRange covers both ends in item order", () => {
    expect(selectRange(items, "b", "d")).toEqual(["b", "c", "d"])
    expect(selectRange(items, "d", "b")).toEqual(["b", "c", "d"])
    expect(selectRange(items, null, "c")).toEqual(["c"])
    expect(selectRange(items, "a", "z")).toEqual([])
  })

  test("nextSelection: single replaces, multiple toggles, Shift selects a range, Cmd adds it", () => {
    expect(nextSelection(["a"], "b", { mode: "single", items, anchor: null })).toEqual(["b"])
    expect(nextSelection(["a"], "a", { mode: "single", items, anchor: null })).toEqual([])
    expect(nextSelection(["a"], "a", { mode: "single", items, anchor: null, required: true })).toEqual(["a"])
    expect(nextSelection(["c"], "a", { mode: "multiple", items, anchor: null })).toEqual(["a", "c"])
    expect(nextSelection(["a", "c"], "a", { mode: "multiple", items, anchor: null })).toEqual(["c"])
    expect(nextSelection(["a"], "c", { mode: "multiple", items, anchor: "a", modifiers: { shiftKey: true } })).toEqual(["a", "b", "c"])
    expect(nextSelection(["e"], "c", { mode: "multiple", items, anchor: "a", modifiers: { shiftKey: true, metaKey: true } })).toEqual(["a", "b", "c", "e"])
    expect(nextSelection(["a"], "c", { mode: "none", items, anchor: null })).toEqual(["a"])
  })

  test("useSelection keeps an anchor, skips disabled items and selects all", () => {
    const changes: string[][] = []
    let api!: ReturnType<typeof useSelection>
    function Harness() {
      api = useSelection({ mode: "multiple", items, isDisabled: (value) => value === "c", onValueChange: (value) => changes.push(value) })
      return <output>{api.selected.join(",")}</output>
    }
    act(() => root.render(<Harness />))
    act(() => api.press("b"))
    act(() => api.press("e", { shiftKey: true }))
    expect(host.textContent).toBe("b,d,e")
    act(() => api.press("c"))
    expect(host.textContent).toBe("b,d,e")
    act(() => api.extendTo("a"))
    expect(host.textContent).toBe("a,b")
    act(() => api.selectAll())
    expect(host.textContent).toBe("a,b,d,e")
    act(() => api.clear())
    expect(host.textContent).toBe("")
    expect(changes).toEqual([["b"], ["b", "d", "e"], ["a", "b"], ["a", "b", "d", "e"], []])
    expect(api.isSelected("a")).toBe(false)
  })
})

describe("popup", () => {
  test("useDismiss reports Escape and presses outside, not presses inside", () => {
    const reasons: string[] = []
    function Layer() {
      const ref = React.useRef<HTMLDivElement>(null)
      useDismiss({ enabled: true, inside: [ref], onDismiss: (reason) => reasons.push(reason) })
      return <div ref={ref}><button>Inside</button></div>
    }
    act(() => root.render(<><Layer /><button>Outside</button></>))
    const [inside, outside] = [...host.querySelectorAll("button")]
    act(() => void inside.dispatchEvent(pointer("pointerdown")))
    act(() => void outside.dispatchEvent(pointer("pointerdown")))
    key(inside, "Escape")
    expect(reasons).toEqual(["outside", "escape"])
  })

  test("usePopup wires the trigger, toggles and returns focus on Escape", () => {
    const changes: boolean[] = []
    function Menu() {
      const popup = usePopup({ role: "menu", onOpenChange: (open) => changes.push(open) })
      return (
        <>
          <button {...popup.getTriggerProps()}>Open</button>
          {popup.open && <div {...popup.getPopupProps()}><button>Item</button></div>}
        </>
      )
    }
    act(() => root.render(<Menu />))
    const trigger = host.querySelector("button")!
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu")
    act(() => trigger.click())
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    const popup = document.getElementById(trigger.getAttribute("aria-controls")!)!
    const item = popup.querySelector("button")!
    item.focus()
    key(item, "Escape")
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(document.activeElement).toBe(trigger)
    act(() => trigger.click())
    act(() => trigger.click())
    expect(changes).toEqual([true, false, true, false])
  })

  const hiddenFromTree = (element: Element | null) =>
    !!element && (element.hasAttribute("inert") || element.getAttribute("aria-hidden") === "true")

  test("useHideOthers hides sibling subtrees and restores the previous attributes", () => {
    function Layer({ enabled }: { enabled: boolean }) {
      const ref = React.useRef<HTMLDivElement>(null)
      useHideOthers({ enabled, inside: [ref] })
      return <div ref={ref} data-layer="">Menu</div>
    }
    act(() =>
      root.render(
        <>
          <div data-page="">Page</div>
          <div data-already="" aria-hidden="true">Already</div>
          <div data-shown="" aria-hidden="false">Shown</div>
          <Layer enabled />
        </>
      )
    )
    const page = host.querySelector("[data-page]")!
    const already = host.querySelector("[data-already]")!
    const shown = host.querySelector("[data-shown]")!
    const layer = host.querySelector("[data-layer]")!
    expect(hiddenFromTree(page)).toBe(true)
    expect(hiddenFromTree(layer)).toBe(false)
    expect(already.getAttribute("aria-hidden")).toBe("true")
    expect(already.hasAttribute("inert")).toBe(false)
    expect(hiddenFromTree(shown)).toBe(true)
    act(() =>
      root.render(
        <>
          <div data-page="">Page</div>
          <div data-already="" aria-hidden="true">Already</div>
          <div data-shown="" aria-hidden="false">Shown</div>
          <Layer enabled={false} />
        </>
      )
    )
    expect(page.hasAttribute("inert")).toBe(false)
    expect(page.getAttribute("aria-hidden")).toBe(null)
    expect(already.getAttribute("aria-hidden")).toBe("true")
    expect(shown.getAttribute("aria-hidden")).toBe("false")
    expect(shown.hasAttribute("inert")).toBe(false)
  })

  test("useHideOthers does not reveal a subtree another still-open layer hid", () => {
    function Layer({ name, enabled }: { name: string; enabled: boolean }) {
      const ref = React.useRef<HTMLDivElement>(null)
      useHideOthers({ enabled, inside: [ref] })
      return <div ref={ref} data-layer={name}>{name}</div>
    }
    function Stack({ hideFirst, hideSecond }: { hideFirst: boolean; hideSecond: boolean }) {
      return (
        <>
          <div data-page="">Page</div>
          {hideFirst && <Layer name="first" enabled={hideFirst} />}
          {hideSecond && <Layer name="second" enabled={hideSecond} />}
        </>
      )
    }
    act(() => root.render(<Stack hideFirst hideSecond={false} />))
    const page = host.querySelector("[data-page]")!
    expect(hiddenFromTree(page)).toBe(true)
    act(() => root.render(<Stack hideFirst hideSecond />))
    expect(hiddenFromTree(page)).toBe(true)
    expect(hiddenFromTree(host.querySelector("[data-layer=\"first\"]"))).toBe(true)
    expect(hiddenFromTree(host.querySelector("[data-layer=\"second\"]"))).toBe(false)
    act(() => root.render(<Stack hideFirst={false} hideSecond />))
    expect(hiddenFromTree(page)).toBe(true)
    expect(host.querySelector("[data-layer=\"first\"]")).toBeNull()
    expect(hiddenFromTree(host.querySelector("[data-layer=\"second\"]"))).toBe(false)
    act(() => root.render(<Stack hideFirst={false} hideSecond={false} />))
    expect(hiddenFromTree(page)).toBe(false)
  })

  test("useScrollLock locks page scroll on html without changing body overflow (preserving sticky headers) and restores previous inline styles after the last lock", () => {
    const html = document.documentElement
    const body = document.body
    body.style.overflow = "auto"
    body.style.paddingRight = "10px"
    html.style.overflow = ""
    const inner = vi.spyOn(window, "innerWidth", "get").mockReturnValue(1024)
    const previous = Object.getOwnPropertyDescriptor(html, "clientWidth")
    Object.defineProperty(html, "clientWidth", { configurable: true, get: () => 1008 })

    function Locks({ first, second }: { first: boolean; second: boolean }) {
      useScrollLock(first)
      useScrollLock(second)
      return null
    }
    try {
      act(() => root.render(<Locks first second={false} />))
      expect(html.style.overflow).toBe("hidden")
      expect(body.style.overflow).toBe("auto")
      // 10px existing padding plus a 16px scrollbar.
      expect(body.style.paddingRight).toBe("26px")
      act(() => root.render(<Locks first second />))
      expect(html.style.overflow).toBe("hidden")
      expect(body.style.overflow).toBe("auto")
      expect(body.style.paddingRight).toBe("26px")
      act(() => root.render(<Locks first={false} second />))
      expect(html.style.overflow).toBe("hidden")
      expect(body.style.overflow).toBe("auto")
      expect(body.style.paddingRight).toBe("26px")
      act(() => root.render(<Locks first={false} second={false} />))
      expect(body.style.overflow).toBe("auto")
      expect(body.style.paddingRight).toBe("10px")
      expect(html.style.overflow).toBe("")
    } finally {
      inner.mockRestore()
      if (previous) Object.defineProperty(html, "clientWidth", previous)
      else delete (html as { clientWidth?: number }).clientWidth
      body.style.overflow = ""
      body.style.paddingRight = ""
      html.style.overflow = ""
    }
  })

})

describe("viewport", () => {
  test("nearestScrollOffset moves only as far as needed", () => {
    expect(nearestScrollOffset(100, 200, 150, 180)).toBe(100)
    expect(nearestScrollOffset(100, 200, 50, 80)).toBe(50)
    expect(nearestScrollOffset(100, 200, 290, 320)).toBe(120)
    expect(nearestScrollOffset(100, 200, 50, 80, 8)).toBe(42)
  })

  test("keepInView scrolls the container, not the page", () => {
    const container = document.createElement("div")
    const item = document.createElement("div")
    container.append(item)
    Object.defineProperty(container, "clientHeight", { value: 100 })
    Object.defineProperty(container, "clientWidth", { value: 100 })
    container.getBoundingClientRect = () => box(0, 100)
    item.getBoundingClientRect = () => box(150, 20, 0, 50)
    keepInView(container, item)
    expect(container.scrollTop).toBe(70)
    keepInView(null, item)
  })

  test("useElementSize reads the element's box", () => {
    function Sized() {
      const ref = React.useRef<HTMLDivElement>(null)
      const size = useElementSize(ref)
      return <div ref={(element) => {
        ref.current = element
        if (element) element.getBoundingClientRect = () => box(0, 40, 0, 120)
      }}>{size ? `${size.width}x${size.height}` : "none"}</div>
    }
    act(() => root.render(<Sized />))
    expect(host.textContent).toBe("120x40")
  })
})

describe("virtual list", () => {
  test("virtualLayout adds sizes, gaps and padding", () => {
    const layout = virtualLayout(3, (index) => [10, 20, 30][index], { gap: 4, paddingStart: 2, paddingEnd: 6 })
    expect(layout.starts).toEqual([2, 16, 40])
    expect(layout.total).toBe(76)
  })

  test("visibleRange finds the rows in the window, with overscan", () => {
    const layout = virtualLayout(100, () => 10)
    expect(visibleRange(layout, 0, 30)).toEqual({ start: 0, end: 2 })
    expect(visibleRange(layout, 105, 30)).toEqual({ start: 10, end: 13 })
    expect(visibleRange(layout, 105, 30, 2)).toEqual({ start: 8, end: 15 })
    expect(visibleRange(layout, 5000, 30)).toEqual({ start: 99, end: 99 })
    expect(visibleRange(virtualLayout(0, () => 10), 0, 30)).toBeNull()
  })

  test("offsetForIndex aligns an item and stays inside the content", () => {
    const layout = virtualLayout(100, () => 10)
    expect(offsetForIndex(layout, 50, { offset: 0, viewport: 100, align: "start" })).toBe(500)
    expect(offsetForIndex(layout, 50, { offset: 0, viewport: 100, align: "end" })).toBe(410)
    expect(offsetForIndex(layout, 50, { offset: 0, viewport: 100, align: "center" })).toBe(455)
    expect(offsetForIndex(layout, 5, { offset: 0, viewport: 100 })).toBe(0)
    expect(offsetForIndex(layout, 99, { offset: 0, viewport: 100, align: "start" })).toBe(900)
  })

  test("useVirtualList mounts only the rows in view and follows the scroll", () => {
    function List() {
      const scroller = React.useRef<HTMLDivElement>(null)
      const list = useVirtualList({
        count: 1000,
        estimateSize: () => 20,
        overscan: 1,
        getScrollElement: () => scroller.current,
        initialRect: { width: 200, height: 100 },
      })
      return (
        <div ref={scroller} data-total={list.totalSize}>
          {list.virtualItems.map((item) => (
            <div key={item.key} data-index={item.index} data-start={item.start} />
          ))}
        </div>
      )
    }
    act(() => root.render(<List />))
    const scroller = host.firstElementChild as HTMLDivElement
    expect(scroller.getAttribute("data-total")).toBe("20000")
    const indexes = () => [...scroller.querySelectorAll("[data-index]")].map((row) => Number(row.getAttribute("data-index")))
    expect(indexes()).toEqual([0, 1, 2, 3, 4, 5])
    act(() => {
      scroller.scrollTop = 400
      scroller.dispatchEvent(new Event("scroll"))
    })
    expect(indexes()).toEqual([19, 20, 21, 22, 23, 24, 25])
  })

  test("measured rows replace the estimate", () => {
    function List() {
      const scroller = React.useRef<HTMLDivElement>(null)
      const list = useVirtualList({
        count: 10,
        estimateSize: () => 20,
        overscan: 0,
        getScrollElement: () => scroller.current,
        initialRect: { width: 200, height: 100 },
      })
      return (
        <div ref={scroller} data-total={list.totalSize}>
          {list.virtualItems.map((item) => (
            <div
              key={item.key}
              data-index={item.index}
              ref={(element) => {
                if (element) element.getBoundingClientRect = () => box(0, item.index === 0 ? 50 : 20)
                list.measureElement(element)
              }}
            />
          ))}
        </div>
      )
    }
    act(() => root.render(<List />))
    expect(host.firstElementChild!.getAttribute("data-total")).toBe("230")
  })
})

describe("useIndicatorBox", () => {
  // jsdom has no layout: give every item a 60px by 20px box, side by side, 8px down from the top of the container.
  const LAYOUT = ["offsetLeft", "offsetTop", "offsetWidth", "offsetHeight", "offsetParent"] as const
  const original = LAYOUT.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
  const isItem = (el: HTMLElement) => el.dataset.item !== undefined && !el.hidden
  const indexOf = (el: HTMLElement) => [...(el.parentElement?.querySelectorAll(":scope > [data-item]") ?? [])].indexOf(el)
  const layout: Record<(typeof LAYOUT)[number], (el: HTMLElement) => unknown> = {
    offsetLeft: (el) => (isItem(el) ? indexOf(el) * 60 : 0),
    offsetTop: (el) => (isItem(el) ? 8 : 0),
    offsetWidth: (el) => (isItem(el) ? 60 : 0),
    offsetHeight: (el) => (isItem(el) ? 20 : 0),
    offsetParent: (el) => el.parentElement,
  }
  beforeEach(() => {
    for (const name of LAYOUT)
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get(this: HTMLElement) { return layout[name](this) } })
  })
  afterEach(() => {
    for (const [name, descriptor] of original) if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
  })

  let seen: { box: ReturnType<typeof useIndicatorBox>["box"]; slide: boolean }[] = []
  function Nav({ current, hidden }: { current: number | null; hidden?: number }) {
    const ref = React.useRef<HTMLDivElement>(null)
    const result = useIndicatorBox(ref, { selected: '[aria-current="page"]', items: "[data-item]" })
    seen.push(result)
    return (
      <div ref={ref}>
        {[0, 1, 2].map((index) => (
          <a key={index} data-item="" hidden={index === hidden} aria-current={index === current ? "page" : undefined}>
            {index}
          </a>
        ))}
      </div>
    )
  }
  const last = () => seen[seen.length - 1]

  test("measures the marked item and places the first box without a slide", () => {
    seen = []
    act(() => root.render(<Nav current={1} />))
    expect(last().box).toEqual({ x: 60, y: 8, width: 60, height: 20 })
    expect(last().slide).toBe(false)
  })

  test("follows the mark to another item and slides there", async () => {
    seen = []
    act(() => root.render(<Nav current={0} />))
    await act(async () => root.render(<Nav current={2} />))
    expect(last().box).toEqual({ x: 120, y: 8, width: 60, height: 20 })
    expect(last().slide).toBe(true)
  })

  test("stays on the same item without a slide when only the layout moves it", async () => {
    seen = []
    const widths = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetLeft")!
    act(() => root.render(<Nav current={1} />))
    Object.defineProperty(HTMLElement.prototype, "offsetLeft", { configurable: true, get(this: HTMLElement) { return isItem(this) ? indexOf(this) * 60 + 30 : 0 } })
    await act(async () => host.querySelector("[data-item]")!.setAttribute("title", "moved"))
    expect(last().box).toEqual({ x: 90, y: 8, width: 60, height: 20 })
    expect(last().slide).toBe(false)
    Object.defineProperty(HTMLElement.prototype, "offsetLeft", widths)
  })

  test("has no box while nothing is marked or the marked item is not drawn", async () => {
    seen = []
    act(() => root.render(<Nav current={null} />))
    expect(last().box).toBeNull()
    await act(async () => root.render(<Nav current={1} hidden={1} />))
    expect(last().box).toBeNull()
  })

  test("indicatorStyle follows one axis or both, and holds still until it may slide", () => {
    const box = { x: 60, y: 8, width: 60, height: 20 }
    expect(indicatorStyle(box, false, "x")).toEqual({ translate: "60px 0px", width: 60, height: undefined, transition: "none" })
    expect(indicatorStyle(box, true, "y")).toEqual({ translate: "0px 8px", width: undefined, height: 20, transition: undefined })
    expect(indicatorStyle(box, true, "both")).toEqual({ translate: "60px 8px", width: 60, height: 20, transition: undefined })
  })
})
