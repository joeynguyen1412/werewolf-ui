// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { HeaderSearch, searchGroups } from "@/components/header-search"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const push = vi.fn()
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push }) }))

const en = getDictionary("en")

describe("header search", () => {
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

  beforeEach(async () => {
    push.mockClear()
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => root.render(<HeaderSearch groups={searchGroups("en", en)} labels={en.search} />))
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  const trigger = () => container.querySelector<HTMLButtonElement>('[data-slot="header-search"]')!

  test("the trigger names the search and opens a dialog only when used", () => {
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog")
    expect(trigger().getAttribute("aria-label")).toBe("Search docs")
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  test("the palette lists docs pages and every component category", async () => {
    await act(async () => trigger().click())
    const panel = document.querySelector('[role="dialog"]')!
    const labels = [...panel.querySelectorAll('[role="group"]')].map((group) => group.getAttribute("aria-label"))
    const expected = [...navFor("en", en), ...navFor("en", en, "components")].map((group) => group.label)
    expect(labels).toEqual(expected)
    expect(panel.textContent).toContain("Installation")
    expect(panel.textContent).toContain("Button")
  })

  test("Cmd+K opens it from anywhere but a text field", async () => {
    const field = document.createElement("input")
    document.body.append(field)
    await act(async () => field.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true })))
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true })))
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })

  test("picking a result closes the dialog and navigates", async () => {
    await act(async () => trigger().click())
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((item) => item.textContent === "Button")!
    await act(async () => option.click())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(push).toHaveBeenCalledWith("/components/button")
  })
})
