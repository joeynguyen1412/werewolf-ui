// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { AccentPicker } from "@/components/accent-picker"
import { LanguageSwitch } from "@/components/language-switch"
import { SiteHeader } from "@/components/site-header"
import { DocsShell } from "@/components/docs-sidebar"
import { navFor } from "@/lib/nav"
import { ThemeSwitch } from "@/components/theme-switch"
import { getDictionary } from "@/lib/dictionaries"
import { PREFS_KEY, PREFS_STYLE_ID } from "@/lib/site-prefs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const push = vi.fn()
let pathname = "/docs/tokens"
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}))

const en = getDictionary("en")
const vi_ = getDictionary("vi")
const hex = (digits: string) => `#${digits}`

describe("SiteHeader markup", () => {
  test("wordmark, sections, then accent, theme, language and CTA in one navigation row", () => {
    const out = renderToStaticMarkup(<SiteHeader lang="en" />)
    expect(out).toMatch(/<a[^>]*href="\/"[^>]*><svg[^>]*>.*?<\/svg>werewolf-ui<\/a>/)
    const links = [...out.matchAll(/<a[^>]*href="(\/[^"]*)"[^>]*>(.*?)<\/a>/g)].map((m) => [
      m[1],
      m[2].replace(/<[^>]+>/g, ""),
    ])
    expect(links.slice(0, 5)).toEqual([
      ["/", "werewolf-ui"],
      ["/docs/installation", "Docs"],
      ["/components", "Components"],
      ["/features", "FeaturesSoon"],
      ["/pricing", "PricingSoon"],
    ])
    const order = ["Accent color", `aria-label="Theme"`, `aria-label="Language"`, "Get started"].map((s) =>
      out.indexOf(s)
    )
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(out).toContain('href="/docs/installation"')
  })

  test("Vietnamese links keep the /vi prefix and use the Vietnamese labels", () => {
    const out = renderToStaticMarkup(<SiteHeader lang="vi" />)
    expect(out).toContain('href="/vi/docs/installation"')
    expect(out).toContain('href="/vi/features"')
    for (const label of ["Tài liệu", "Component", "Tính năng", "Bảng giá", "Sắp có", "Cài vào dự án", "Màu accent"])
      expect(out).toContain(label)
  })

  test("the section links also sit in the menu sheet below xl, behind a named button", () => {
    const out = renderToStaticMarkup(<SiteHeader lang="en" />)
    const tag = (re: RegExp) => out.match(re)?.[0] ?? ""
    expect(tag(/<button[^>]*aria-label="Open navigation"[^>]*>/)).toContain("xl:hidden")
    expect(tag(/<nav[^>]*aria-label="Main"[^>]*>/)).toContain("hidden xl:block")
  })

  test("there is no search box yet", () => {
    expect(renderToStaticMarkup(<SiteHeader lang="en" />)).not.toMatch(/search/i)
  })
})

