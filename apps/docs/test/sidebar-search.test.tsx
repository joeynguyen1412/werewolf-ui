// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { DocsShell } from "@/components/docs-sidebar"
import { navFor } from "@/lib/nav"
import { getDictionary } from "@/lib/dictionaries"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const push = vi.fn()
let pathname = "/components"
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}))

const en = getDictionary("en")

describe("component search in the sidebar", () => {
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

  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    push.mockClear()
    pathname = "/components"
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  test("both sidebars show the search trigger; the dialog stays closed until it is used", async () => {
    await act(async () => root.render(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        search={en.search}
        copyPage={null}
      >
        <p>Page</p>
      </DocsShell>,
    ))
    let trigger = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-header"] button')
    expect(trigger).not.toBeNull()
    expect(trigger!.getAttribute("aria-haspopup")).toBe("dialog")
    expect(trigger!.textContent).toContain("Search components…")
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    pathname = "/docs/tokens"
    await act(async () => root.render(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        search={en.search}
        copyPage={null}
      >
        <p>Page</p>
      </DocsShell>,
    ))
    trigger = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-header"] button')
    expect(trigger).not.toBeNull()
    expect(trigger!.textContent).toContain("Search components…")
  })

  test("clicking the trigger opens the centered palette with every component under its category", async () => {
    await act(async () => root.render(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        search={en.search}
        copyPage={null}
      >
        <p>Page</p>
      </DocsShell>,
    ))
    const trigger = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-header"] button')!
    await act(async () => trigger.click())
    const panel = document.querySelector('[role="dialog"]')
    if (!panel) throw new Error("The search dialog did not open")
    expect(panel.querySelector('[data-slot="command"]')).not.toBeNull()
    expect(panel.textContent).toContain("Search components")
    expect(panel.textContent).toContain("Actions")
    expect([...panel.querySelectorAll('[role="group"]')].map((group) => group.getAttribute("aria-label")))
      .toEqual(["Actions", "Forms", "Overlays", "Navigation", "Layout", "Data display", "Feedback"])
    expect([...panel.querySelectorAll('[role="option"]')].length).toBeGreaterThan(30)
    // A line between categories, none before the first or after the last.
    expect(panel.querySelectorAll('[data-slot="command-separator"]')).toHaveLength(6)
  })

  test("the palette has no visible header or close button, and its footer names the keys", async () => {
    await act(async () => root.render(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        search={en.search}
        copyPage={null}
      >
        <p>Page</p>
      </DocsShell>,
    ))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="sidebar-header"] button')!.click())
    const panel = document.querySelector<HTMLElement>('[role="dialog"]')!
    expect(panel.querySelector('[data-slot="dialog-close-button"]')).toBeNull()
    const title = document.getElementById(panel.getAttribute("aria-labelledby")!)!
    expect(title.textContent).toBe("Search components")
    expect(title.className).toContain("sr-only")
    expect(document.getElementById(panel.getAttribute("aria-describedby")!)!.className).toContain("sr-only")
    expect(document.activeElement).toBe(panel.querySelector('[data-slot="command-input"]'))

    const footer = panel.querySelector('[data-slot="search-palette-footer"]')!
    expect(footer.textContent).toContain("to navigate")
    expect(footer.textContent).toContain("to open")
    expect(footer.textContent).toContain("to close")
    expect([...footer.querySelectorAll('[data-slot="kbd"]')].map((key) => key.getAttribute("aria-label") ?? key.textContent))
      .toEqual(["Up arrow", "Down arrow", "Enter", "Esc"])
  })

  test("picking a component closes the dialog and navigates to its page", async () => {
    await act(async () => root.render(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        search={en.search}
        copyPage={null}
      >
        <p>Page</p>
      </DocsShell>,
    ))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="sidebar-header"] button')!.click())
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
      .find((item) => item.textContent === "Button")
    if (!option) throw new Error("The Button option is missing")
    await act(async () => option.click())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith("/components/button")
  })

  test("typing filters the options and the empty state speaks up when nothing matches", async () => {
    await act(async () => root.render(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        search={en.search}
        copyPage={null}
      >
        <p>Page</p>
      </DocsShell>,
    ))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="sidebar-header"] button')!.click())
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
    expect(document.querySelector('[data-slot="command-empty"]')!.textContent).toBe("No components found.")
  })

  test("Cmd+K opens the palette anywhere in the shell, but not inside a text field", async () => {
    await act(async () => root.render(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        search={en.search}
        copyPage={null}
      >
        <p>Page</p>
      </DocsShell>,
    ))
    const metaK = (target: EventTarget) =>
      act(async () => target.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true, cancelable: true })))
    await metaK(window)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    })

    const field = document.createElement("input")
    document.body.append(field)
    field.focus()
    await metaK(field)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })
})
