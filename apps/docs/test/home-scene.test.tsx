// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { DashboardBlock } from "@/components/home/dashboard/blocks"
import { CRM_OWNERS, CRM_PIPELINE, CRM_TOTAL, CRM_TYPES, DASHBOARD_BLOCKS, formatNumber } from "@/components/home/dashboard/data"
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

  test("six different blocks, each once in the bento, in order", () => {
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

  test("the dashboard blocks are pictures of an app: no heading inside them joins the page outline", () => {
    for (const lang of locales) {
      const c = homeCopy(lang).dashboard
      for (const id of DASHBOARD_BLOCKS) {
        expect(renderToStaticMarkup(<DashboardBlock id={id} lang={lang} copy={c} />), `${lang} ${id}`).not.toMatch(/<h[1-6][\s>]/)
      }
    }
  })

  test("reduced motion on a wide screen: the six blocks stay in the hero's app frame and in the setup bento", () => {
    const html = scene()
    const frame = html.match(/<div data-slot="hero-frame" aria-hidden="true" inert="" class="([^"]*)">/)!
    for (const cls of ["hidden", "md:block", "aspect-4/5"]) expect(frame[1].split(" ")).toContain(cls)
    const cards = html.slice(frame.index!, html.indexOf('data-slot="hero-cards"'))
    expect([...cards.matchAll(/data-block="([a-z]+)"/g)].map((m) => m[1])).toEqual(
      DASHBOARD_BLOCKS.flatMap((id) => [id, id]),
    )
    // The copies in the frame are hidden only while the scene is pinned; reduced motion (still) shows them as they are.
    const copies = [...cards.matchAll(/<div data-seq="block" class="([^"]*pin:hidden[^"]*)"/g)].map((m) => m[1])
    expect(copies).toHaveLength(6)
    expect(html).not.toContain("hero-fan-still")
    // Setup keeps its bento beside the prompt (Joey): nothing hides it under reduced motion.
    expect(html).not.toContain("still:hidden")
    expect(html).toMatch(/data-slot="setup-bento" class="[^"]*md:grid/)
    const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8")
    expect(css).toContain(
      "@custom-variant still (@media (width >= 64rem) and (height >= 40rem) and (prefers-reduced-motion: reduce));",
    )
  })

  test("the pinned parts are styled only under the pin variant, so the plain sections need no script", () => {
    const html = scene()
    expect(html).toContain("pin:sticky")
    expect(html).toContain("pin:h-[calc((100dvh-var(--site-header-height,3.5rem))*5.4)]")
    // The pinned frame and its comparison are hidden outside the pin; the plain comparison is hidden inside it.
    expect(html).toMatch(/<div data-slot="compare-layer" class="pointer-events-none hidden pin:absolute pin:inset-0 pin:block">/)
    expect(html).toMatch(/<section aria-labelledby="compare" class="pin:hidden">/)
    const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8")
    expect(css).toContain(
      "@custom-variant pin (@media (width >= 64rem) and (height >= 40rem) and (prefers-reduced-motion: no-preference));",
    )
  })

  test("phones swipe the six blocks in the hero, and setup is only the prompt", () => {
    const html = scene()
    const row = html.match(/<div data-slot="hero-cards" data-seq="cards" aria-hidden="true" tabindex="-1" class="([^"]*)">/)!
    for (const cls of ["snap-x", "overflow-x-auto", "md:hidden"]) expect(row[1]).toContain(cls)
    const cards = html.slice(row.index!, html.indexOf('id="setup"'))
    expect([...cards.matchAll(/data-block="([a-z]+)"/g)].map((m) => m[1])).toEqual([...DASHBOARD_BLOCKS])
    expect(cards.match(/<div inert="" class="[^"]*snap-center/g)).toHaveLength(6)
    expect(html).toMatch(/data-slot="setup-bento" class="hidden [^"]*md:grid/)
    expect(html.indexOf('data-slot="hero-cards"')).toBeLessThan(html.indexOf('id="setup"'))
  })

  test("the pinned compare layer lets clicks through to the setup prompt under it", () => {
    expect(scene()).toMatch(/data-slot="compare-layer" class="pointer-events-none [^"]*pin:absolute pin:inset-0/)
  })

  test("the pinned setup layer lets clicks through to the hero actions under it", () => {
    const html = scene()
    expect(html).toMatch(/<section aria-labelledby="setup" class="pin:pointer-events-none pin:absolute pin:inset-0">/)
    expect(html).toMatch(/pin:pointer-events-none pin:h-full pin:py-xl/)
    // The prompt column covers the headline until the scene places it, so it stays invisible and click-through.
    expect(html).toMatch(/data-slot="setup-text"/)
    expect(html).toMatch(
      /pin:pointer-events-none pin:opacity-0 pin:group-data-ready\/scene:pointer-events-auto pin:group-data-ready\/scene:opacity-100/,
    )
    expect(html).not.toContain("will-change-transform")
  })

  test("the blocks take no pointer hover: they start in the hero frame and only follow the scroll", () => {
    const html = scene()
    expect(html).not.toContain("pin:data-hover")
    expect(html).not.toContain("group-data-hover/block")
    expect(html).toContain('data-phase="hero"')
  })

  test("the dashboard sits in the site's layout: content in one floating panel on the gray canvas", () => {
    const html = scene()
    expect(html).toMatch(/data-slot="dashboard-shell"[^>]*class="[^"]*bg-background-sunken/)
    expect(html).toMatch(/data-slot="dashboard-panel"[^>]*class="[^"]*rounded-page[^"]*bg-background-page/)
  })

  test("the CRM copy is complete in both languages and holds no prices", () => {
    for (const lang of locales) {
      const d = homeCopy(lang).dashboard
      expect(Object.keys(d.lists.items)).toHaveLength(9)
      expect(Object.keys(d.nav)).toHaveLength(8)
      expect(Object.keys(d.pipeline.statuses)).toEqual(CRM_PIPELINE.map((step) => step.status))
      expect(Object.keys(d.types.items)).toEqual(CRM_TYPES.map((item) => item.type))
      expect(d.contacts.showing).toContain("{n}")
      expect(JSON.stringify(d)).not.toMatch(/\$\d/)
    }
  })

  test("the cards agree: pipeline, types and owners each add up to every contact", () => {
    for (const list of [CRM_PIPELINE, CRM_TYPES, CRM_OWNERS])
      expect(list.reduce((sum, item) => sum + item.count, 0)).toBe(CRM_TOTAL)
  })

  test("numbers follow the language", () => {
    expect(formatNumber("en", 1284)).toBe("1,284")
    expect(formatNumber("vi", 1284)).toBe("1.284")
  })

  test("blocks use real components and only token colors", () => {
    const c = homeCopy("en").dashboard
    const html = DASHBOARD_BLOCKS.map((id) => renderToStaticMarkup(<DashboardBlock id={id} lang="en" copy={c} />)).join("")
    for (const slot of ["data-trend", "table", "badge", "avatar"])
      expect(html, slot).toContain(`data-slot="${slot}`)
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(/i)
    expect(html).toContain("bg-chart-1")
  })
})

