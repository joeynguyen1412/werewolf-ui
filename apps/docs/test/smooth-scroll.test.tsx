// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"

const lenis = vi.hoisted(() => ({ created: 0, destroyed: 0 }))
const scrolled = vi.hoisted(() => ({ fn: null as (() => void) | null }))
vi.mock("lenis", () => ({
  default: class {
    constructor() {
      lenis.created++
    }
    raf() {}
    on(event: string, fn: () => void) {
      if (event === "scroll") scrolled.fn = fn
    }
    destroy() {
      lenis.destroyed++
    }
  },
}))

import { SMOOTH_SCROLL_EVENT, SmoothScroll } from "@/components/home/smooth-scroll"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

afterEach(() => {
  lenis.created = 0
  lenis.destroyed = 0
  scrolled.fn = null
})

test("smooth scrolling follows prefers-reduced-motion as it changes, and lets go on unmount", async () => {
  const listeners = new Set<() => void>()
  const query = {
    matches: false,
    addEventListener: vi.fn((_: string, fn: () => void) => listeners.add(fn)),
    removeEventListener: vi.fn((_: string, fn: () => void) => listeners.delete(fn)),
  }
  window.matchMedia = (() => query) as unknown as typeof window.matchMedia
  const change = (matches: boolean) => {
    query.matches = matches
    for (const fn of listeners) fn()
  }

  const container = document.createElement("div")
  const root = createRoot(container)
  await act(async () => root.render(<SmoothScroll />))
  expect(lenis).toEqual({ created: 1, destroyed: 0 })

  // Reduced motion turned on mid-visit: the easing stops at once.
  await act(async () => change(true))
  expect(lenis).toEqual({ created: 1, destroyed: 1 })
  // And off again: it comes back, once.
  await act(async () => change(false))
  await act(async () => change(false))
  expect(lenis).toEqual({ created: 2, destroyed: 1 })

  await act(async () => root.unmount())
  expect(lenis).toEqual({ created: 2, destroyed: 2 })
  expect(listeners.size).toBe(0)
})

test("under reduced motion from the start, nothing is created", async () => {
  window.matchMedia = (() => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  const root = createRoot(document.createElement("div"))
  await act(async () => root.render(<SmoothScroll />))
  expect(lenis.created).toBe(0)
  await act(async () => root.unmount())
})

test("each smooth scroll is announced on window at once, so the scene draws in the same frame", async () => {
  window.matchMedia = (() => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  const root = createRoot(document.createElement("div"))
  await act(async () => root.render(<SmoothScroll />))
  const heard = vi.fn()
  window.addEventListener(SMOOTH_SCROLL_EVENT, heard)
  scrolled.fn!()
  expect(heard).toHaveBeenCalledTimes(1)
  window.removeEventListener(SMOOTH_SCROLL_EVENT, heard)
  await act(async () => root.unmount())
})
