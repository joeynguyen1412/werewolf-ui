// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { LanguageSwitch } from "@/components/language-switch"
import { SiteHeader } from "@/components/site-header"
import { DocsShell } from "@/components/docs-sidebar"
import { navFor } from "@/lib/nav"
import { ThemePanel } from "@/components/theme-panel"
import { ThemeSwitch } from "@/components/theme-switch"
import { getDictionary } from "@/lib/dictionaries"
import { PREFS_KEY, PREFS_STYLE_ID, previewCss } from "@/lib/site-prefs"
import { themeFor } from "@/lib/theme"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const push = vi.fn()
let pathname = "/docs/tokens"
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}))
// The real theme module, with themeFor spied on so a test can make the generator refuse a seed.
vi.mock("@/lib/theme", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/theme")>()
  return { ...actual, themeFor: vi.fn(actual.themeFor) }
})

const en = getDictionary("en")
const vi_ = getDictionary("vi")
const hex = (digits: string) => `#${digits}`

describe("SiteHeader markup", () => {
  test("wordmark, sections, then language, theme and CTA in one navigation row", () => {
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
    const order = [`aria-label="Language"`, `aria-label="Theme"`, "Get started"].map((s) => out.indexOf(s))
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(out).toContain('href="/docs/installation"')
  })

  test("Vietnamese links keep the /vi prefix and use the Vietnamese labels", () => {
    const out = renderToStaticMarkup(<SiteHeader lang="vi" />)
    expect(out).toContain('href="/vi/docs/installation"')
    expect(out).toContain('href="/vi/features"')
    for (const label of ["Tài liệu", "Component", "Tính năng", "Bảng giá", "Sắp có", "Cài vào dự án", "Giao diện"])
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
    expect(container.querySelector('[role="tablist"]')!.getAttribute("aria-label")).toBe("Mode")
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

  const openPanel = async () => {
    await press(container.querySelector('button[aria-label="Theme"]')!)
    await settle()
    return document.querySelector('[data-slot="theme-panel"]')!
  }
  const stored = () => JSON.parse(localStorage.getItem(PREFS_KEY)!)
  const style = () => document.getElementById(PREFS_STYLE_ID)!.textContent!

  test("the panel holds mode, accent, gray tint, radius, export and reset, and no density", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = await openPanel()
    for (const text of ["Mode", "Accent", "Gray tint", "Radius", "Copy command", "Copy CSS", "Download werewolf.css",
      "Reset to default", "Saved in this browser."]) {
      expect(panel.textContent).toContain(text)
    }
    for (const text of ["Density", "Compact", "Comfortable"]) expect(panel.textContent).not.toContain(text)
    expect(panel.querySelector('[role="tablist"]')!.getAttribute("aria-label")).toBe("Mode")
    const radius = [...panel.querySelectorAll('[data-slot="theme-radius"] button')]
    expect(radius.map((b) => b.getAttribute("aria-label"))).toEqual(["Sharp", "Default", "Round", "Pill"])
    expect(radius[1].getAttribute("data-state")).toBe("on")
    // On a short screen the panel stops above the bottom edge and scrolls, so Reset stays in reach.
    expect(panel.classList).toContain("overflow-y-auto")
    expect([...panel.classList].filter((c) => c.startsWith("max-h-"))).toHaveLength(1)
  })

  test("a radius level re-themes the page and is saved", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = await openPanel()
    await press(panel.querySelector('[aria-label="Round"]')!)
    await settle()
    expect(stored().radius).toBe("round")
    expect(style()).toContain("--radius-element:12px")
    expect(stored().css).toBe(style())
    expect(panel.querySelector('[aria-label="Round"]')!.getAttribute("data-state")).toBe("on")
    // A click on the selected level keeps it selected (the pickRadius guard and the refused-seed revert both ensure it).
    await press(panel.querySelector('[aria-label="Round"]')!)
    await settle()
    expect(stored().radius).toBe("round")
  })

  test("a seed the generator refuses leaves the saved theme in the controls, the prefs and the page", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: hex("7c5cff"), radius: "round" }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    const panel = await openPanel()
    const saved = stored()
    expect(saved.radius).toBe("round")
    expect(style()).toBe(saved.css)
    const build = vi.mocked(themeFor).getMockImplementation()!
    vi.mocked(themeFor).mockImplementationOnce((seed) => {
      if (seed["radius-base"] === "pill") throw new Error("contrast check failed")
      return build(seed)
    })
    // Preview CSS that is not saved, as an accent drag leaves on the page until its commit.
    previewCss("html:root{--color-accent:inherit}")
    await press(panel.querySelector('[aria-label="Pill"]')!)
    await settle()
    expect(vi.mocked(themeFor)).toHaveBeenLastCalledWith(expect.objectContaining({ "radius-base": "pill" }))
    expect(panel.querySelector('[aria-label="Round"]')!.getAttribute("data-state")).toBe("on")
    expect(panel.querySelector('[aria-label="Pill"]')!.getAttribute("data-state")).toBe("off")
    expect(stored()).toEqual(saved)
    expect(style()).toBe(saved.css)
  })

  test("gray tint is off for a gray accent and works for a colored one", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    let panel = await openPanel()
    const tint = () => [...document.querySelectorAll('[data-slot="theme-tint"] button')] as HTMLButtonElement[]
    expect(tint().every((b) => b.disabled)).toBe(true)
    expect(panel.textContent).toContain("Tint takes the accent's hue. Pick a colored accent to use it.")
    // The disabled group is described by that help text.
    const group = panel.querySelector('[data-slot="theme-tint"] [data-slot="toggle-group"]')!
    const help = [...panel.querySelectorAll("p")].find((p) => p.textContent?.includes("Tint takes the accent's hue."))!
    expect(help.id).not.toBe("")
    expect(group.getAttribute("aria-describedby")).toBe(help.id)
    await act(async () => root.unmount())

    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: hex("7c5cff") }))
    root = createRoot(container)
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    panel = await openPanel()
    expect(tint().some((b) => b.disabled)).toBe(false)
    await press(tint()[1])
    await settle()
    expect(stored().tint).toBe(0.5)
    expect(style()).toContain("--color-background-page")
    // Pressing the selected step again must not clear the group's value (Number("") would set tint to None).
    await press(tint()[1])
    await settle()
    expect(stored().tint).toBe(0.5)
    expect(tint()[1].getAttribute("data-state")).toBe("on")
  })

  const tintSteps = () => [...document.querySelectorAll('[data-slot="theme-tint"] button')] as HTMLButtonElement[]

  test("a stored tint between the steps selects no step and is kept", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: hex("7c5cff"), tint: 0.25 }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    await openPanel()
    expect(tintSteps().some((b) => b.disabled)).toBe(false)
    expect(tintSteps().map((b) => b.getAttribute("data-state"))).toEqual(["off", "off", "off"])
    expect(stored().tint).toBe(0.25)
  })

  test("an exact gray accent turns the tint group off and keeps the stored tint", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: hex("7c5cff"), tint: 0.5 }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    await openPanel()
    expect(tintSteps().some((b) => b.disabled)).toBe(false)
    await press(document.querySelector('[data-slot="color-picker-trigger"]')!)
    await settle()
    const input = document.querySelector('[data-slot="color-picker-hex"] input') as HTMLInputElement
    await type(input, "808080")
    await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    await settle()
    expect(stored().accent).toBe(hex("808080"))
    expect(tintSteps().every((b) => b.disabled)).toBe(true)
    expect(stored().tint).toBe(0.5)
  })

  test("typing an accent re-themes the page, saves it, and shows Picked and Used when the generator changes it", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    await openPanel()
    const trigger = document.querySelector('[data-slot="color-picker-trigger"]') as HTMLElement
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("111111")}`)
    // The default accent is flipped in dark mode, so the panel already explains it.
    expect(document.querySelector('[data-slot="accent-used"]')?.textContent).toContain("Flipped for dark mode so it stays visible.")
    await press(trigger)
    await settle()
    const input = document.querySelector('[data-slot="color-picker-hex"] input') as HTMLInputElement
    await type(input, "e5484d")
    await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    await settle()
    expect(style()).toContain("--color-accent")
    expect(stored().accent).toBe(hex("e5484d"))
    expect(stored().css).toBe(style())
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("e5484d")}`)
    expect(document.documentElement.hasAttribute("data-theme-dragging")).toBe(false)
  })

  test("below md, Escape in the accent sheet closes only the sheet, and the next one closes the panel", async () => {
    window.innerWidth = 375
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = () => document.querySelector('[data-slot="theme-panel"]')
    const sheet = () => document.querySelector('[data-slot="color-picker-content"]')
    // The theme module is loaded by then: a task is enough for the layers to open and close.
    const tick = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    const openAccent = async () => {
      await press(document.querySelector('[data-slot="color-picker-trigger"]')!)
      await tick()
    }
    // Cancelable like a real key press, so a layer can refuse to close.
    const escape = async () => {
      await act(async () => {
        ;(document.activeElement ?? document.body).dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
        )
      })
      await tick()
    }
    await openPanel()
    await openAccent()
    // Below md the picker is a bottom Sheet, outside the panel.
    expect(sheet()!.querySelector('[data-slot="sheet-close-button"]')).not.toBeNull()
    expect(sheet()!.closest('[data-slot="theme-panel"]')).toBeNull()
    await escape()
    expect(sheet()).toBeNull()
    expect(panel()).not.toBeNull()
    await escape()
    expect(panel()).toBeNull()
    // A panel closed while the picker is open opens again without the picker.
    await openPanel()
    await openAccent()
    expect(sheet()).not.toBeNull()
    await press(document.querySelector('button[aria-label="Theme"]')!)
    await tick()
    expect(panel()).toBeNull()
    await openPanel()
    expect(sheet()).toBeNull()
  })

  test("on desktop, Escape closes the accent popover first and the next one closes the panel", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = () => document.querySelector('[data-slot="theme-panel"]')
    const picker = () => document.querySelector('[data-slot="color-picker-content"]')
    const tick = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    const escape = async () => {
      await act(async () => {
        ;(document.activeElement ?? document.body).dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
        )
      })
      await tick()
    }
    await openPanel()
    await press(document.querySelector('[data-slot="color-picker-trigger"]')!)
    await tick()
    // At desktop width the picker is a popover nested in the panel's layer stack, not a Sheet.
    expect(picker()).not.toBeNull()
    expect(picker()!.querySelector('[data-slot="sheet-close-button"]')).toBeNull()
    await escape()
    expect(picker()).toBeNull()
    expect(panel()).not.toBeNull()
    await escape()
    expect(panel()).toBeNull()
  })

  test("Copy command copies all three choices", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    localStorage.setItem(PREFS_KEY, JSON.stringify({ accent: hex("7c5cff"), tint: 0.5, radius: "round" }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    const panel = await openPanel()
    await press([...panel.querySelectorAll("button")].find((b) => b.textContent === "Copy command")!)
    expect(writeText).toHaveBeenCalledWith(`npx werewolf-ui theme --accent "${hex("7c5cff")}" --gray-tint 0.5 --radius-base round`)
  })

  test("Reset to default clears accent, tint and radius and keeps the mode", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "light", accent: hex("e5484d"), tint: 0.5, radius: "pill", css: "x{}" }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    const panel = await openPanel()
    await press([...panel.querySelectorAll("button")].find((b) => b.textContent === "Reset to default")!)
    await settle()
    expect(stored()).toEqual({ theme: "light", accent: "", tint: null, radius: "", css: "" })
    expect(style()).toBe("")
  })

  test("prefs from an older build or with malformed choices are cleaned on load", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: "", density: "compact", css: "html:root{--size-element-md:32px}" }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    expect(stored()).toEqual({ theme: "dark", accent: "", tint: null, radius: "", css: "" })
    await act(async () => root.unmount())

    localStorage.setItem(PREFS_KEY, JSON.stringify({ accent: "blue", tint: 7, radius: "rounded", css: "x{}" }))
    root = createRoot(container)
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    expect(stored()).toEqual({ theme: "system", accent: "", tint: null, radius: "", css: "" })

    await act(async () => root.unmount())
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: hex("e5484d"), density: "comfortable", css: "html:root{--size-element-md:40px}" }))
    root = createRoot(container)
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    expect(Object.keys(stored()).sort()).toEqual(["accent", "css", "radius", "theme", "tint"])
    expect(stored().css).toContain("--color-accent")
    expect(stored().css).not.toContain("--size-")
  })

  test("with the panel closed, an OS change still re-themes the page while the choice is System", async () => {
    let listener: (() => void) | undefined
    let light = false
    window.matchMedia = ((query: string) => ({
      get matches() {
        return light
      },
      media: query,
      addEventListener: (_: string, fn: () => void) => (listener = fn),
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    await act(async () => root.render(<ThemePanel dict={en} />))
    light = true
    await act(async () => listener!())
    expect(document.documentElement.getAttribute("data-theme")).toBe("light")
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark" }))
    light = false
    await act(async () => listener!())
    expect(document.documentElement.getAttribute("data-theme")).toBe("light") // an explicit choice is not overridden
  })
})
