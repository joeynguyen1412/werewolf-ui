// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { DashboardBlock } from "@/components/home/dashboard/blocks"
import { DASHBOARD_BLOCKS, formatMoney } from "@/components/home/dashboard/data"
import { HomeScene } from "@/components/home/home-scene"
import { homeCopy } from "@/lib/docs/home"
import { locales } from "@/lib/i18n"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const scene = (lang: "en" | "vi" = "en") => renderToStaticMarkup(<HomeScene lang={lang} copy={homeCopy(lang)} />)

describe("home scene", () => {
  test("hero, setup and comparison in that order, with one h1", () => {
    const html = scene()
    expect(html.match(/<h1/g)).toHaveLength(1)
    const order = ['id="hero-title"', 'id="setup"', 'id="compare-scene"', 'id="compare"'].map((id) => html.indexOf(id))
    expect(order.every((at) => at > 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(html).toContain('data-slot="copy-prompt"')
  })

  test("six different blocks, each once in the bento, in fan order", () => {
    const html = scene()
    const bento = html.slice(html.indexOf('data-slot="setup-bento"'), html.indexOf('id="compare-scene"'))
    const ids = [...bento.matchAll(/data-slot="dashboard-block" data-block="([a-z]+)"/g)].map((m) => m[1])
    expect(ids).toEqual([...DASHBOARD_BLOCKS])
    expect(new Set(ids).size).toBe(6)
    expect(bento.match(/data-slot="scene-block"/g)).toHaveLength(6)
    // A picture of a dashboard: hidden from screen readers and out of the tab order.
    expect(bento).toMatch(/^data-slot="setup-bento"/)
    expect(html).toMatch(/aria-hidden="true" inert="" data-slot="setup-bento"/)
  })

  test("the pinned parts are styled only under the pin variant, so the plain sections need no script", () => {
    const html = scene()
    expect(html).toContain("pin:sticky")
    expect(html).toContain("pin:h-[calc((100dvh-var(--site-header-height,0px))*5.4)]")
    // The pinned frame and its comparison are hidden outside the pin; the plain comparison is hidden inside it.
    expect(html).toMatch(/<div class="hidden pin:absolute pin:inset-0 pin:block">/)
    expect(html).toMatch(/<section aria-labelledby="compare" class="pin:hidden">/)
    const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8")
    expect(css).toContain(
      "@custom-variant pin (@media (width >= 64rem) and (height >= 40rem) and (prefers-reduced-motion: no-preference));",
    )
  })

  test("phones swipe the six blocks in the hero, and setup is only the prompt", () => {
    const html = scene()
    const row = html.match(/<div data-slot="hero-cards" aria-hidden="true" tabindex="-1" class="([^"]*)">/)!
    for (const cls of ["snap-x", "overflow-x-auto", "md:hidden"]) expect(row[1]).toContain(cls)
    const cards = html.slice(row.index!, html.indexOf('id="setup"'))
    expect([...cards.matchAll(/data-block="([a-z]+)"/g)].map((m) => m[1])).toEqual([...DASHBOARD_BLOCKS])
    expect(cards.match(/<div inert="" class="[^"]*snap-center/g)).toHaveLength(6)
    expect(html).toMatch(/data-slot="setup-bento" class="hidden [^"]*md:grid/)
    expect(html.indexOf('data-slot="hero-cards"')).toBeLessThan(html.indexOf('id="setup"'))
  })

  test("a fan card rises above the others under the pointer", () => {
    const html = scene()
    expect(html).toContain("pin:data-hover:-translate-y-(--spacing-lg)")
    expect(html).toContain("pin:group-data-hover/block:shadow-high")
  })

  test("the dashboard sits in the site's layout: content in one floating panel on the gray canvas", () => {
    const html = scene()
    expect(html).toMatch(/data-slot="dashboard-shell"[^>]*class="[^"]*bg-background-sunken/)
    expect(html).toMatch(/data-slot="dashboard-panel" class="[^"]*rounded-page[^"]*bg-background-page[^"]*shadow-low/)
  })

  test("the dashboard copy is complete in both languages and holds no prices", () => {
    for (const lang of locales) {
      const d = homeCopy(lang).dashboard
      expect(d.nav).toHaveLength(6)
      expect(d.revenue.ranges).toHaveLength(3)
      expect(Object.keys(d.orders.statuses)).toEqual(["paid", "due", "refunded"])
      expect(JSON.stringify(d)).not.toMatch(/\$\d/)
    }
  })

  test("money follows the language", () => {
    expect(formatMoney("en", 48210)).toBe("$48,210")
    expect(formatMoney("en", 64.5)).toBe("$64.50")
    expect(formatMoney("vi", 48210)).toMatch(/^48\.210\s?US\$$/)
  })

  test("blocks use real components and only token colors", () => {
    const c = homeCopy("en").dashboard
    const html = DASHBOARD_BLOCKS.map((id) => renderToStaticMarkup(<DashboardBlock id={id} lang="en" copy={c} />)).join("")
    for (const slot of ["data-trend", "table", "badge", "avatar", "progress", "calendar"])
      expect(html, slot).toContain(`data-slot="${slot}`)
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(/i)
    expect(html).toContain("var(--color-chart-1)")
  })
})

describe("pinned scene", () => {
  let container: HTMLDivElement
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes("64rem"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
    globalThis.IntersectionObserver ??= class {
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver
    container = document.createElement("div")
    document.body.append(container)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    container.remove()
  })

  test("once measured, the scene is ready and every block has a pose", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      top: 0,
      left: 0,
      width: 1440,
      height: 800,
    } as DOMRect)
    const root = createRoot(container)
    await act(async () => root.render(<HomeScene lang="en" copy={homeCopy("en")} />))
    expect(container.querySelector('[data-slot="home-scene"]')!.hasAttribute("data-ready")).toBe(true)
    const blocks = [...container.querySelectorAll<HTMLElement>('[data-slot="scene-block"]')]
    expect(blocks).toHaveLength(6)
    for (const block of blocks) {
      expect(block.style.transform).toContain("translate3d(")
      expect(block.dataset.phase).toBe("fan")
    }
    await act(async () => root.unmount())
  })
})
