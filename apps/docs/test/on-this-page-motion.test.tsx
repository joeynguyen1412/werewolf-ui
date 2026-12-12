// @vitest-environment jsdom
// The head of the "On this page" rail: an anchor jump eases it over the motion tokens, a scroll moves it in the same frame.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { easing, useTween } from "@/components/on-this-page"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("easing", () => {
  test("follows a cubic-bezier token and falls back to an ease-out", () => {
    const linear = easing("cubic-bezier(0, 0, 1, 1)")
    expect(linear(0.25)).toBeCloseTo(0.25, 2)
    const standard = easing("cubic-bezier(0.2, 0, 0, 1)")
    expect(standard(0)).toBeCloseTo(0, 3)
    expect(standard(1)).toBeCloseTo(1, 3)
    expect(standard(0.5)).toBeGreaterThan(0.5)
    expect(easing("")(0.5)).toBeCloseTo(0.875, 3)
  })
})

describe("useTween", () => {
  let container: HTMLDivElement
  let root: Root
  let now = 0
  let frames: FrameRequestCallback[] = []
  const seen: number[] = []
  const Probe = ({ target }: { target: number }) => {
    seen.push(useTween(target))
    return null
  }
  const render = (target: number) => act(() => root.render(<Probe target={target} />))
  const frame = (ms: number) =>
    act(() => {
      now += ms
      const due = frames
      frames = []
      for (const callback of due) callback(now)
    })

  beforeEach(() => {
    now = 1000
    frames = []
    seen.length = 0
    vi.spyOn(performance, "now").mockImplementation(() => now)
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback))
    vi.stubGlobal("cancelAnimationFrame", () => {})
    document.documentElement.style.setProperty("--duration-medium", "200ms")
    document.documentElement.style.setProperty("--ease-standard", "cubic-bezier(0, 0, 1, 1)")
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    document.documentElement.style.removeProperty("--duration-medium")
    document.documentElement.style.removeProperty("--ease-standard")
  })

  test("a jump eases over duration-medium on the standard curve", async () => {
    render(0)
    now += 1000
    render(100)
    expect(seen.at(-1)).toBe(0)
    await frame(100)
    expect(seen.at(-1)).toBeCloseTo(50, 0)
    await frame(100)
    expect(seen.at(-1)).toBe(100)
  })

  test("targets that change at scroll pace are followed in the same frame", async () => {
    render(0)
    now += 1000
    render(10)
    now += 16
    render(20)
    expect(seen.at(-1)).toBe(20)
    now += 16
    render(30)
    expect(seen.at(-1)).toBe(30)
  })
})