describe("header controls in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => {}
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    window.innerWidth = 1280
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    localStorage.clear()
    document.cookie = "werewolf-lang=; max-age=0; path=/"
    document.getElementById(PREFS_STYLE_ID)?.remove()
    document.documentElement.removeAttribute("data-theme")
    push.mockClear()
    pathname = "/docs/tokens"
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  const press = (el: Element) =>
    act(async () => {
      el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }))
      el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))
      ;(el as HTMLElement).click()
    })
  const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 600)))
  const type = (input: HTMLInputElement, value: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })

  test("the segmented mode switch applies and restores the selected preference", async () => {
    await act(async () => root.render(<ThemeSwitch dict={en.header} />))
    const tabs = [...container.querySelectorAll('[role="tab"]')]
    expect(tabs.map((t) => t.getAttribute("aria-label"))).toEqual(["System", "Light", "Dark"])
    expect(container.querySelector('[role="tablist"]')!.getAttribute("aria-label")).toBe("Theme")
    expect(container.querySelector('[role="tablist"]')!.getAttribute("data-variant")).toBe("segmented")
    await press(tabs[1])
    expect(tabs[1].getAttribute("aria-selected")).toBe("true")
    expect(document.documentElement.getAttribute("data-theme")).toBe("light")
    expect(JSON.parse(localStorage.getItem(PREFS_KEY)!).theme).toBe("light")
    await act(async () => root.render(null))
    await act(async () => root.render(<ThemeSwitch dict={en.header} />))
    expect(container.querySelector('[aria-label="Light"]')?.getAttribute("aria-selected")).toBe("true")
  })

  test("sidebar follows the page area and opens the category of a newly visited component", async () => {
    const shell = () => <DocsShell nav={navFor("en", en)} componentNav={navFor("en", en, "components")}
      label="Docs" menuLabel="Docs menu" componentLabel="Components" componentMenuLabel="Components menu" copyPage={null}><p>Page</p></DocsShell>
    pathname = "/components"
    await act(async () => root.render(shell()))
    const categories = [...container.querySelectorAll("details")]
    expect(categories).toHaveLength(7)
    expect(categories.every((category) => !category.open)).toBe(true)
    pathname = "/en/components/button"
    await act(async () => root.render(shell()))
    expect(container.querySelector('[aria-current="page"]')?.getAttribute("href")).toBe("/components/button")
    expect(container.querySelector('a[href="/components/button"]')!.closest("details")!.open).toBe(true)
    expect(container.querySelector('a[href="/docs/installation"]')).toBeNull()
    pathname = "/docs/tokens"
    await act(async () => root.render(shell()))
    expect(container.querySelector('a[href="/docs/installation"]')).not.toBeNull()
    expect(container.querySelector('a[href="/components/button"]')).toBeNull()
    pathname = "/components/button"
    await act(async () => root.render(shell()))
    expect(container.querySelector('a[href="/docs/installation"]')).toBeNull()
    const actions = container.querySelector('a[href="/components/button"]')!.closest("details")!
    expect(actions.open).toBe(true)
    const forms = container.querySelector('a[href="/components/input"]')!.closest("details")!
    expect(forms.open).toBe(false)
    await act(async () => {
      actions.open = false
      actions.dispatchEvent(new Event("toggle"))
    })
    expect(actions.open).toBe(false)
    pathname = "/components/input"
    await act(async () => root.render(shell()))
    expect(forms.open).toBe(true)
    expect(container.querySelector('[aria-current="page"]')?.getAttribute("href")).toBe("/components/input")
    pathname = "/vi/components/command"
    await act(async () => root.render(<DocsShell nav={navFor("vi", vi_)} componentNav={navFor("vi", vi_, "components")}
      label="Tài liệu" menuLabel="Menu tài liệu" componentLabel="Component" componentMenuLabel="Menu component" copyPage={null}><p>Page</p></DocsShell>))
    expect(container.querySelector('a[href="/vi/components/command"]')!.closest("details")!.open).toBe(true)
    expect(container.querySelector('a[href="/vi/docs/installation"]')).toBeNull()
  })

  test("the language switch saves a cookie and goes to the same page in the other language", async () => {
    await act(async () => root.render(<LanguageSwitch lang="en" dict={en.header} />))
    const tabs = [...container.querySelectorAll('[role="tab"]')]
    expect(tabs.map((t) => [t.textContent, t.getAttribute("aria-label")])).toEqual([
      ["EN", "English"],
      ["VI", "Tiếng Việt"],
    ])
    expect(container.querySelector('[role="tablist"]')!.getAttribute("aria-label")).toBe("Language")
    await press(tabs[1])
    expect(document.cookie).toContain("werewolf-lang=vi")
    expect(push).toHaveBeenCalledWith("/vi/docs/tokens")
  })

  test("from Vietnamese it goes back to the unprefixed English page", async () => {
    pathname = "/vi/components/button"
    await act(async () => root.render(<LanguageSwitch lang="vi" dict={vi_.header} />))
    expect(container.querySelector('[role="tablist"]')!.getAttribute("aria-label")).toBe("Ngôn ngữ")
    await press(container.querySelectorAll('[role="tab"]')[0])
    expect(push).toHaveBeenCalledWith("/components/button")
  })

  test("typing a color re-themes the page, saves it, and shows Picked and Used when the generator changes it", async () => {
    await act(async () => root.render(<AccentPicker dict={en.accent} />))
    const trigger = container.querySelector('[data-slot="color-picker-trigger"]') as HTMLElement
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("111111")}`)
    expect([...trigger.querySelectorAll("span")].filter((span) => !span.classList.contains("sr-only")).map((span) => span.textContent).join("")).toBe("Accent")
    await press(trigger)
    await settle()
    // The default accent is flipped in dark mode, so the panel already explains it.
    const used = () => document.querySelector('[data-slot="accent-used"]')
    expect(used()?.textContent).toContain("Flipped for dark mode so it stays visible.")

    const input = document.querySelector('[data-slot="color-picker-hex"] input') as HTMLInputElement
    await type(input, "e5484d")
    await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    await settle()

    const style = document.getElementById(PREFS_STYLE_ID)!
    expect(style.textContent).toContain("--color-accent")
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY)!)
    expect(prefs.accent).toBe(hex("e5484d"))
    expect(prefs.css).toBe(style.textContent)
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("e5484d")}`)
    expect(document.documentElement.hasAttribute("data-theme-dragging")).toBe(false)
  })

  test("the panel has the copy from the plan: help line, reset, saved note and export, and picks only the accent", async () => {
    await act(async () => root.render(<AccentPicker dict={en.accent} />))
    await press(container.querySelector('[data-slot="color-picker-trigger"]')!)
    await settle()
    const content = document.querySelector('[data-slot="color-picker-content"]')!
    const panel = content.textContent!
    for (const text of [
      "Accent",
      "Hex",
      "Pick any color. Every page re-themes from it.",
      "Reset to default",
      "Saved in this browser.",
      "Copy CSS",
      "Download werewolf.css",
      "Same file the install gives you, built from your color. Replace styles/werewolf.css with it.",
    ]) {
      expect(panel).toContain(text)
    }
    // Dense UI is chosen per region with the size prop, not by a site-wide setting.
    for (const text of ["Density", "Compact", "Comfortable"]) expect(panel).not.toContain(text)
    expect(content.querySelector('[role="tablist"]')).toBeNull()
  })

  test("Reset to default clears the saved accent and the override", async () => {
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({
        theme: "dark",
        accent: hex("e5484d"),
        css: "x{}",
      })
    )
    await act(async () => root.render(<AccentPicker dict={en.accent} />))
    await settle()
    const trigger = container.querySelector('[data-slot="color-picker-trigger"]') as HTMLElement
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("e5484d")}`)
    await press(trigger)
    await settle()
    const reset = [...document.querySelectorAll("button")].find((b) => b.textContent === "Reset to default")!
    await press(reset)
    await settle()
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY)!)
    expect(prefs).toEqual({ theme: "dark", accent: "", css: "" })
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("111111")}`)
  })

  test("prefs saved by an older build with a density are read without errors, and the density and its CSS go away", async () => {
    // The default accent with a density: the stored CSS only held the density's sizes, so it is cleared.
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ theme: "dark", accent: "", density: "compact", css: "html:root{--size-element-md:32px}" })
    )
    await act(async () => root.render(<AccentPicker dict={en.accent} />))
    await settle()
    expect(JSON.parse(localStorage.getItem(PREFS_KEY)!)).toEqual({ theme: "dark", accent: "", css: "" })
    expect(document.getElementById(PREFS_STYLE_ID)!.textContent).toBe("")
    await act(async () => root.unmount())

    // A picked accent with a density: the accent stays, and its CSS is rebuilt from the accent alone.
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ theme: "dark", accent: hex("e5484d"), density: "comfortable", css: "html:root{--size-element-md:40px}" })
    )
    root = createRoot(container)
    await act(async () => root.render(<AccentPicker dict={en.accent} />))
    await settle()
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY)!)
    expect(Object.keys(prefs).sort()).toEqual(["accent", "css", "theme"])
    expect(prefs.accent).toBe(hex("e5484d"))
    expect(prefs.css).toContain("--color-accent")
    expect(prefs.css).not.toContain("--size-")
    expect(
      (container.querySelector('[data-slot="color-picker-trigger"]') as HTMLElement).getAttribute("aria-label")
    ).toBe(`Accent color, ${hex("e5484d")}`)
  })

  test("a stored accent that is not a hex is ignored", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ accent: "blue" }))
    await act(async () => root.render(<AccentPicker dict={en.accent} />))
    await settle()
    expect(
      (container.querySelector('[data-slot="color-picker-trigger"]') as HTMLElement).getAttribute("aria-label")
    ).toBe(`Accent color, ${hex("111111")}`)
  })
})
