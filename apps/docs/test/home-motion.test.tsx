// @vitest-environment jsdom
import { act } from "react"
import { preload } from "react-dom"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ProEffects } from "@/components/home/zone-effects"
import { ProEffectsPreload } from "@/components/home/zone-effects-preload"
import { Reveal } from "@/components/home/reveal"
import { Hero } from "@/components/home/hero"
import { homeCopy } from "@/lib/docs/home"
import { PauseOffscreen } from "@/components/home/pause-offscreen"
import { DashboardBeforeScreen } from "@/components/home/dashboard/before"
import { PRO_MOTION_JS } from "@/lib/site-zone"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-dom")>()
  return { ...actual, preload: vi.fn(actual.preload) }
})

let observed: ((entries: { isIntersecting: boolean }[]) => void) | null = null
class FakeObserver {
  constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
    observed = cb
  }
  observe() {}
  disconnect() {}
}

describe("home motion", () => {
  let container: HTMLDivElement
  let root: Root
  let reduce = false

  beforeEach(() => {
    reduce = false
    window.matchMedia = ((query: string) => ({
      matches: query.includes("reduce") ? reduce : false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await act(async () => root.unmount())
    container.remove()
    document.head.querySelectorAll('[data-slot="pro-effects"]').forEach((el) => el.remove())
  })

  test("the effects stylesheet loads only with the zone, and leaves with the page", async () => {
    await act(async () => root.render(<ProEffects enabled={false} />))
    expect(document.head.querySelector('[data-slot="pro-effects"]')).toBeNull()
    await act(async () => root.render(<ProEffects enabled />))
    const link = document.head.querySelector<HTMLLinkElement>('link[data-slot="pro-effects"]')!
    expect(link.getAttribute("href")).toBe("/pro/effects.css")
    expect(link.rel).toBe("stylesheet")
    await act(async () => root.render(null))
    expect(document.head.querySelector('[data-slot="pro-effects"]')).toBeNull()
  })

  test("the layout loads the stylesheet without the spotlight; the homepage adds only the spotlight", async () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes("pointer: fine"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    await act(async () => root.render(<ProEffects enabled stylesheet={false} />))
    expect(document.head.querySelector('[data-slot="pro-effects"]')).toBeNull()
    await act(async () => root.render(<ProEffects key="layout" enabled spotlight={false} />))
    expect(document.head.querySelectorAll('link[data-slot="pro-effects"]')).toHaveLength(1)
  })

  test("content below the fold waits, then shows when it scrolls in", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect)
    await act(async () => root.render(<Reveal>below</Reveal>))
    const el = container.querySelector("[data-reveal]")!
    expect(el.getAttribute("data-reveal")).toBe("waiting")
    await act(async () => observed!([{ isIntersecting: true }]))
    expect(el.getAttribute("data-reveal")).toBe("shown")
  })

  test("content in view and reduced motion never hide", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 10 } as DOMRect)
    await act(async () => root.render(<Reveal>above</Reveal>))
    expect(container.querySelector("[data-reveal]")!.getAttribute("data-reveal")).toBe("static")
    vi.restoreAllMocks()
    reduce = true
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect)
    await act(async () => root.render(<Reveal key="b">below</Reveal>))
    expect(container.querySelector("[data-reveal]")!.getAttribute("data-reveal")).toBe("static")
  })

  test("the effects stylesheet preload is a hidden download hint, only with the zone", () => {
    vi.mocked(preload).mockClear()
    expect(renderToStaticMarkup(<ProEffectsPreload enabled={false} />)).toBe("")
    expect(preload).not.toHaveBeenCalled()
    const markup = renderToStaticMarkup(<ProEffectsPreload enabled />)
    expect(preload).toHaveBeenCalledWith("/pro/effects.css", { as: "style" })
    expect(markup.replace(/<link [^>]*rel="preload"[^>]*\/>/g, "")).toBe("")
  })

  test("looping effects pause while their host is off screen, and resume when it comes in", async () => {
    await act(async () =>
      root.render(
        <div data-pause-offscreen="" data-slot="fixture">
          <PauseOffscreen />
          on
        </div>,
      ),
    )
    const host = container.querySelector('[data-slot="fixture"]')!
    expect(host.hasAttribute("data-offscreen")).toBe(true)
    await act(async () => observed!([{ isIntersecting: true }]))
    expect(host.hasAttribute("data-offscreen")).toBe(false)
    await act(async () => observed!([{ isIntersecting: false }]))
    expect(host.hasAttribute("data-offscreen")).toBe(true)
  })

  test("the before screen stays unmounted until ready, then renders the static snapshot", async () => {
    await act(async () => root.render(<DashboardBeforeScreen title="Before" ready={false} />))
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector("iframe")).toBeNull()
    await act(async () => root.render(<DashboardBeforeScreen title="Before" ready />))
    const img = container.querySelector("img")
    expect(img).not.toBeNull()
    expect(img!.getAttribute("alt")).toBe("Before")
    expect(container.querySelector("iframe")).toBeNull()
  })

  test("Pro motion is a zone feature: without the zone nothing loads, and the homepage marks what moves", async () => {
    await act(async () => root.render(<ProEffects enabled={false} motion />))
    expect(document.head.querySelector('[data-slot="pro-effects"]')).toBeNull()
    expect(PRO_MOTION_JS).toBe("/pro/motion.js")
    const hero = renderToStaticMarkup(<Hero lang="en" copy={homeCopy("en")} />)
    expect(hero.match(/data-pro-motion="magnetic"/g)).toHaveLength(2)
  })
})
