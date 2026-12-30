// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { LanguageSwitch } from "@/components/language-switch"
import { MobileMenu } from "@/components/mobile-menu"
import { PrefsSync } from "@/components/prefs-sync"
import { SiteHeader } from "@/components/site-header"
import { SiteHeaderFrame } from "@/components/site-header-frame"
import { SiteNav } from "@/components/site-nav"
import { DocsShell } from "@/components/docs-sidebar"
import { navFor } from "@/lib/nav"
import { searchGroups } from "@/lib/search-groups"
import { ThemePanel } from "@/components/theme-panel"
import { ThemeSwitch } from "@/components/theme-switch"
import { getDictionary } from "@/lib/dictionaries"
import { PREFS_KEY, PREFS_STYLE_ID, previewCss } from "@/lib/site-prefs"
import { themeFor } from "@/site-kit/theme"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const push = vi.fn()
let pathname = "/docs/tokens"
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}))
// The page a clicked link is loading, as the docs content area reports it. Set by a test, cleared after each.
let pendingHref: string | null = null
vi.mock("@/components/nav-pending", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/nav-pending")>()),
  usePendingHref: () => pendingHref,
}))
// The real theme module (the site kit's, which the panel loads), with themeFor spied on so a test can make the generator refuse a seed.
vi.mock("@/site-kit/theme", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/site-kit/theme")>()
  return { ...actual, themeFor: vi.fn(actual.themeFor) }
})

class HeaderResizeObserver implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class HeaderMediaQueryList implements MediaQueryList {
  onchange: MediaQueryList["onchange"] = null

  constructor(
    private readonly query: string,
    private readonly readMatches: () => boolean,
    private readonly remember: (fn: () => void) => void = () => {},
  ) {}

  get matches() {
    return this.readMatches()
  }

  get media() {
    return this.query
  }

  addListener(callback: ((this: MediaQueryList, ev: MediaQueryListEvent) => void) | null) {
    if (!callback) return
    const list = this
    this.remember(() => callback.call(list, mediaChange(list)))
  }

  removeListener() {}

  addEventListener(type: string, listener: EventListenerOrEventListenerObject | null) {
    if (typeof listener === "function") this.remember(() => listener(new Event(type)))
  }

  removeEventListener() {}

  dispatchEvent() {
    return false
  }
}

function mediaChange(list: MediaQueryList): MediaQueryListEvent {
  return Object.assign(new Event("change"), { matches: list.matches, media: list.media })
}

const en = getDictionary("en")
const vi_ = getDictionary("vi")
const hex = (digits: string) => `#${digits}`

