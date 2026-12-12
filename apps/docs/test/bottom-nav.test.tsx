// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test } from "vitest"

import spec from "../../../components/bottom-nav.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  BottomNav,
  BottomNavItem,
  bottomNavClassName,
  bottomNavIconClassName,
  bottomNavItemClassName,
  bottomNavLabelClassName,
  bottomNavListClassName,
  bottomNavIndicatorClassName,
  bottomNavBadgeClassName,
} from "@/registry/werewolf/ui/bottom-nav"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const bottomNavSpec = spec as ComponentSpec

function Demo(props: React.ComponentProps<typeof BottomNav>) {
  return (
    <BottomNav {...props}>
      <BottomNavItem href="/" icon={<span>H</span>} activeIcon={<span>HF</span>} label="Home" active />
      <BottomNavItem href="/search" icon={<span>S</span>} activeIcon={<span>SF</span>} label="Search" />
      <BottomNavItem href="/inbox" icon={<span>I</span>} activeIcon={<span>IF</span>} label="Inbox" count={3} />
    </BottomNav>
  )
}

describe("BottomNav markup", () => {
  test("renders a named navigation landmark with an active link and text labels", () => {
    const out = renderToStaticMarkup(<Demo />)
    expect(out).toContain('<nav data-slot="bottom-nav" aria-label="Main"')
    expect(out).toContain('class="fixed inset-x-0 bottom-0 z-sticky')
    expect(out).toContain('md:hidden')
    expect(out).toContain('aria-current="page"')
    expect(out).toContain('data-active="true"')
    expect(out).toContain("HF")
    expect(out).toContain('aria-label="Inbox, 3 new"')
    expect(out).toContain('aria-hidden="true"')
    expect(out).toContain("Home")
    expect(out).toContain("Search")
  })

  test("an item with an active icon keeps both icons stacked and cross-fades between them", () => {
    const container = document.createElement("div")
    container.innerHTML = renderToStaticMarkup(<Demo />)
    const [home, search] = [...container.querySelectorAll('[data-slot="bottom-nav-icons"]')]
    expect(home.className.split(" ")).toEqual(expect.arrayContaining(["grid", "*:col-start-1", "*:row-start-1", "*:transition-opacity"]))
    const shown = (icons: Element) => [...icons.children].filter((icon) => !icon.classList.contains("opacity-0")).map((icon) => icon.textContent)
    expect(shown(home)).toEqual(["HF"])
    expect(shown(search)).toEqual(["S"])
  })

  test("a controlled href wins over item active defaults", () => {
    const out = renderToStaticMarkup(<Demo value="/inbox" />)
    expect(out).toMatch(/<a(?=[^>]*data-slot="bottom-nav-item")(?=[^>]*href="\/inbox")(?=[^>]*aria-current="page")[^>]*>/)
    expect(out).not.toMatch(/<a(?=[^>]*data-slot="bottom-nav-item")(?=[^>]*href="\/")(?=[^>]*aria-current="page")[^>]*>/)
  })

  test("hidden labels keep destination names and count announcements", () => {
    const container = document.createElement("div")
    container.innerHTML = renderToStaticMarkup(<Demo showLabels={false} value="/inbox" />)
    const labels = [...container.querySelectorAll('[data-slot="bottom-nav-label"]')]
    expect(labels.map((label) => label.textContent)).toEqual(["Home", "Search", "Inbox"])
    expect(labels.every((label) => label.classList.contains("sr-only"))).toBe(true)
    expect(container.querySelector('a[href="/inbox"]')?.getAttribute("aria-label")).toBe("Inbox, 3 new")
    expect(container.querySelector('a[href="/inbox"]')?.getAttribute("aria-current")).toBe("page")
    expect(container.querySelector("nav")?.hasAttribute("showLabels")).toBe(false)
  })

  test("a dot marks new activity and is read through dotLabel", () => {
    const container = document.createElement("div")
    container.innerHTML = renderToStaticMarkup(
      <BottomNav dotLabel={(label) => `${label}, mới`}>
        <BottomNavItem href="/" icon={<span>H</span>} activeIcon={<span>HF</span>} label="Home" active />
        <BottomNavItem href="/search" icon={<span>S</span>} activeIcon={<span>SF</span>} label="Search" dot />
        <BottomNavItem href="/inbox" icon={<span>I</span>} activeIcon={<span>IF</span>} label="Inbox" />
      </BottomNav>,
    )
    const search = container.querySelector('a[href="/search"]')!
    expect(search.getAttribute("aria-label")).toBe("Search, mới")
    const dot = search.querySelector('[data-slot="bottom-nav-dot"]')!
    expect(dot.getAttribute("aria-hidden")).toBe("true")
    expect(dot.classList.contains("bg-danger")).toBe(true)
    expect(container.querySelector('a[href="/inbox"]')?.hasAttribute("aria-label")).toBe(false)
  })

  test("the default dotLabel reads the destination as new", () => {
    const out = renderToStaticMarkup(
      <BottomNav>
        <BottomNavItem href="/" icon={<span>H</span>} activeIcon={<span>HF</span>} label="Home" active />
        <BottomNavItem href="/search" icon={<span>S</span>} activeIcon={<span>SF</span>} label="Search" dot />
        <BottomNavItem href="/inbox" icon={<span>I</span>} activeIcon={<span>IF</span>} label="Inbox" />
      </BottomNav>,
    )
    expect(out).toContain('aria-label="Search, new"')
  })

  test("a count beats the dot, both in what is drawn and in the name", () => {
    const container = document.createElement("div")
    container.innerHTML = renderToStaticMarkup(
      <BottomNav>
        <BottomNavItem href="/" icon={<span>H</span>} activeIcon={<span>HF</span>} label="Home" active />
        <BottomNavItem href="/inbox" icon={<span>I</span>} activeIcon={<span>IF</span>} label="Inbox" count={3} dot />
        <BottomNavItem href="/search" icon={<span>S</span>} activeIcon={<span>SF</span>} label="Search" count={0} dot />
      </BottomNav>,
    )
    const inbox = container.querySelector('a[href="/inbox"]')!
    expect(inbox.getAttribute("aria-label")).toBe("Inbox, 3 new")
    expect(inbox.querySelector('[data-slot="bottom-nav-dot"]')).toBeNull()
    expect(inbox.textContent).toContain("3")
    const search = container.querySelector('a[href="/search"]')!
    expect(search.getAttribute("aria-label")).toBe("Search, new")
    expect(search.querySelector('[data-slot="bottom-nav-dot"]')).not.toBeNull()
  })

  test("an item has no hover or active-press overlay; hover recolors the label and icon of an unselected item on a fine pointer", () => {
    expect(bottomNavItemClassName).not.toMatch(/(?:^|\s)(?:hover|active):overlay-/)
    expect(bottomNavItemClassName).toContain("motion-safe:active:scale-pressed")
    expect(bottomNavItemClassName).toContain("focus-visible:focus-ring")
    expect(bottomNavLabelClassName).toMatch(/pointer-fine:[^ ]*hover[^ ]*:text-text-primary/)
    expect(bottomNavIconClassName).toMatch(/pointer-fine:[^ ]*hover[^ ]*:\[&_svg\]:text-icon-primary/)
    // The hover classes never apply to the selected item.
    for (const name of [bottomNavLabelClassName, bottomNavIconClassName]) {
      for (const token of name.split(" ").filter((c) => c.includes("hover"))) expect(token).toMatch(/not-in-data-active|not-data-active/)
    }
  })

  test("the counter uses a solid status fill", () => {
    const container = document.createElement("div")
    container.innerHTML = renderToStaticMarkup(<Demo />)
    const badge = container.querySelector('[data-slot="badge"]')
    expect(badge?.classList.contains("bg-danger")).toBe(true)
    expect(badge?.classList.contains("text-text-on-danger")).toBe(true)
  })

  test("every example renders from the component scope", () => {
    for (const example of bottomNavSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: { ...exampleHandlers, destination: "#home" } })}</>)
      expect(out, example.title).toContain('data-slot="bottom-nav"')
      expect(out, example.title).toContain('aria-current="page"')
    }
  })
})

