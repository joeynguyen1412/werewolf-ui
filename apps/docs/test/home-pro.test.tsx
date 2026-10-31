// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ProScreens, SHOWCASE_STEP } from "@/components/home/zone-screens"
import { ThemePlayground } from "@/components/home/theme-playground"
import { getDictionary } from "@/lib/dictionaries"
import { homeCopy } from "@/lib/docs/home"
import { PREFS_STYLE_ID } from "@/lib/site-prefs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const pro = (lang: "en" | "vi", enabled: boolean) => (
  <ProScreens lang={lang} enabled={enabled} copy={homeCopy(lang).pro} />
)

describe("Pro showcase", () => {
  test("a dark panel with the pre-sale badge, Explore Pro, and the four screens as tabs", () => {
    const html = renderToStaticMarkup(pro("en", false))
    expect(html).toMatch(/<div data-slot="pro-screens" data-theme="dark"/)
    expect(html).toContain("Pre-sale open")
    expect(html).toMatch(/<a[^>]*href="\/pro"[^>]*>Explore Pro<\/a>/)
    const tabs = [
      ...html.matchAll(/<button[^>]*role="tab"[^>]*aria-selected="(true|false)"[^>]*>([\s\S]*?)<\/button>/g),
    ]
    expect(tabs).toHaveLength(4)
    expect(tabs.map((t) => t[1])).toEqual(["true", "false", "false", "false"])
    for (const [i, title] of ["Product activity", "Business review", "Conversion and retention", "Effects"].entries())
      expect(tabs[i][2]).toContain(title)
    expect(html).toContain('role="tabpanel"')
    expect(html).toContain('aria-orientation="vertical"')
  })

  test("without the zone: every screen is a screenshot of the Pro screen, only the first one shown", () => {
    const html = renderToStaticMarkup(pro("en", false))
    expect(html).not.toContain("<iframe")
    const screens = [...html.matchAll(/<div data-screen="([a-z]+)"( aria-hidden="true" inert="")?/g)]
    expect(screens.map((m) => m[1])).toEqual(["activity", "business", "conversion", "effects"])
    expect(screens.map((m) => Boolean(m[2]))).toEqual([false, true, true, true])
    expect(
      [...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map(
        (m) => decodeURIComponent(m[1]).match(/media\/([a-z]+)\.webp/)![1],
      ),
    ).toEqual(["activity", "business", "conversion"])
    expect(renderToStaticMarkup(pro("vi", false))).toMatch(/media(\/|%2F)activity\.webp/)
  })

  test("the last item is the effects board: six effects by their Pro attributes, never a frame", () => {
    const html = renderToStaticMarkup(pro("en", true))
    const board = html.slice(html.indexOf('data-slot="pro-effects"'))
    expect([...board.matchAll(/data-effect="([a-z]+)"/g)].map((m) => m[1])).toEqual([
      "aurora",
      "shimmer",
      "glow",
      "spotlight",
      "magnetic",
      "grain",
    ])
    for (const attr of [
      'data-aurora=""',
      'data-shimmer=""',
      'data-glow=""',
      'data-track-spotlight=""',
      'data-pro-motion="magnetic"',
      'data-grain=""',
    ])
      expect(board, attr).toContain(attr)
    expect(board).not.toContain("The effects play with Pro.")
    expect(renderToStaticMarkup(pro("en", false))).toContain("The effects play with Pro.")
  })

  test("the progress bar times each screen and is drawn only under the current one", () => {
    const html = renderToStaticMarkup(pro("vi", false))
    expect(html.match(/data-slot="pro-progress"/g)).toHaveLength(1)
    expect(html).toContain(`animation-duration:${SHOWCASE_STEP}ms`)
    expect(html).toContain("1 / 4")
  })

  test("with the zone: each screen is a live frame from /pro, lazy and titled, following the theme without reloading", async () => {
    document.documentElement.setAttribute("data-theme", "light")
    const docsStyle = document.createElement("style")
    docsStyle.id = PREFS_STYLE_ID
    docsStyle.textContent = ":root{--accent-test:1}"
    document.head.append(docsStyle)
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(pro("vi", true)))
      const frames = [...container.querySelectorAll("iframe")]
      expect(frames.map((f) => f.getAttribute("src"))).toEqual([
        "/pro/vi/render/screens/activity?theme=light",
        "/pro/vi/render/screens/business?theme=light",
        "/pro/vi/render/screens/conversion?theme=light",
      ])
      const frame = frames[0]
      expect(frame.getAttribute("loading")).toBe("lazy")
      expect(frame.getAttribute("title")).toBe("Hoạt động sản phẩm")
      const frameDoc = document.implementation.createHTMLDocument()
      Object.defineProperty(frame, "contentDocument", {
        configurable: true,
        value: frameDoc,
      })
      await act(async () => document.documentElement.setAttribute("data-theme", "dark"))
      expect(container.querySelector("iframe")).toBe(frame)
      expect(frameDoc.documentElement.getAttribute("data-theme")).toBe("dark")
      expect(frameDoc.getElementById(PREFS_STYLE_ID)!.textContent).toBe(":root{--accent-test:1}")
      await act(async () => root.unmount())
    } finally {
      container.remove()
      docsStyle.remove()
      document.documentElement.removeAttribute("data-theme")
    }
  })

  test("a frame whose document has no rendered screen falls back to the screenshot", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(pro("en", true)))
      const frame = container.querySelector("iframe")!
      await act(async () => frame.dispatchEvent(new Event("load")))
      const first = container.querySelector('[data-screen="activity"]')!
      expect(first.querySelector("iframe")).toBeNull()
      expect(decodeURIComponent(first.querySelector("img")!.getAttribute("src")!)).toContain("media/activity.webp")
      await act(async () => root.unmount())
    } finally {
      container.remove()
    }
  })

  test("clicking a tab or pressing the arrow keys changes the screen", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(pro("en", false)))
      const tabs = () => [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      await act(async () => tabs()[2].click())
      expect(tabs()[2].getAttribute("aria-selected")).toBe("true")
      expect(container.querySelector('[data-screen="conversion"]')!.hasAttribute("inert")).toBe(false)
      await act(async () => tabs()[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })))
      expect(tabs()[3].getAttribute("aria-selected")).toBe("true")
      expect(document.activeElement).toBe(tabs()[3])
      await act(async () => tabs()[3].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })))
      expect(tabs()[0].getAttribute("aria-selected")).toBe("true")
      await act(async () => root.unmount())
    } finally {
      container.remove()
    }
  })
})

describe("theme playground", () => {
  test("mode inline, Customize opens the theme panel, the live screen below", () => {
    const html = renderToStaticMarkup(<ThemePlayground dict={getDictionary("en")} copy={homeCopy("en").demoUi} />)
    expect(html).toContain('aria-label="Mode"')
    expect(html).toContain(">Customize<")
    for (const slot of ["card", "field", "input", "switch", "table", "badge", "dialog-trigger"])
      expect(html, slot).toContain(`data-slot="${slot}`)
  })
})
