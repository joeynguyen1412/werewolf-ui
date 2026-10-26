// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ProScreens } from "@/components/home/zone-screens"
import { ThemePlayground } from "@/components/home/theme-playground"
import { getDictionary } from "@/lib/dictionaries"
import { homeCopy } from "@/lib/docs/home"
import { PREFS_STYLE_ID } from "@/lib/site-prefs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("Pro screens", () => {
  test("without the zone: a list of the screens and a link to Pro, no frames", () => {
    const html = renderToStaticMarkup(<ProScreens lang="en" enabled={false} copy={homeCopy("en").pro} />)
    expect(html).not.toContain("<iframe")
    expect(html).toMatch(/<a[^>]*href="\/pro"[^>]*>Explore Pro<\/a>/)
    for (const title of ["Product activity", "Business review", "Conversion and retention", "Service operations"])
      expect(html).toContain(title)
  })

  test("with the zone on the server: a placeholder with the screen title, no frame yet", () => {
    const html = renderToStaticMarkup(<ProScreens lang="en" enabled copy={homeCopy("en").pro} />)
    expect(html).not.toContain("<iframe")
    expect(html).toContain("Product activity")
  })

  test("with the zone: tabs of live screens framed from /pro, lazy and titled, following the theme without reloading", async () => {
    document.documentElement.setAttribute("data-theme", "light")
    const docsStyle = document.createElement("style")
    docsStyle.id = PREFS_STYLE_ID
    docsStyle.textContent = ":root{--accent-test:1}"
    document.head.append(docsStyle)
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(<ProScreens lang="vi" enabled copy={homeCopy("vi").pro} />))
      const frame = container.querySelector("iframe")!
      expect(frame.getAttribute("src")).toBe("/pro/vi/render/screens/activity?theme=light")
      expect(frame.getAttribute("loading")).toBe("lazy")
      expect(frame.getAttribute("title")).toBe("Hoạt động sản phẩm")
      const frameDoc = document.implementation.createHTMLDocument()
      Object.defineProperty(frame, "contentDocument", { configurable: true, value: frameDoc })
      await act(async () => document.documentElement.setAttribute("data-theme", "dark"))
      expect(container.querySelector("iframe")).toBe(frame)
      expect(frame.getAttribute("src")).toBe("/pro/vi/render/screens/activity?theme=light")
      expect(frameDoc.documentElement.getAttribute("data-theme")).toBe("dark")
      expect(frameDoc.getElementById(PREFS_STYLE_ID)!.textContent).toBe(":root{--accent-test:1}")
      expect(container.querySelector('[data-slot="pro-screens-frame"]')!.hasAttribute("data-beam")).toBe(false)
      await act(async () => root.unmount())
    } finally {
      container.remove()
      docsStyle.remove()
      document.documentElement.removeAttribute("data-theme")
    }
  })

  test("a frame whose document has no rendered screen shows the title and the Explore Pro link", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(<ProScreens lang="en" enabled copy={homeCopy("en").pro} />))
      const frame = container.querySelector("iframe")!
      expect(frame.contentDocument!.querySelector("[data-render]")).toBeNull()
      await act(async () => frame.dispatchEvent(new Event("load")))
      const panel = container.querySelector('[role="tabpanel"]')!
      expect(panel.querySelector("iframe")).toBeNull()
      expect(panel.textContent).toContain("Product activity")
      expect(panel.querySelector('a[href="/pro"]')!.textContent).toBe("Explore Pro")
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
