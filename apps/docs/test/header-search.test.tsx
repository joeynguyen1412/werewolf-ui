// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { HeaderSearch } from "@/components/header-search"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"
import type { ZoneMenu } from "@/lib/zone-menu"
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
  const groupLabel = (group: Element) => {
    const direct = group.getAttribute("aria-label")
    if (direct) return direct
    const id = group.getAttribute("aria-labelledby")
    return id ? document.getElementById(id)?.textContent ?? null : null
  }
  const typeQuery = async (value: string) => {
    const input = document.querySelector<HTMLInputElement>('[data-slot="command-input"]')
    if (!input) throw new Error("The command input is missing")
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    await act(async () => {
      setter.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  }
  const collectVisibleGroupsAndOptions = async () => {
    const list = document.querySelector<HTMLElement>('[data-slot="command-list"]')!
    const labels: string[] = []
    const options = new Set<string>()
    const record = () => {
      for (const group of list.querySelectorAll('[role="group"]')) {
        const label = groupLabel(group)
        if (label && !labels.includes(label)) labels.push(label)
      }
      for (const item of list.querySelectorAll('[role="option"]')) {
        if (item.textContent) options.add(item.textContent)
      }
    }
    record()
    if (list.hasAttribute("data-virtual")) {
      const spacer = list.querySelector<HTMLElement>('[data-slot="command-spacer"]')!
      const total = Number.parseFloat(spacer.style.height) || 0
      for (let top = 0; top <= total; top += 200) {
        Object.defineProperty(list, "scrollTop", { configurable: true, value: top })
        await act(async () => void list.dispatchEvent(new Event("scroll")))
        record()
      }
    }
    return { labels, options: [...options] }
  }

  test("the trigger names the search and opens a dialog only when used", () => {
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog")
    expect(trigger().getAttribute("aria-label")).toBe("Search")
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  test("the palette lists docs pages and every component category", async () => {
    await act(async () => trigger().click())
    const { labels, options } = await collectVisibleGroupsAndOptions()
    const expected = [...navFor("en", en), ...navFor("en", en, "components")].map((group) => group.label)
    expect(labels).toEqual(expected)
    expect(options).toContain("Installation")
    expect(options).toContain("Button")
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
    await typeQuery("Button")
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
    expect(title.textContent).toBe("Search")
    expect(title.className).toContain("sr-only")
    expect(document.getElementById(panel.getAttribute("aria-describedby")!)!.className).toContain("sr-only")
    expect(document.activeElement).toBe(panel.querySelector('[data-slot="command-input"]'))
    expect(panel.querySelector<HTMLInputElement>('[data-slot="command-input"]')!.placeholder).toBe("Search docs and components…")

    const footer = panel.querySelector('[data-slot="search-palette-footer"]')!
    expect(footer.textContent).toContain("to navigate")
    expect(footer.textContent).toContain("to open")
    expect(footer.textContent).toContain("to close")
    expect([...footer.querySelectorAll('[data-slot="kbd"]')].map((key) => key.getAttribute("aria-label") ?? key.textContent))
      .toEqual(["Up arrow", "Down arrow", "Enter", "Esc"])
  })

  test("a separator sits between each pair of groups, none before the first or after the last", async () => {
    await act(async () => trigger().click())
    await typeQuery("list")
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
    // The page never shows between the panel and the keyboard.
    expect(document.querySelector('[data-slot="dialog-overlay"]')!.className).toContain("max-md:bg-background-raised")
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

  describe("with the Pro zone's menu", () => {
    const proMenu: ZoneMenu = {
      all: { title: "All Pro resources", href: "/pro/library" },
      kinds: [
        {
          id: "screens",
          label: "Screens",
          all: { title: "All Screens", href: "/pro/screens" },
          groups: [{ label: "Finance", items: [{ title: "Cash health", href: "/pro/screens/cash-health" }] }],
        },
      ],
    }
    const open = async (menu: ZoneMenu | null) => {
      await act(async () => root.render(<HeaderSearch groups={searchGroups("en", en, menu)} labels={en.search} />))
      await act(async () => trigger().click())
    }

    test("one list covers docs, components and the Pro kinds", async () => {
      await open(proMenu)
      const { labels, options } = await collectVisibleGroupsAndOptions()
      expect(labels.at(-1)).toBe("Pro: Screens")
      expect(labels).toContain(navFor("en", en, "components")[0].label)
      expect(options).toEqual(expect.arrayContaining(["Installation", "Button", "All Screens", "Cash health"]))
    })

    test("a Pro result opens with a full page load, a docs result through the router", async () => {
      const assign = vi.fn()
      vi.stubGlobal("location", { ...window.location, assign })
      try {
        await open(proMenu)
        const pick = async (name: string) => {
          await typeQuery(name)
          const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((item) => item.textContent === name)!
          await act(async () => option.click())
        }
        await pick("Cash health")
        expect(assign).toHaveBeenCalledWith("/pro/screens/cash-health")
        expect(push).not.toHaveBeenCalled()
        await act(async () => trigger().click())
        await pick("Button")
        expect(push).toHaveBeenCalledWith("/components/button")
        expect(assign).toHaveBeenCalledTimes(1)
      } finally {
        vi.unstubAllGlobals()
      }
    })

    test("a Pro item is found by its category word", async () => {
      await open(proMenu)
      await typeQuery("finance")
      expect([...document.querySelectorAll('[role="option"]')].map((item) => item.textContent)).toEqual(["Cash health"])
    })

    test("without the menu there are no Pro groups", async () => {
      await open(null)
      const { labels } = await collectVisibleGroupsAndOptions()
      expect(labels.some((label) => label?.startsWith("Pro"))).toBe(false)
    })
  })
})
