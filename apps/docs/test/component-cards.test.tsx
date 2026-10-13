// @vitest-environment jsdom
// The components index renders every registry component with a preview template inside its card, the same
// tree the component page's Preview tab renders. The card keeps one link (its title): the preview is inert,
// so it is not focusable and its clicks fall through to the card's link.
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
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { ComponentCards } from "@/app/[lang]/(docs)/components/component-cards"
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

  test("every card keeps exactly one link, its title, and the preview is inert", () => {
    render()
    // The title link sits outside the inert preview, whose own links (Link, breadcrumb) do not count.
    const cards = container.querySelectorAll<HTMLAnchorElement>("li > div > div:not([inert]) > a")
    expect(cards.length, "one title link per card").toBe(components.length)
    for (const link of cards) {
      expect(link.getAttribute("href"), link.textContent!).toMatch(/^\/(en\/)?components\/[a-z-]+$/)
      expect(link.textContent!.trim().length).toBeGreaterThan(0)
    }
    // The preview renders the real component, so it is full of buttons and inputs; inert takes them out of
    // the tab order and the accessibility tree, and clicks land on the card link above them.
    const previews = container.querySelectorAll<HTMLElement>("li div[inert]")
    for (const preview of previews) {
      expect(preview.getAttribute("inert")).toBe("")
      expect(preview.querySelector('a[href^="/components/"]')).toBeNull()
    }
  })

  test("every component with a preview template renders its real parts inside the card", () => {
    render()
    for (const name of Object.keys(SPECS)) {
      if (!hasPreview(name)) continue
      const card = [...container.querySelectorAll("li")].find((li) =>
        li.querySelector(`a[href$="/components/${name}"]`)
      )
      expect(card, name).toBeTruthy()
      const preview = card!.querySelector("div[inert]")!
      expect(preview, `${name}: the card renders the component, not only text`).toBeTruthy()
      // Closed overlays (dialog, alert-dialog) render only their trigger, so the component's own root slot
      // is not always in the markup; some rendered registry part is.
      expect(preview.querySelector("[data-slot]"), name).not.toBeNull()
    }
  })

  test("the toast card keeps its toast: no duration, so it never dismisses itself", () => {
    render()
    const card = [...container.querySelectorAll("li")].find((li) => li.querySelector('a[href$="/components/toast"]'))!
    expect(card.querySelector('[data-slot="toast-viewport"]')).not.toBeNull()
    expect(card.querySelector('[data-slot="toast"]')).not.toBeNull()
  })
})
