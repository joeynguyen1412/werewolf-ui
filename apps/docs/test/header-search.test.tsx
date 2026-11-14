// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { HeaderSearch } from "@/components/header-search"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"
import { searchGroups } from "@/lib/search-groups"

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

  test("the palette has no visible header or close button, and its footer names the keys", async () => {
    await act(async () => trigger().click())
    const panel = document.querySelector<HTMLElement>('[role="dialog"]')!
    expect(panel.querySelector('[data-slot="dialog-close-button"]')).toBeNull()
    const title = document.getElementById(panel.getAttribute("aria-labelledby")!)!
    expect(title.textContent).toBe("Search docs")
    expect(title.className).toContain("sr-only")
    expect(document.getElementById(panel.getAttribute("aria-describedby")!)!.className).toContain("sr-only")
    expect(document.activeElement).toBe(panel.querySelector('[data-slot="command-input"]'))
    expect(panel.querySelector<HTMLInputElement>('[data-slot="command-input"]')!.placeholder).toBe("Search docs…")

    const footer = panel.querySelector('[data-slot="search-palette-footer"]')!
    expect(footer.textContent).toContain("to navigate")
    expect(footer.textContent).toContain("to open")
    expect(footer.textContent).toContain("to close")
    expect([...footer.querySelectorAll('[data-slot="kbd"]')].map((key) => key.getAttribute("aria-label") ?? key.textContent))
      .toEqual(["Up arrow", "Down arrow", "Enter", "Esc"])
  })

  test("a separator sits between each pair of groups, none before the first or after the last", async () => {
    await act(async () => trigger().click())
    const panel = document.querySelector('[role="dialog"]')!
    const groups = panel.querySelectorAll('[role="group"]').length
    expect(groups).toBeGreaterThan(1)
    expect(panel.querySelectorAll('[data-slot="command-separator"]')).toHaveLength(groups - 1)
  })

  test("typing filters the options and the empty state speaks up when nothing matches", async () => {
    await act(async () => trigger().click())
    const input = document.querySelector<HTMLInputElement>('[data-slot="command-input"]')
    if (!input) throw new Error("The command input is missing")
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    await act(async () => {
      setter.call(input, "toggle")
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    const names = [...document.querySelectorAll('[role="option"]')].map((item) => item.textContent)
    expect(names.length).toBeGreaterThan(1)
    for (const name of names) expect(name?.toLowerCase()).toContain("toggle")
    await act(async () => {
      setter.call(input, "zzzz")
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0)
    expect(document.querySelector('[data-slot="command-empty"]')!.textContent).toBe("Nothing found.")
  })

  test("Escape closes the palette", async () => {
    await act(async () => trigger().click())
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    })
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  test("below md the palette is a full-screen page: a back button, no key hints, a list that fills the room", async () => {
    await act(async () => trigger().click())
    const panel = document.querySelector<HTMLElement>('[role="dialog"]')!
    for (const name of ["max-md:h-(--search-height,100dvh)", "max-md:rounded-none", "max-md:max-w-none", "max-md:pb-safe-bottom"])
      expect(panel.className, name).toContain(name)
    const footer = panel.querySelector('[data-slot="search-palette-footer"]')!
    expect(footer.className).toContain("max-md:hidden")
    const command = panel.querySelector('[data-slot="command"]')!
    expect(command.className).toContain("max-md:flex-1")
    expect(command.className).toContain("max-md:[&_[data-slot=command-list]]:max-h-none")
    expect(command.className).toContain("max-md:[&_[data-slot=command-item]]:min-h-(--size-element-lg)")

    const bar = panel.querySelector('[data-slot="search-palette-bar"]')!
    expect(bar.className).toContain("md:hidden")
    const back = bar.querySelector("button")!
    expect(back.getAttribute("aria-label")).toBe("Close search")
    await act(async () => back.click())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  test("the panel follows the visual viewport, so the keyboard never covers the list", async () => {
    const listeners = new Map<string, () => void>()
    const viewport = {
      height: 400,
      offsetTop: 12,
      addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    }
    Object.defineProperty(window, "visualViewport", { configurable: true, value: viewport })
    try {
      await act(async () => trigger().click())
      const panel = document.querySelector<HTMLElement>('[role="dialog"]')!
      expect(panel.style.getPropertyValue("--search-height")).toBe("400px")
      expect(panel.style.getPropertyValue("--search-top")).toBe("12px")
      viewport.height = 320
      viewport.offsetTop = 0
      await act(async () => listeners.get("resize")!())
      expect(panel.style.getPropertyValue("--search-height")).toBe("320px")
      expect(panel.style.getPropertyValue("--search-top")).toBe("0px")
    } finally {
      await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })))
      Object.defineProperty(window, "visualViewport", { configurable: true, value: undefined })
    }
    expect(listeners.size).toBe(0)
  })
})
