// @vitest-environment jsdom
// The docs content area during a route change: the page on screen stays, a skeleton of the next page only after 150ms
// and for at least 300ms. useLinkStatus is stood in for, so the test drives "this link's page is on its way" by hand.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

const linkStatus = { pending: false }
vi.mock("next/link", () => ({ useLinkStatus: () => linkStatus }))
const nav = { pathname: "/components/button" }
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }))

const { LinkPending, NavPendingContent, NavPendingProvider, skeletonKind, usePendingHref } = await import("@/components/nav-pending")

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("skeletonKind", () => {
  test("a component page gets the component skeleton, every other docs page the written-page one", () => {
    expect(skeletonKind("/components/button")).toBe("component")
    expect(skeletonKind("/vi/components/tabs")).toBe("component")
    expect(skeletonKind("/components")).toBe("doc")
    expect(skeletonKind("/docs/installation")).toBe("doc")
    expect(skeletonKind("/vi/docs/tokens")).toBe("doc")
  })
})

describe("NavPendingContent", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    vi.useFakeTimers()
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.useRealTimers()
    linkStatus.pending = false
    nav.pathname = "/components/button"
    window.matchMedia = originalMatchMedia
    HTMLElement.prototype.animate = originalAnimate
  })
  const originalMatchMedia = window.matchMedia
  const originalAnimate = HTMLElement.prototype.animate
  const motion = (reduce: boolean) => {
    window.matchMedia = ((query: string) => ({ matches: reduce && query.includes("reduce"), media: query })) as unknown as typeof window.matchMedia
  }

  const render = (href: string) =>
    act(() =>
      root.render(
        <NavPendingProvider>
          <LinkPending href={href} />
          <NavPendingContent loadingLabel="Loading page">
            <h1>Button</h1>
          </NavPendingContent>
        </NavPendingProvider>
      )
    )
  const content = () => container.querySelector<HTMLElement>('[data-slot="nav-content"]')!
  const skeleton = () => container.querySelector<HTMLElement>("[data-skeleton]")
  const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

  test("the navs read the page on its way until it arrives or the change is dropped", async () => {
    const seen: (string | null)[] = []
    const Reader = () => {
      seen.push(usePendingHref())
      return null
    }
    const show = () =>
      act(() =>
        root.render(
          <NavPendingProvider>
            <LinkPending href="/docs/tokens" />
            <Reader />
          </NavPendingProvider>
        )
      )
    show()
    expect(seen.at(-1)).toBeNull()
    linkStatus.pending = true
    show()
    expect(seen.at(-1)).toBe("/docs/tokens")
    linkStatus.pending = false
    show()
    expect(seen.at(-1)).toBeNull()
  })

  test("a fast change keeps the page, marked busy, and never shows a skeleton", async () => {
    render("/components/tabs")
    linkStatus.pending = true
    render("/components/tabs")
    expect(content().hidden).toBe(false)
    expect(content().getAttribute("aria-busy")).toBe("true")
    await advance(100)
    linkStatus.pending = false
    render("/components/tabs")
    await advance(500)
    expect(skeleton()).toBeNull()
    expect(content().hasAttribute("aria-busy")).toBe(false)
  })

  test("a slow change shows the next page's skeleton after 150ms, for at least 300ms, with a polite status", async () => {
    render("/components/tabs")
    linkStatus.pending = true
    render("/components/tabs")
    await advance(150)
    expect(skeleton()?.dataset.skeleton).toBe("component")
    expect(content().hidden).toBe(true)
    expect(container.querySelector('[role="status"]')?.textContent).toBe("Loading page")
    expect(container.querySelector('[data-slot="skeleton-group"]')?.getAttribute("aria-busy")).toBe("true")
    linkStatus.pending = false
    render("/components/tabs")
    await advance(250)
    expect(skeleton()).not.toBeNull()
    await advance(60)
    expect(skeleton()).toBeNull()
    expect(content().hidden).toBe(false)
  })

  test("a written docs page gets the doc skeleton", async () => {
    render("/docs/typography")
    linkStatus.pending = true
    render("/docs/typography")
    await advance(160)
    expect(skeleton()?.dataset.skeleton).toBe("doc")
  })

  test("the page on screen dims while the next one loads and comes back when it arrives", async () => {
    render("/components/tabs")
    expect(content().hasAttribute("data-pending")).toBe(false)
    expect(content().className).toContain("data-pending:opacity-pending")
    expect(content().className).toContain("data-pending:duration-medium")
    expect(content().className).toContain("motion-safe:transition-opacity")
    linkStatus.pending = true
    render("/components/tabs")
    expect(content().hasAttribute("data-pending")).toBe(true)
    await advance(150)
    // Behind the skeleton the page is hidden, not dimmed.
    expect(content().hasAttribute("data-pending")).toBe(false)
  })

  test("a page coming back from behind a skeleton fades in while the skeleton fades out over it", async () => {
    motion(false)
    render("/components/tabs")
    expect(content().hasAttribute("data-revealed")).toBe(false)
    linkStatus.pending = true
    render("/components/tabs")
    await advance(150)
    expect(container.querySelector('[data-slot="nav-skeleton"]')?.className).toContain("starting:opacity-0")
    linkStatus.pending = false
    render("/components/tabs")
    await advance(310)
    expect(content().hidden).toBe(false)
    expect(content().hasAttribute("data-revealed")).toBe(true)
    expect(content().className).toContain("data-revealed:starting:opacity-0")
    const leaving = container.querySelector<HTMLElement>('[data-slot="nav-skeleton-leaving"]')!
    expect(leaving.getAttribute("aria-hidden")).toBe("true")
    const layer = leaving.firstElementChild as HTMLElement
    expect(layer.className).toContain("animate-exit-fade")
    // Only one status is read out: the leaving copy is hidden from assistive tech.
    expect(container.querySelectorAll('[role="status"]').length).toBe(1)
    act(() => {
      layer.dispatchEvent(new Event("animationend", { bubbles: true }))
    })
    expect(container.querySelector('[data-slot="nav-skeleton-leaving"]')).toBeNull()
  })

  test("a missed animationend still clears the leaving skeleton", async () => {
    motion(false)
    render("/components/tabs")
    linkStatus.pending = true
    render("/components/tabs")
    await advance(150)
    linkStatus.pending = false
    render("/components/tabs")
    await advance(310)
    expect(container.querySelector('[data-slot="nav-skeleton-leaving"]')).not.toBeNull()
    await advance(200)
    expect(container.querySelector('[data-slot="nav-skeleton-leaving"]')).toBeNull()
  })

  test("under reduced motion the skeleton goes in one step", async () => {
    motion(true)
    render("/components/tabs")
    linkStatus.pending = true
    render("/components/tabs")
    await advance(150)
    linkStatus.pending = false
    render("/components/tabs")
    await advance(310)
    expect(skeleton()).toBeNull()
    expect(container.querySelector('[data-slot="nav-skeleton-leaving"]')).toBeNull()
  })

  test("a page that arrives without a skeleton fades in and rises, but never on the first paint or under reduced motion", async () => {
    const animate = vi.fn()
    HTMLElement.prototype.animate = animate as unknown as typeof HTMLElement.prototype.animate
    try {
      motion(false)
      render("/components/tabs")
      // jsdom does not inherit custom properties, so the tokens sit on the content area itself.
      content().style.setProperty("--duration-medium", "250ms")
      content().style.setProperty("--ease-enter", "cubic-bezier(0.05, 0.7, 0.1, 1)")
      content().style.setProperty("--spacing-sm", "8px")
      expect(animate).not.toHaveBeenCalled()
      nav.pathname = "/components/tabs"
      render("/components/tabs")
      expect(animate).toHaveBeenCalledTimes(1)
      const [keyframes, options] = animate.mock.calls[0]
      expect(keyframes[0].opacity).toBe(0)
      expect(keyframes[1].opacity).toBe(1)
      expect(options.duration).toBe(250)
      motion(true)
      nav.pathname = "/components/accordion"
      render("/components/tabs")
      expect(animate).toHaveBeenCalledTimes(1)
      expect(options.easing).toBe("cubic-bezier(0.05, 0.7, 0.1, 1)")
      expect(keyframes[0].translate).toBe("0 8px")
    } finally {
      HTMLElement.prototype.animate = originalAnimate
    }
  })
})