describe("BottomNav asChild", () => {
  let container: HTMLDivElement
  let root: Root

  afterEach(async () => {
    if (root) await act(async () => root.unmount())
    container?.remove()
  })

  test("applies the destination behavior and styles to the supplied link", async () => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () =>
      root.render(
        <BottomNav showLabels={false}>
          <BottomNavItem href="/search" icon={<span>Search icon</span>} activeIcon={<span>Search filled</span>} label="Search" asChild>
            <a href="/search">Router link</a>
          </BottomNavItem>
        </BottomNav>
      )
    )
    const link = container.querySelector('a[data-slot="bottom-nav-item"]')
    expect(link?.getAttribute("href")).toBe("/search")
    expect(link?.textContent).toContain("Search")
    expect(link?.textContent).toContain("Search icon")
    expect(link?.querySelector('[data-slot="bottom-nav-label"]')?.classList.contains("sr-only")).toBe(true)
  })

  test("labels can be switched off and back on without changing selection", async () => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    for (const showLabels of [true, false, true]) {
      await act(async () => root.render(<Demo showLabels={showLabels} value="/search" />))
      const labels = [...container.querySelectorAll('[data-slot="bottom-nav-label"]')]
      expect(labels).toHaveLength(3)
      expect(labels.every((label) => label.classList.contains("sr-only") === !showLabels)).toBe(true)
      expect(container.querySelector('a[aria-current="page"]')?.getAttribute("href")).toBe("/search")
    }
  })

  test("one persistent pill follows controlled selection and disappears with no current destination", async () => {
    // jsdom has no layout: each link is 90px wide, side by side, so the pill can measure the current one.
    const LAYOUT = ["offsetLeft", "offsetWidth", "offsetHeight", "offsetParent"] as const
    const original = LAYOUT.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
    const isLink = (el: HTMLElement) => el.dataset.slot === "bottom-nav-item"
    const indexOf = (el: HTMLElement) => [...(el.closest("ul")?.querySelectorAll('[data-slot="bottom-nav-item"]') ?? [])].indexOf(el)
    const layout: Record<(typeof LAYOUT)[number], (el: HTMLElement) => unknown> = {
      offsetLeft: (el) => (isLink(el) ? indexOf(el) * 90 : 0),
      offsetWidth: (el) => (isLink(el) ? 90 : 0),
      offsetHeight: (el) => (isLink(el) ? 44 : 0),
      offsetParent: (el) => el.closest("ul"),
    }
    for (const name of LAYOUT)
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get(this: HTMLElement) { return layout[name](this) } })
    try {
      container = document.createElement("div")
      document.body.append(container)
      root = createRoot(container)
      await act(async () => root.render(<Demo value="/search" />))
      const pill = container.querySelector<HTMLElement>('[data-slot="bottom-nav-indicator"]')
      expect(pill).toBeTruthy()
      expect(pill?.style.translate).toBe("90px 0px")
      expect(pill?.style.width).toBe("90px")
      await act(async () => root.render(<Demo value="/inbox" />))
      expect(container.querySelector('[data-slot="bottom-nav-indicator"]')).toBe(pill)
      expect(pill?.style.translate).toBe("180px 0px")
      expect(pill?.style.transition).toBe("")
      expect(pill?.getAttribute("aria-hidden")).toBe("true")
      await act(async () => root.render(<Demo value="/missing" />))
      expect(container.querySelector('[data-slot="bottom-nav-indicator"]')).toBeNull()
    } finally {
      for (const [name, descriptor] of original) if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
    }
  })
})