describe("SiteHeader markup", () => {
  const header = (lang: "en" | "vi" = "en", extra: { proAccounts?: boolean } = {}) =>
    renderToStaticMarkup(<SiteHeader lang={lang} searchGroups={searchGroups(lang, getDictionary(lang))} {...extra} />)

  test("a GitHub button to the public repository sits in the header actions", () => {
    const links = header().match(/<a[^>]*aria-label="GitHub"[^>]*>/g) ?? []
    // Once for the bar from md, once for the row below it.
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) expect(link).toContain('href="https://github.com/joeynguyen1412/werewolf-ui"')
  })

  test("wordmark below md; from md the mega menu holds the logo, Docs, Components and Pro; Features has left the header", () => {
    const out = header()
    const row = out.slice(out.indexOf('data-slot="site-header-row"'))
    const wordmark = row.match(/<a[^>]*href="\/"[^>]*>(?:(?!<\/a>).)*werewolf-ui<\/a>/)?.[0] ?? ""
    expect(wordmark).toContain("md:hidden")
    const bar = out.slice(out.indexOf('data-slot="mega-nav-bar"'))
    const items = [...bar.matchAll(/<(a|button)[^>]*>(.*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ""))
    expect(items.slice(0, 4)).toEqual(["", "Docs", "Components", "Templates"])
    expect(bar.match(/<a[^>]*aria-label="werewolf-ui"[^>]*>/)?.[0]).toContain('href="/"')
    expect(bar).toMatch(/<a[^>]*href="\/pro"/)
    for (const href of ["/docs/introduction", "/docs/installation", "/components", "/components#group-forms"])
      expect(out).toContain(`href="${href}"`)
    expect(out).not.toContain('href="/features"')
    const marks = [...out.matchAll(/<svg[^>]*data-slot="logo-mark"[^>]*>/g)].map((m) => m[0])
    expect(marks).toHaveLength(2)
    for (const mark of marks) {
      expect(mark).toContain("overflow-hidden")
      expect(mark).toContain("rounded-element")
    }
    expect(out.match(/rx="0"/g)).toHaveLength(2)
    expect(out).not.toContain('rx="22"')
  })

  test("the menu shell caps its corner at radius-page, so the pill preset does not turn the Docs or Pro panel into a stadium", () => {
    const out = header()
    const shell = out.match(/<div data-slot="mega-nav-shell"[^>]*>/)?.[0] ?? ""
    expect(shell).toContain(
      "rounded-[min(calc(var(--radius-element)+var(--spacing-xs)+var(--border-width)),var(--radius-page))]",
    )
    expect(shell).not.toContain("rounded-full")
  })

  test("search, the GitHub button and Get started follow; mode, theme and language are not in the header row", () => {
    const out = header()
    const order = ['data-slot="header-search"', 'aria-label="GitHub"', ">Get started<"].map((s) =>
      out.indexOf(s),
    )
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    for (const label of ['aria-label="Mode"', 'aria-label="Theme"', 'aria-label="Language"']) expect(out).not.toContain(label)
  })

  test("the user button is always there: favorites alone without Pro accounts, the account once they are on", () => {
    expect(header()).toMatch(/<button[^>]*data-slot="account-slot"[^>]*aria-label="Account menu"/)
    expect(header("en", { proAccounts: true })).toMatch(/<span[^>]*data-slot="account-slot"/)
  })

  test("the promo bar is hidden; from md search, account and Get started sit in the mega menu bar", () => {
    const out = header()
    expect(out).not.toContain('data-slot="presale-bar"')
    const vi = header("vi")
    expect(vi).not.toContain('data-slot="presale-bar"')
    const shell = out.match(/<div data-slot="mega-nav-shell"[^>]*>/)?.[0] ?? ""
    expect(shell).toContain("border-border")
    expect(shell).toContain("shadow-med")
    expect(shell).not.toContain("material-thick")
    const bar = out.slice(out.indexOf('data-slot="mega-nav-bar"'), out.indexOf('role="region"'))
    const actions = bar.indexOf('data-slot="mega-nav-actions"')
    expect(actions).toBeGreaterThan(-1)
    expect(bar.indexOf('data-slot="header-search"')).toBeGreaterThan(actions)
    expect(bar.indexOf(">Get started<")).toBeGreaterThan(actions)
  })

  test("Vietnamese links keep the /vi prefix and use the Vietnamese labels", () => {
    const out = header("vi")
    expect(out).toContain('href="/vi/docs/installation"')
    expect(out).toContain('href="/pro/vi"')
    expect(out).not.toContain('href="/vi/pro"')
    for (const label of ["Tài liệu", "Component", "Templates", "Bắt đầu"]) expect(out).toContain(label)
  })

  describe("the Pro menu", () => {
    const proMenu = {
      all: { title: "All Templates", href: "/pro/library" },
      kinds: [
        {
          id: "apps",
          label: "Apps",
          all: { title: "All Apps", href: "/pro/apps" },
          groups: [{ label: "Finance", items: [{ title: "Cash health", href: "/pro/apps/cash-health" }] }],
        },
        { id: "effects", label: "Effects", all: { title: "All Effects", href: "/pro/effects" }, groups: [] },
      ],
    }
    const withMenu = (lang: "en" | "vi" = "en") =>
      renderToStaticMarkup(<SiteHeader lang={lang} searchGroups={searchGroups(lang, getDictionary(lang))} proMenu={proMenu} />)

    test("without the zone's menu, Pro stays a link", () => {
      const out = header()
      expect(out).toMatch(/<a[^>]*href="\/pro"[^>]*>Templates<\/a>/)
      expect(out).not.toContain("Buy Templates")
    })

    test("with it, Pro is a menu button like Docs and Components, and its panel lists the kinds and their items", () => {
      const out = withMenu()
      const bar = out.slice(out.indexOf('data-slot="mega-nav-bar"'), out.indexOf('role="region"'))
      const items = [...bar.matchAll(/<(a|button)[^>]*>(.*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ""))
      expect(items.slice(0, 4)).toEqual(["", "Docs", "Components", "Templates"])
      expect(bar).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Templates/)
      for (const href of ["/pro/apps", "/pro/effects", "/pro/apps/cash-health", "/pro/library"]) expect(out).toContain(`href="${href}"`)
      expect(out).toContain(">All Templates<")
    })

    test("Buy Templates sits at the end of the panel's footer and leads to the pricing page; the bar keeps Get started", () => {
      const out = withMenu()
      const panel = out.slice(out.indexOf('id="', out.indexOf("Cash health") - 3000))
      const footer = out.slice(out.lastIndexOf(">All Templates<"))
      expect(footer.indexOf("Buy Templates")).toBeGreaterThan(-1)
      expect(footer).toMatch(/<a[^>]*href="\/pricing"/)
      expect(panel).toBeTruthy()
      expect(out).toContain(">Get started<")
      expect(withMenu("vi")).toContain("Mua Templates")
      expect(withMenu("vi")).toContain('href="/vi/pricing"')
    })

    test("the first column is the folders at text-sm, with no counts", () => {
      const out = withMenu()
      const rail = out.match(/<a[^>]*href="\/pro\/apps"[^>]*>/)?.[0] ?? ""
      expect(rail).toContain("text-sm")
      expect(rail).toContain("min-h-element-md")
      expect(rail).not.toContain("text-lg")
      expect(out).not.toMatch(/\d+ components/)
    })
  })

  test("the submenu stays inside the safe area", () => {
    const out = header()
    expect(out).toContain(
      "max-w-[calc(100vw-2*(max(var(--spacing-safe-left),var(--spacing-safe-right))+var(--spacing-md)+var(--spacing-xs)))]",
    )
    expect(out).toContain(
      "max-h-[calc(100dvh-var(--site-header-height,3.5rem)-var(--spacing-safe-bottom)-var(--spacing-md))]",
    )
    expect(out).toContain(
      "max-w-[calc(100vw-2*(max(var(--spacing-safe-left),var(--spacing-safe-right))+var(--spacing-md)))]",
    )
  })

  test("Components lists every component of a group in its panel, not only the first few", () => {
    const out = header()
    expect(out).toContain('href="/components/button"')
    expect(out).toContain('href="/components/rich-text-editor"')
  })

  test("the menu button shows below md and the section links from md", () => {
    const out = header()
    const tag = (re: RegExp) => out.match(re)?.[0] ?? ""
    expect(tag(/<button[^>]*aria-label="Open navigation"[^>]*>/)).toContain("md:hidden")
    const center = tag(/<div[^>]*data-slot="site-header-center"[^>]*>/)
    expect(center).toMatch(/\bhidden\b/)
    expect(center).toContain("md:flex")
  })

  test("the sticky header sits on z-sticky, draws no border and pads itself by the safe area", () => {
    pathname = "/favorites"
    const out = header()
    const tag = out.match(/<header[^>]*>/)?.[0] ?? ""
    for (const c of ["sticky", "top-0", "z-sticky", "pt-safe-top", "pl-safe-left", "pr-safe-right"])
      expect(tag).toContain(c)
    // An open mega menu goes above the page's sticky bars, which share the header's layer and come later.
    expect(tag).toContain("has-[[data-slot=mega-nav-shell][data-open]]:z-overlay")
    // The page runs on under the header (Joey, 2026-10-27): no rule between them.
    expect(tag).not.toMatch(/\bborder-(b|border)\b/)
    expect(tag).not.toContain("material-thin")
    expect(tag).toContain('data-slot="site-header"')
    const layer = out.match(/<span[^>]*data-slot="site-header-material"[^>]*>/)?.[0] ?? ""
    for (const c of ["absolute", "inset-0", "material-thin", "border-0!", "inset-shadow-none!", "pointer-events-none"])
      expect(layer).toContain(c)
    expect(layer).toContain('aria-hidden="true"')
    // A cropped panel keeps the solid material. A list uses the fade.
    expect(out).not.toContain('data-slot="site-header-fade"')
  })

  test("search is a ghost icon button at every width, set apart from the menu by a separator", () => {
    const out = header("en")
    const search = out.match(/<button[^>]*data-slot="header-search"[^>]*>/)?.[0] ?? ""
    expect(search).toContain('data-icon-only="true"')
    expect(search).toContain('data-variant="ghost"')
    expect(search).toContain('aria-label="Search')
    expect(out).not.toMatch(/<span class="hidden xl:inline">/)
    const bar = out.slice(out.indexOf('data-slot="mega-nav-bar"'), out.indexOf('role="region"'))
    const separator = bar.search(/data-orientation="vertical"/)
    expect(separator).toBeGreaterThan(bar.indexOf(">Templates<"))
    expect(separator).toBeLessThan(bar.indexOf('data-slot="header-search"'))
  })
})

