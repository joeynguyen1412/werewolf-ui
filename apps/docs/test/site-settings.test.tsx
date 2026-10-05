// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { SiteSettings } from "@/app/site-settings"
import { PREFS_KEY, PREFS_STYLE_ID, type ThemeVariants } from "@/lib/site-prefs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const VARIANTS: ThemeVariants = {
  defaults: { accent: "mono", density: "default" },
  accents: { mono: { hex: "#111111", css: "" }, blue: { hex: "#2563eb", css: "html[data-theme=\"dark\"]{--color-accent:#2563eb}" } },
  densities: { compact: { css: "html:root{--size-element-md:32px}" }, default: { css: "" } },
}

describe("SiteSettings markup", () => {
  test("Accent and Density are Selects with visible labels; no native select", () => {
    const out = renderToStaticMarkup(<SiteSettings />)
    for (const [id, label] of [["site-accent", "Accent"], ["site-density", "Density"]]) {
      expect(out).toMatch(new RegExp(`<label[^>]* for="${id}"[^>]*>${label}</label>`))
      expect(out).toMatch(new RegExp(`<button[^>]*role="combobox"[^>]* id="${id}"|<button[^>]* id="${id}"[^>]*role="combobox"`))
    }
    const visibleSelects = (out.match(/<select\b[^>]*>/g) ?? []).filter((tag) => !tag.includes('aria-hidden="true"'))
    expect(visibleSelects).toEqual([])
  })

  test("Theme is a segmented tab list of three named icon-only tabs that point at no panel", () => {
    const out = renderToStaticMarkup(<SiteSettings />)
    const list = out.match(/<div[^>]*role="tablist"[^>]*>/)?.[0] ?? ""
    expect(list).toContain('aria-label="Theme"')
    expect(list).toContain('data-variant="segmented"')
    const tabs = out.match(/<button[^>]*role="tab"[^>]*>/g) ?? []
    expect(tabs.map((t) => t.match(/aria-label="([^"]*)"/)?.[1])).toEqual(["System", "Light", "Dark"])
    for (const t of tabs) {
      expect(t).toContain('data-icon-only="true"')
      expect(t).not.toContain("aria-controls")
    }
    expect(tabs[0]).toContain('aria-selected="true"')
  })
})

describe("SiteSettings behavior", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => {}
    Element.prototype.hasPointerCapture ??= () => false
    Element.prototype.releasePointerCapture ??= () => {}
  })

  beforeEach(() => {
    window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => VARIANTS })))
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.getElementById(PREFS_STYLE_ID)?.remove()
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  const mount = () => act(async () => root.render(<SiteSettings />))
  const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  const styleText = () => document.getElementById(PREFS_STYLE_ID)?.textContent

  test("stored choices are re-applied with the current build's CSS, not the stored copy", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: "blue", density: "compact", css: "html[data-theme=\"dark\"]{--old:1}" }))
    await mount()
    await settle()
    expect(styleText()).toBe(VARIANTS.accents.blue.css + VARIANTS.densities.compact.css)
    expect(JSON.parse(localStorage.getItem(PREFS_KEY)!).css).toBe(styleText())
  })

  test("picking a theme tab applies and stores it", async () => {
    await mount()
    await settle()
    const light = document.querySelector<HTMLButtonElement>('[role="tab"][aria-label="Light"]')!
    // The tabs primitive selects on mousedown.
    await act(async () => light.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })))
    expect(light.getAttribute("aria-selected")).toBe("true")
    expect(document.documentElement.getAttribute("data-theme")).toBe("light")
    expect(JSON.parse(localStorage.getItem(PREFS_KEY)!).theme).toBe("light")
  })

  test("nothing stored: nothing is written", async () => {
    await mount()
    await settle()
    expect(localStorage.getItem(PREFS_KEY)).toBeNull()
  })

  test("picking a density from the Select applies its CSS", async () => {
    await mount()
    await settle()
    const trigger = document.getElementById("site-density") as HTMLButtonElement
    expect(trigger.disabled).toBe(false)
    expect(trigger.textContent).toContain("default")
    await act(async () => trigger.focus())
    await act(async () => {
      trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const compact = [...document.querySelectorAll('[role="option"]')].find((o) => o.textContent === "compact") as HTMLElement
    await act(async () => {
      compact.focus()
      compact.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(styleText()).toBe(VARIANTS.densities.compact.css)
    expect(trigger.textContent).toContain("compact")
  })
})
