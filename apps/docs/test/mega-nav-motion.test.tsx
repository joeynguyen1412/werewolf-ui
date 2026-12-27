// @vitest-environment jsdom
// The folder rail of the docs mega menu: one highlight slides to the folder under the pointer, moves at once when the
// keyboard drives it, and the pane that comes up fades in.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/tokens" }))
vi.mock("next/link", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/link")>()),
  useLinkStatus: () => ({ pending: false }),
}))

const { MegaNav } = await import("@/components/mega-nav")

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// The menu sizes its frame with ResizeObserver, which jsdom lacks; nothing here resizes.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
)

const groups = ["Actions", "Forms", "Overlays"].map((group, index) => ({
  group: group as never,
  label: `Group ${index + 1}`,
  href: `/components/${group.toLowerCase()}`,
  items: [{ title: `Item ${index + 1}`, href: `/components/item-${index + 1}` }],
}))

// jsdom has no layout: every folder in the rail is 200px by 40px, placed 44px apart.
const LAYOUT = ["offsetLeft", "offsetTop", "offsetWidth", "offsetHeight", "offsetParent"] as const
const original = LAYOUT.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
const railRow = (el: HTMLElement) => (el.tagName === "A" && el.closest('[data-slot="mega-nav-rail"]') ? el : null)
const rowIndex = (el: HTMLElement) => [...el.closest('[data-slot="mega-nav-rail"]')!.querySelectorAll("a")].indexOf(el as HTMLAnchorElement)
const layout: Record<(typeof LAYOUT)[number], (el: HTMLElement) => unknown> = {
  offsetLeft: () => 0,
  offsetTop: (el) => (railRow(el) ? rowIndex(el) * 44 : 0),
  offsetWidth: (el) => (railRow(el) ? 200 : 0),
  offsetHeight: (el) => (railRow(el) ? 40 : 0),
  offsetParent: (el) => el.closest('[data-slot="mega-nav-rail"]'),
}

describe("MegaNav folder rail", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    for (const name of LAYOUT)
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get(this: HTMLElement) { return layout[name](this) } })
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    for (const [name, descriptor] of original) if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
  })

  const hover = (target: Element) =>
    act(async () => {
      const event = new MouseEvent("pointerover", { bubbles: true })
      Object.defineProperty(event, "pointerType", { value: "mouse" })
      target.dispatchEvent(event)
    })

  test("one highlight slides to the folder under the pointer, moves at once from the keyboard, and the new pane fades in", async () => {
    await act(async () =>
      root.render(
        <MegaNav
          lang="en"
          label="Main"
          home={{ href: "/", label: "Home" }}
          docs={{ label: "Docs", groups: [] }}
          components={{ label: "Components", groups, all: { label: "All components", href: "/components" } }}
          pro={{ label: "Templates", href: "/pro" }}
        />
      )
    )
    const trigger = [...container.querySelectorAll("button")].find((button) => button.textContent === "Components")!
    await act(async () => trigger.click())
    const rail = container.querySelector<HTMLElement>('[data-slot="mega-nav-rail"]')!
    const rows = [...rail.querySelectorAll("a")]
    const indicator = () => rail.querySelector<HTMLElement>('[data-slot="mega-nav-rail-indicator"]')!

    expect(rail.hasAttribute("data-indicator")).toBe(true)
    expect(indicator().style.translate).toBe("0px 0px")
    expect(indicator().style.transition).toBe("none")
    expect(rows[0].className).toContain("in-data-indicator:bg-none")

    await hover(rows[2])
    expect(indicator().style.translate).toBe("0px 88px")
    expect(indicator().style.transition).toBe("")
    expect(indicator().className).toContain("duration-seat")
    expect(indicator().className).toContain("ease-seat")

    await act(async () => rows[1].focus())
    expect(indicator().style.translate).toBe("0px 44px")
    expect(indicator().style.transition).toBe("none")

    const panes = [...container.querySelectorAll<HTMLElement>("[data-pane]")]
    expect(panes.map((pane) => pane.hidden)).toEqual([true, false, true])
    expect(panes[1].className).toContain("starting:opacity-0")
    expect(panes[1].className).toContain("duration-fast")
    const svgs = rows[1].querySelectorAll("svg")
    const chevron = svgs[svgs.length - 1]
    expect(chevron.getAttribute("class")).toContain("transition-opacity")
  })
})