const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]"
/**
 * What Tab visits, in order: focusable, not inert, not under a part the current layout hides. A group that hands
 * focus on to its current item (the agent toggle) counts as that item.
 */
/** Tab skips anything under `visibility: hidden`, which the scene sets inline as it plays. */
const invisible = (el: HTMLElement, root: HTMLElement) => {
  for (let node: HTMLElement | null = el; node && node !== root; node = node.parentElement)
    if (node.style.visibility === "hidden") return true
  return false
}
const tabOrder = (root: HTMLElement, hidden: string) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)]
    .filter((el) => el.tabIndex >= 0 && !el.closest("[inert], [hidden]") && !el.closest(hidden) && !invisible(el, root))
    .filter((el, _, all) => !all.some((other) => other !== el && el.contains(other)))
    .map((el) => el.querySelector<HTMLElement>('[aria-checked="true"]') ?? el)
    .map((el) => el.getAttribute("aria-label") ?? el.textContent!.trim())

describe("pinned scene", () => {
  let container: HTMLDivElement
  let pinned = true
  let scrolled = 0
  beforeEach(() => {
    pinned = true
    scrolled = 0
    Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrolled })
    window.scrollTo = vi.fn((options: ScrollToOptions) => {
      scrolled = options.top ?? 0
    }) as unknown as typeof window.scrollTo
    window.matchMedia = ((query: string) => ({
      matches: pinned && query.includes("64rem"),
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
      expect(block.dataset.phase).toBe("hero")
    }
    await act(async () => root.unmount())
  })

  /** One screen is 800px tall; the scene's root moves up as the page scrolls, everything else is a full screen. */
  const mockLayout = () =>
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const top = this.dataset.slot === "home-scene" ? -scrolled : 0
      return { top, left: 0, width: 1440, height: 800, right: 1440, bottom: top + 800 } as DOMRect
    })

  const mount = async () => {
    const root = createRoot(container)
    await act(async () => root.render(<HomeScene lang="en" copy={homeCopy("en")} />))
    return root
  }

  test("Tab goes from the hero to the setup requirements, the app tabs, the prompt and the slider, as in the plain sections", async () => {
    mockLayout()
    const copy = homeCopy("en")
    const expected = [copy.requirements.link, copy.migrate.label, "Claude Code", copy.prompt.copy, copy.intro.slider]
    const next = (order: string[]) => order.slice(order.indexOf("Browse components") + 1, order.indexOf("Browse components") + 6)

    const root = await mount()
    // Pinned, the plain comparison is display: none.
    const pinnedOrder = tabOrder(container, ".pin\\:hidden")
    expect(pinnedOrder).toContain("Browse components")
    expect(next(pinnedOrder)).toEqual(expected)
    await act(async () => root.unmount())

    pinned = false
    const plain = await mount()
    // Unpinned (reduced motion, small screens), everything marked `hidden` outside the pin is display: none.
    expect(next(tabOrder(container, ".hidden"))).toEqual(expected)
    await act(async () => plain.unmount())
  })

  test("Shift+Tab from the slider goes back through the prompt, the agent toggle, the app tabs and the setup requirements to the hero", async () => {
    mockLayout()
    const copy = homeCopy("en")
    const expected = [copy.prompt.copy, "Claude Code", copy.migrate.label, copy.requirements.link, "Browse components"]
    const back = (order: string[]) => {
      const at = order.indexOf(copy.intro.slider)
      return order.slice(Math.max(0, at - 5), at).reverse()
    }

    const root = await mount()
    // Tab forward lands on the slider, which brings the comparison in; the order going back is read from there.
    const slider = container.querySelector<HTMLElement>('[role="slider"]')!
    await act(async () => slider.focus())
    expect(document.activeElement).toBe(slider)
    expect(back(tabOrder(container, ".pin\\:hidden"))).toEqual(expected)
    await act(async () => root.unmount())

    pinned = false
    const plain = await mount()
    expect(back(tabOrder(container, ".hidden"))).toEqual(expected)
    await act(async () => plain.unmount())
  })

  test("focusing the prompt or the slider scrolls the scene to where it stands still and shows it", async () => {
    mockLayout()
    const root = await mount()
    const copyButton = [...container.querySelectorAll("button")].find((b) => b.textContent!.trim() === "Copy prompt")!
    const setupText = copyButton.closest<HTMLElement>('[data-slot="setup-text"]')!
    const slider = container.querySelector<HTMLElement>('[role="slider"]')!

    // At the top the setup text waits below the stage; focusing into it scrolls to the still part of the setup step.
    await act(async () => copyButton.focus())
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: expect.closeTo(980), behavior: "instant" })
    expect(setupText.style.visibility).not.toBe("hidden")
    expect(setupText.style.opacity).toBe("1")
    expect(document.activeElement).toBe(copyButton)

    // Already in place: Tab inside the prompt doesn't scroll again.
    const calls = vi.mocked(window.scrollTo).mock.calls.length
    await act(async () => container.querySelector<HTMLElement>('[data-slot="copy-prompt"] [tabindex="0"]')?.focus())
    expect(vi.mocked(window.scrollTo).mock.calls.length).toBe(calls)

    // The slider is in the tab order before the comparison arrives, and focusing it brings the comparison in.
    expect(slider.tabIndex).toBe(0)
    await act(async () => slider.focus())
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: expect.closeTo(3320), behavior: "instant" })
    expect(slider.closest("[data-dragging], .cursor-ew-resize")).not.toBeNull()
    expect(document.activeElement).toBe(slider)
    await act(async () => root.unmount())
  })

  test("the pinned frame is never read out, and the comparison title only once it has arrived", async () => {
    mockLayout()
    const root = await mount()
    const shell = container.querySelector<HTMLElement>('[data-slot="dashboard-shell"]')!
    const head = container.querySelector<HTMLElement>("#compare-scene")!.parentElement!
    expect(shell.getAttribute("aria-hidden")).toBe("true")
    expect(shell.hasAttribute("inert")).toBe(true)
    expect(head.style.opacity).toBe("0")
    expect(head.getAttribute("aria-hidden")).toBe("true")
    expect(head.hasAttribute("inert")).toBe(true)

    // Scroll to the end of the scene: the title is shown, so it is read out again.
    scrolled = 4.3 * 800
    await act(async () => {
      window.dispatchEvent(new Event("scroll"))
      await new Promise((done) => requestAnimationFrame(() => done(null)))
    })
    expect(head.style.opacity).toBe("1")
    expect(head.hasAttribute("aria-hidden")).toBe(false)
    expect(head.hasAttribute("inert")).toBe(false)
    expect(shell.getAttribute("aria-hidden")).toBe("true")

    // And back to the top: hidden again.
    scrolled = 0
    await act(async () => {
      window.dispatchEvent(new Event("scroll"))
      await new Promise((done) => requestAnimationFrame(() => done(null)))
    })
    expect(head.getAttribute("aria-hidden")).toBe("true")
    await act(async () => root.unmount())
  })

  test("a moving block is scaled, not resized, every frame", async () => {
    mockLayout()
    const root = await mount()
    const block = container.querySelector<HTMLElement>('[data-slot="scene-block"]')!
    const sizes = new Set<string>()
    const transforms = new Set<string>()
    // The first block's fly runs from 0.08 to 0.88; through its first half it keeps the bento layout size.
    for (const v of [0, 0.1, 0.2, 0.3, 0.4]) {
      scrolled = v * 800
      await act(async () => {
        window.dispatchEvent(new Event("scroll"))
        await new Promise((done) => requestAnimationFrame(() => done(null)))
      })
      sizes.add(`${block.style.width} ${block.style.height}`)
      transforms.add(block.style.transform)
    }
    expect(sizes.size).toBe(1)
    expect(transforms.size).toBe(5)
    expect(block.style.transform).toMatch(/scale\([\d.]+, [\d.]+\)$/)
    await act(async () => root.unmount())
  })
})
