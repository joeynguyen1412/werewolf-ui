// @vitest-environment jsdom
// The components index renders every registry component with a preview template live inside its card, the same
// tree the component page's Preview tab renders. The card's footer (its h3 link) opens the component page; the
// preview above it responds in place and never navigates.
// jsdom has no layout; sliders and popovers only need these to exist.
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

// The cards open their page with a Link, and the theme and language row beside the BottomNav uses the router.
vi.mock("next/navigation", () => ({ usePathname: () => "/components", useRouter: () => ({ push() {} }) }))
window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia

import { ComponentCards } from "@/app/[lang]/(library)/components/component-cards"
import { hasPreview } from "@/lib/previews"
import { components } from "@/lib/nav"
import { SPECS } from "@/lib/specs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("components index cards", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const render = () =>
    act(() => {
      root.render(<ComponentCards lang="en" />)
    })

  const cardFor = (name: string) =>
    [...container.querySelectorAll("li")].find((li) => li.querySelector(`h3 a[href$="/components/${name}"]`))!

  test("every card has one heading with one link to its page, and no other link to a component page", () => {
    render()
    const links = container.querySelectorAll<HTMLAnchorElement>("li > article h3 > a")
    expect(links.length, "one title link per card").toBe(components.length)
    for (const link of links) {
      expect(link.getAttribute("href"), link.textContent!).toMatch(/^\/(en\/)?components\/[a-z-]+$/)
      expect(link.textContent!.trim().length).toBeGreaterThan(0)
      // The card is named by its heading, so a screen reader announces which component a preview control belongs to.
      expect(link.closest("article")!.getAttribute("aria-labelledby")).toBe(link.closest("h3")!.id)
    }
    for (const preview of container.querySelectorAll("[data-preview]")) {
      expect(preview.querySelector('a[href*="/components/"]')).toBeNull()
    }
  })

  test("previews are live: only a hidden carousel slide is inert, and a preview control takes focus", () => {
    render()
    const inert = [...container.querySelectorAll("[inert]")]
    expect(inert.every((element) => element.getAttribute("data-slot") === "carousel-item" && element.getAttribute("aria-hidden") === "true")).toBe(true)
    const button = cardFor("button").querySelector<HTMLButtonElement>("[data-preview] button")!
    act(() => button.focus())
    expect(document.activeElement).toBe(button)
  })

  test("a link inside a preview does not navigate", () => {
    render()
    const link = cardFor("link").querySelector<HTMLAnchorElement>("[data-preview] a")!
    const click = new MouseEvent("click", { bubbles: true, cancelable: true })
    act(() => {
      link.dispatchEvent(click)
    })
    expect(click.defaultPrevented).toBe(true)
  })

  test("every component with a preview template renders its real parts inside the card", () => {
    render()
    for (const name of Object.keys(SPECS)) {
      if (!hasPreview(name)) continue
      const preview = cardFor(name)?.querySelector("[data-preview]")
      expect(preview, `${name}: the card renders the component, not only text`).toBeTruthy()
      // Closed overlays (dialog, alert-dialog) render only their trigger, so the component's own root slot
      // is not always in the markup; some rendered registry part is.
      expect(preview!.querySelector("[data-slot]"), name).not.toBeNull()
    }
  })

  test("a dismissed toast comes back with Show again", () => {
    render()
    const card = cardFor("toast")
    const showAgain = () => [...card.querySelectorAll("button")].find((b) => b.textContent === "Show again")
    expect(showAgain()).toBeUndefined()
    act(() => card.querySelector<HTMLButtonElement>('[data-slot="toast-close"]')!.click())
    expect(showAgain(), "Show again appears once the toast is closed").toBeTruthy()
    act(() => showAgain()!.click())
    expect(card.querySelector('[data-slot="toast"]')).not.toBeNull()
    expect(showAgain()).toBeUndefined()
  })

  test("the toast card keeps its toast: no duration, so it never dismisses itself", () => {
    render()
    const card = [...container.querySelectorAll("li")].find((li) => li.querySelector('a[href$="/components/toast"]'))!
    expect(card.querySelector('[data-slot="toast-viewport"]')).not.toBeNull()
    expect(card.querySelector('[data-slot="toast"]')).not.toBeNull()
  })
})
