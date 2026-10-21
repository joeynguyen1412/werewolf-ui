// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ProScreens } from "@/components/home/pro-screens"
import { ThemePlayground } from "@/components/home/theme-playground"
import { getDictionary } from "@/lib/dictionaries"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("Pro screens", () => {
  test("without the zone: a list of the screens and a link to Pro, no frames", () => {
    const html = renderToStaticMarkup(<ProScreens lang="en" enabled={false} copy={homeCopy("en").pro} />)
    expect(html).not.toContain("<iframe")
    expect(html).toMatch(/<a[^>]*href="\/pro"[^>]*>Explore Pro<\/a>/)
    for (const title of ["Product activity", "Business review", "Conversion and retention", "Service operations"])
      expect(html).toContain(title)
  })

  test("with the zone: tabs of live screens framed from /pro, lazy and titled, following the mode", async () => {
    document.documentElement.setAttribute("data-theme", "light")
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<ProScreens lang="vi" enabled copy={homeCopy("vi").pro} />))
    const frame = container.querySelector("iframe")!
    expect(frame.getAttribute("src")).toBe("/pro/vi/render/screens/activity?theme=light")
    expect(frame.getAttribute("loading")).toBe("lazy")
    expect(frame.getAttribute("title")).toBe("Hoạt động sản phẩm")
    await act(async () => document.documentElement.setAttribute("data-theme", "dark"))
    expect(container.querySelector("iframe")!.getAttribute("src")).toBe("/pro/vi/render/screens/activity?theme=dark")
    expect(container.querySelector('[data-slot="pro-screens"]')!.hasAttribute("data-beam")).toBe(true)
    await act(async () => root.unmount())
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
