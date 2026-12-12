// @vitest-environment jsdom
// The docs content area during a route change: the page on screen stays, a skeleton of the next page only after 150ms
// and for at least 300ms. useLinkStatus is stood in for, so the test drives "this link's page is on its way" by hand.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

const linkStatus = { pending: false }
vi.mock("next/link", () => ({ useLinkStatus: () => linkStatus }))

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
  })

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
})