describe("BottomNav matches components/bottom-nav.spec.json", () => {
  test("every bound token is present on its part", () => {
    const host = document.createElement("div")
    host.innerHTML = renderToStaticMarkup(
      <BottomNav>
        <BottomNavItem href="/" icon={<span>H</span>} activeIcon={<span>HF</span>} label="Home" active />
        <BottomNavItem href="/search" icon={<span>S</span>} activeIcon={<span>SF</span>} label="Search" dot />
        <BottomNavItem href="/inbox" icon={<span>I</span>} activeIcon={<span>IF</span>} label="Inbox" />
      </BottomNav>,
    )
    const byPart: Record<string, Set<string>> = {
      dot: new Set(host.querySelector('[data-slot="bottom-nav-dot"]')!.classList),
      root: new Set(bottomNavClassName.split(/\s+/)),
      list: new Set(host.querySelector('[data-slot="bottom-nav-list"]')!.classList),
      indicator: new Set(bottomNavIndicatorClassName.split(/\s+/)),
      badge: new Set(bottomNavBadgeClassName.split(/\s+/)),
      item: new Set(bottomNavItemClassName.split(/\s+/)),
      icon: new Set(bottomNavIconClassName.split(/\s+/)),
      label: new Set(bottomNavLabelClassName.split(/\s+/)),
    }
    const missing = bindingsFor(bottomNavSpec, {})
      .filter((binding) => !byPart[binding.part]?.has(binding.className))
      .map((binding) => `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`)

    expect(missing).toEqual([])
  })
})
