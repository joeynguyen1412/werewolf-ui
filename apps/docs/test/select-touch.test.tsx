// @vitest-environment jsdom
// A finger outside an open Select list: its click comes after it lifts and must still find the page blocked, so the
// list closes at the click (or on pointercancel / 400ms after pointerup) and not at pointerdown.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.releasePointerCapture ??= () => {}
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

beforeEach(() => {
  vi.useFakeTimers()
  container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.useRealTimers()
})

const changes: boolean[] = []
const openSelect = async () => {
  changes.length = 0
  await act(async () =>
    root.render(
      <Select defaultOpen onOpenChange={(value) => changes.push(value)}>
        <SelectTrigger aria-label="Role">
          <SelectValue placeholder="Choose" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="viewer">Viewer</SelectItem>
          <SelectItem value="editor">Editor</SelectItem>
        </SelectContent>
      </Select>,
    ),
  )
  await act(async () => vi.advanceTimersByTime(10))
}

const send = (type: string, pointerType = "touch") =>
  act(async () => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true })
    Object.defineProperty(event, "pointerType", { value: pointerType })
    document.documentElement.dispatchEvent(event)
  })

describe("a finger outside an open Select list", () => {
  test("a tap closes it at the click, with the page blocked until then", async () => {
    await openSelect()
    expect(document.body.style.pointerEvents).toBe("none")
    await send("pointerdown")
    await send("pointerup")
    expect([changes, document.body.style.pointerEvents]).toEqual([[], "none"])
    await send("click")
    expect([changes, document.body.style.pointerEvents]).toEqual([[false], ""])
    await act(async () => vi.advanceTimersByTime(1000))
    expect(changes).toEqual([false])
  })

  test("a long press keeps the page blocked while held, then closes at click or 400ms after release", async () => {
    await openSelect()
    await send("pointerdown")
    await act(async () => vi.advanceTimersByTime(900))
    expect([changes, document.body.style.pointerEvents]).toEqual([[], "none"])
    await send("pointerup")
    expect([changes, document.body.style.pointerEvents]).toEqual([[], "none"])
    await act(async () => vi.advanceTimersByTime(400))
    expect([changes, document.body.style.pointerEvents]).toEqual([[false], ""])
  })

  test("a swipe the browser takes (pointercancel) closes it", async () => {
    await openSelect()
    await send("pointerdown")
    await send("pointercancel")
    expect([changes, document.body.style.pointerEvents]).toEqual([[false], ""])
  })

  test("a mouse press outside closes it at once, as before", async () => {
    await openSelect()
    await send("pointerdown", "mouse")
    expect([changes, document.body.style.pointerEvents]).toEqual([[false], ""])
  })
})
