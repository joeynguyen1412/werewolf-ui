// @vitest-environment jsdom
// The horizontal scroll region takes a tab stop only while its content overflows.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { Timeline, TimelineItem } from "@/registry/werewolf/ui/timeline"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
let resize: () => void = () => {}

beforeEach(() => {
  globalThis.ResizeObserver = class {
    constructor(callback: () => void) {
      resize = callback
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  host = document.createElement("div")
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

function size(node: HTMLElement, scrollWidth: number, clientWidth: number) {
  Object.defineProperty(node, "scrollWidth", { configurable: true, value: scrollWidth })
  Object.defineProperty(node, "clientWidth", { configurable: true, value: clientWidth })
}

describe("Timeline scroll region", () => {
  test("is focusable only while it overflows, and follows resizes", () => {
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => 900 })
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 300 })
    act(() => root.render(<Timeline orientation="horizontal"><TimelineItem title="A" /><TimelineItem title="B" /></Timeline>))
    const region = host.querySelector<HTMLElement>('[data-slot="timeline-scroll"]')!
    expect(region.getAttribute("tabindex")).toBe("0")
    size(region, 300, 300)
    act(() => resize())
    expect(region.hasAttribute("tabindex")).toBe(false)
    size(region, 600, 300)
    act(() => resize())
    expect(region.getAttribute("tabindex")).toBe("0")
    delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth
    delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth
  })

  test("fits without a tab stop", () => {
    act(() => root.render(<Timeline orientation="horizontal"><TimelineItem title="A" /></Timeline>))
    expect(host.querySelector('[data-slot="timeline-scroll"]')!.hasAttribute("tabindex")).toBe(false)
  })
})