describe("header controls in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => {}
    globalThis.ResizeObserver ??= HeaderResizeObserver
  })

  beforeEach(() => {
    window.innerWidth = 1280
    window.matchMedia = (query: string) => new HeaderMediaQueryList(query, () => false)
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

  test("over the homepage hero the header is clear until the page scrolls", async () => {
    pathname = "/"
    await act(async () => root.render(<SiteHeaderFrame><p>row</p></SiteHeaderFrame>))
    const el = container.querySelector("header")!
    // The homepage glass fades out below the header (Joey, 2026-10-30): blur layers and a tint, no hard-edged material.
    const layer = el.querySelector('[data-slot="site-header-fade"]')!
    expect(el.querySelector('[data-slot="site-header-material"]')).toBeNull()
    expect(layer.querySelectorAll('[data-slot="site-header-fade-blur"]')).toHaveLength(2)
    expect(layer.querySelectorAll('[data-slot="site-header-fade-tint"]')).toHaveLength(1)
    const before = el.className
    try {
      expect(el.hasAttribute("data-overlay")).toBe(true)
      expect(layer.className).toContain("opacity-0")
      Object.defineProperty(window, "scrollY", { value: 40, configurable: true })
      await act(async () => window.dispatchEvent(new Event("scroll")))
      expect(el.hasAttribute("data-overlay")).toBe(false)
      expect(layer.className).toContain("opacity-100")
      expect(el.className).toBe(before)
    } finally {
      Object.defineProperty(window, "scrollY", { value: 0, configurable: true })
    }
  })

  test("a list scrolls under the header fade, and a cropped panel keeps the solid bar", async () => {
    for (const path of ["/", "/components", "/components/button", "/vi/components", "/vi/components/button", "/pricing", "/terms", "/privacy"]) {
      pathname = path
      await act(async () => root.render(<SiteHeaderFrame><p>row</p></SiteHeaderFrame>))
      expect(container.querySelector('[data-slot="site-header-fade"]'), path).not.toBeNull()
      expect(container.querySelector('[data-slot="site-header-material"]'), path).toBeNull()
    }
    pathname = "/components"
    await act(async () => root.render(<SiteHeaderFrame><p>row</p></SiteHeaderFrame>))
    const list = container.querySelector("header")!
    expect(list.hasAttribute("data-overlay")).toBe(true)
    try {
      Object.defineProperty(window, "scrollY", { value: 40, configurable: true })
      await act(async () => window.dispatchEvent(new Event("scroll")))
      expect(list.hasAttribute("data-overlay")).toBe(false)
      expect(list.querySelector('[data-slot="site-header-fade"]')!.className).toContain("opacity-100")
    } finally {
      Object.defineProperty(window, "scrollY", { value: 0, configurable: true })
    }
    for (const path of ["/docs/tokens", "/docs/installation"]) {
      pathname = path
      await act(async () => root.render(<SiteHeaderFrame><p>row</p></SiteHeaderFrame>))
      expect(container.querySelector('[data-slot="site-header-fade"]'), path).not.toBeNull()
    }
    for (const path of ["/favorites"]) {
      pathname = path
      await act(async () => root.render(<SiteHeaderFrame><p>row</p></SiteHeaderFrame>))
      expect(container.querySelector('[data-slot="site-header-fade"]'), path).toBeNull()
      expect(container.querySelector('[data-slot="site-header-material"]'), path).not.toBeNull()
    }
  })

  test("one pill marks the current section", async () => {
    pathname = "/components/button"
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth")
    const left = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetLeft")
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => 80 })
    Object.defineProperty(HTMLElement.prototype, "offsetLeft", { configurable: true, get: () => 16 })
    try {
      await act(async () => root.render(<SiteNav lang="en" dict={en.header} label="Main" />))
      expect(container.querySelectorAll('[data-slot="site-nav-pill"]')).toHaveLength(1)
      expect(container.querySelector('[aria-current="page"]')!.textContent).toBe("Components")
    } finally {
      if (width) Object.defineProperty(HTMLElement.prototype, "offsetWidth", width)
      if (left) Object.defineProperty(HTMLElement.prototype, "offsetLeft", left)
    }
  })

  test("the section of a page on its way is current at once, and the route's again if the change is dropped", async () => {
    pathname = "/docs/tokens"
    try {
      pendingHref = "/components/button"
      await act(async () => root.render(<SiteNav lang="en" dict={en.header} label="Main" />))
      expect(container.querySelector('[aria-current="page"]')!.textContent).toBe("Components")
      pendingHref = null
      await act(async () => root.render(<SiteNav lang="en" dict={en.header} label="Main" />))
      expect(container.querySelector('[aria-current="page"]')!.textContent).toBe("Docs")
      pendingHref = "/vi/components"
      pathname = "/vi/docs/tokens"
      await act(async () => root.render(<SiteNav lang="vi" dict={vi_.header} label="Main" />))
      expect(container.querySelector('a[href="/vi/components"]')!.getAttribute("aria-current")).toBe("page")
    } finally {
      pendingHref = null
    }
  })

  test("the docs sidebar marks a clicked page current while it loads, and keeps its mark for a page it does not list", async () => {
    const shell = () => <DocsShell nav={navFor("en", en)} label="Docs" menuLabel="Docs menu" copyPage={null}><p>Page</p></DocsShell>
    const current = () => [...container.querySelectorAll('[data-slot="sidebar-item"][aria-current="page"]')].map((a) => a.getAttribute("href"))
    pathname = "/docs/tokens"
    try {
      pendingHref = "/docs/installation"
      await act(async () => root.render(shell()))
      expect(current()).toEqual(["/docs/installation"])
      pendingHref = "/components/button"
      await act(async () => root.render(shell()))
      expect(current()).toEqual(["/docs/tokens"])
      pendingHref = null
      await act(async () => root.render(shell()))
      expect(current()).toEqual(["/docs/tokens"])
    } finally {
      pendingHref = null
    }
  })

  test("the prerendered English path marks the current section", async () => {
    pathname = "/en/components/button"
    await act(async () => root.render(<SiteNav lang="en" dict={en.header} label="Main" />))
    expect(container.querySelector('a[href="/components"]')!.getAttribute("aria-current")).toBe("page")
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

  test("the docs sidebar lists the guides, and the components library has none", async () => {
    const shell = () => <DocsShell nav={navFor("en", en)} label="Docs" menuLabel="Docs menu" copyPage={null}><p>Page</p></DocsShell>
    pathname = "/docs/tokens"
    await act(async () => root.render(shell()))
    expect(container.querySelector('a[href="/docs/installation"]')).not.toBeNull()
    expect(container.querySelector('a[href^="/components/"]')).toBeNull()
    expect(container.querySelectorAll('[data-slot="sidebar-group-trigger"]')).toHaveLength(0)
    pathname = "/vi/docs/tokens"
    await act(async () => root.render(<DocsShell nav={navFor("vi", vi_)} label="Tài liệu" menuLabel="Menu tài liệu" copyPage={null}><p>Page</p></DocsShell>))
    expect(container.querySelector('a[href="/vi/docs/installation"]')).not.toBeNull()
  })

  // The language is a Select (Joey, 2026-10-29): picked with the keyboard, as jsdom has no pointer layout.
  const pickLanguage = async (key: "ArrowDown" | "ArrowUp") => {
    Element.prototype.scrollIntoView ??= () => {}
    Element.prototype.hasPointerCapture ??= () => false
    const trigger = container.querySelector<HTMLElement>('[data-slot="select-trigger"]')!
    const keydown = (target: Element, k: string) =>
      act(async () => {
        target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
    await act(async () => trigger.focus())
    await keydown(trigger, "Enter")
    const options = [...document.querySelectorAll('[role="option"]')].map((o) => [o.textContent, o.getAttribute("lang")])
    await keydown(document.activeElement!, key)
    await keydown(document.activeElement!, "Enter")
    return { trigger, options }
  }

  test("the language switch saves a cookie and goes to the same page in the other language", async () => {
    await act(async () => root.render(<LanguageSwitch lang="en" dict={en.header} />))
    const { trigger, options } = await pickLanguage("ArrowDown")
    expect(trigger.getAttribute("aria-label")).toBe("Language")
    expect(options).toEqual([
      ["English", "en"],
      ["Tiếng Việt", "vi"],
    ])
    expect(document.cookie).toContain("werewolf-lang=vi")
    expect(push).toHaveBeenCalledWith("/vi/docs/tokens")
  })

  test("the Pro link saves the page language before leaving this app", async () => {
    pathname = "/vi/components"
    document.cookie = "werewolf-lang=en; path=/"
    await act(async () => root.render(<SiteNav lang="vi" dict={vi_.header} label="Main" />))
    await act(async () => {
      const link = container.querySelector('a[href="/pro/vi"]')!
      link.addEventListener("click", (event) => event.preventDefault())
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))
    })
    expect(document.cookie).toContain("werewolf-lang=vi")
  })

  test("a navigation puts the stored theme back without rewriting the saved choice", async () => {
    const raw = JSON.stringify({ theme: "light", accent: "", tint: null, radius: "", css: ".pin{}" })
    localStorage.setItem(PREFS_KEY, raw)
    document.documentElement.removeAttribute("data-theme")
    pathname = "/components"
    await act(async () => root.render(<PrefsSync lang="en" />))
    expect(document.documentElement.getAttribute("data-theme")).toBe("light")
    expect(document.getElementById(PREFS_STYLE_ID)!.textContent).toBe(".pin{}")
    expect(localStorage.getItem(PREFS_KEY)).toBe(raw)
    expect(document.cookie).toContain("werewolf-lang=en")
    document.documentElement.setAttribute("data-theme", "dark")
    pathname = "/vi/components"
    await act(async () => root.render(<PrefsSync lang="vi" />))
    expect(document.documentElement.getAttribute("data-theme")).toBe("light")
    expect(document.cookie).toContain("werewolf-lang=vi")
    expect(localStorage.getItem(PREFS_KEY)).toBe(raw)
  })

  test("from Vietnamese it goes back to the unprefixed English page", async () => {
    pathname = "/vi/components/button"
    await act(async () => root.render(<LanguageSwitch lang="vi" dict={vi_.header} />))
    const { trigger } = await pickLanguage("ArrowUp")
    expect(trigger.getAttribute("aria-label")).toBe("Ngôn ngữ")
    expect(push).toHaveBeenCalledWith("/components/button")
  })

  const openPanel = async () => {
    await press(container.querySelector('button[aria-label="Theme"]')!)
    await settle()
    return document.querySelector('[data-slot="theme-panel"]')!
  }
  const stored = () => JSON.parse(localStorage.getItem(PREFS_KEY)!)
  const style = () => document.getElementById(PREFS_STYLE_ID)!.textContent!

  test("the sheet holds mode, accent, gray tint, radius, export and reset, and no density", async () => {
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
    // From md up the sheet slides from the left, its trigger's edge, and scrolls itself, so Reset stays in reach on short screens.
    expect(panel.getAttribute("data-side")).toBe("left")
    expect(panel.classList).toContain("overflow-y-auto")
  })

  test("below md the theme sheet slides from the bottom, capped to the screen", async () => {
    window.innerWidth = 375
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = await openPanel()
    expect(panel.getAttribute("data-side")).toBe("bottom")
    // As tall as the screen less a gap; the header with the close button stays put while the body scrolls.
    expect(panel.classList).toContain("max-h-[calc(100dvh-var(--spacing-3xl))]")
    expect(panel.querySelector('[data-slot="mobile-sheet-handle"]')).not.toBeNull()
    expect(panel.querySelector('[data-slot="mobile-sheet-close"]')!.getAttribute("aria-label")).toBe("Close")
    expect(panel.querySelector('[data-slot="mobile-sheet-body"]')!.classList).toContain("overflow-y-auto")
  })

  test("the mobile menu hands over to the theme sheet, so only one sheet is open", async () => {
    window.innerWidth = 375
    await act(async () => root.render(<MobileMenu lang="en" dict={en} />))
    await press(container.querySelector('button[aria-label="Open navigation"]')!)
    await settle()
    const menu = document.querySelector('[data-slot="mobile-menu"]')!
    expect(menu.getAttribute("data-side")).toBe("bottom")
    for (const text of ["Docs", "Components", "Templates", "Theme", "Get started"]) expect(menu.textContent).toContain(text)
    await press(menu.querySelector('[data-slot="mobile-menu-theme"]')!)
    await settle()
    expect(document.querySelector('[data-slot="mobile-menu"]')).toBeNull()
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    expect(document.querySelector('[data-slot="theme-panel"]')!.getAttribute("data-side")).toBe("bottom")
  })

  test("the accent picker sits in the sheet, with no second layer to open", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = await openPanel()
    expect(panel.querySelector('[data-slot="color-picker-trigger"]')).toBeNull()
    const group = panel.querySelector('[data-slot="color-picker-content"]')!
    expect(group.getAttribute("data-variant")).toBe("inline")
    expect(group.getAttribute("role")).toBe("group")
    expect(group.getAttribute("aria-label")).toBe("Accent color")
    expect(panel.querySelector('[data-slot="color-picker-area"]')).not.toBeNull()
    expect(panel.querySelector('[data-slot="color-picker-hue"]')).not.toBeNull()
  })

  test("a radius level re-themes the page and is saved", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = await openPanel()
    await press(panel.querySelector('[aria-label="Round"]')!)
    await settle()
    expect(stored().radius).toBe("round")
    expect(style()).toContain("--radius-element:24px")
    expect(style()).toContain("--radius-page:32px")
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
    const group = document.querySelector('[data-slot="color-picker-content"]')!
    expect(group.getAttribute("aria-label")).toBe("Accent color")
    // The default accent is flipped in dark mode, so the sheet already explains it.
    expect(document.querySelector('[data-slot="accent-used"]')?.textContent).toContain("Flipped for dark mode so it stays visible.")
    const input = document.querySelector('[data-slot="color-picker-hex"] input') as HTMLInputElement
    await type(input, "e5484d")
    await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    await settle()
    expect(style()).toContain("--color-accent")
    expect(stored().accent).toBe(hex("e5484d"))
    expect(stored().css).toBe(style())
    expect(group.getAttribute("aria-label")).toBe("Accent color")
    expect(document.documentElement.hasAttribute("data-theme-dragging")).toBe(false)
  })

  test("Escape closes the theme sheet; the picker inside is inline, so the sheet is the only layer", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    // Cancelable like a real key press, so a layer can refuse to close.
    const escape = async () => {
      await act(async () => {
        ;(document.activeElement ?? document.body).dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
        )
      })
    }
    await openPanel()
    expect(document.querySelector('[data-slot="theme-panel"]')!.querySelector('[data-slot="color-picker-area"]')).not.toBeNull()
    await escape()
    expect(document.querySelector('[data-slot="theme-panel"]')).toBeNull()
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
    window.matchMedia = (query: string) =>
      new HeaderMediaQueryList(query, () => light, (fn) => {
        listener = fn
      })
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
