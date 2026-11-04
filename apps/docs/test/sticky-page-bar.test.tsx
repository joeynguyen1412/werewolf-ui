// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { DocsShell } from "@/components/docs-sidebar"
import { LibraryPage } from "@/components/library/library-page"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/installation",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {}, back() {}, forward() {}, refresh() {} }),
}))

class BarResizeObserver implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", BarResizeObserver)
vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
  callback(0)
  return 1
})
vi.stubGlobal("cancelAnimationFrame", () => {})

const dict = getDictionary("en")

function shell(title: string) {
  return (
    <DocsShell nav={navFor("en", dict)} label="Docs" menuLabel="Docs menu" copyPage={<button type="button">Copy page</button>}>
      <h1>{title}</h1>
    </DocsShell>
  )
}

describe("docs sticky heading", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true, writable: true })
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  test("the page name joins the copy bar under the header", async () => {
    await act(async () => root.render(shell("Installation")))
    const bar = container.querySelector("[data-slot='docs-page-bar']")!
    expect(bar).not.toBeNull()
    expect(bar.className).toContain("sticky")
    expect(bar.className).toContain("md:top-(--site-header-height)")
    expect(bar.hasAttribute("data-stuck")).toBe(false)
    const name = bar.querySelector("p")!
    expect(name.textContent).toBe("Installation")
    expect(name.getAttribute("aria-hidden")).toBe("true")
    expect(name.className).toContain("group-data-stuck/bar:opacity-100")
    expect(bar.querySelector("button")!.textContent).toBe("Copy page")
    const body = bar.nextElementSibling as HTMLElement
    expect(body.style.getPropertyValue("--site-header-height")).toMatch(/px$/)
  })

  test("the name follows the page heading, and scrolling sticks the bar", async () => {
    await act(async () => root.render(shell("Installation")))
    await act(async () => root.render(shell("Tokens")))
    const bar = container.querySelector("[data-slot='docs-page-bar']")!
    expect(bar.querySelector("p")!.textContent).toBe("Tokens")
    Object.defineProperty(window, "scrollY", { value: 40, configurable: true })
    await act(async () => {
      window.dispatchEvent(new Event("scroll"))
    })
    expect(bar.hasAttribute("data-stuck")).toBe(true)
  })

  test("a page without the copy action has no docs bar", async () => {
    await act(async () =>
      root.render(
        <DocsShell nav={navFor("en", dict)} label="Docs" menuLabel="Docs menu" copyPage={null}>
          <h1>Button</h1>
        </DocsShell>,
      ),
    )
    expect(container.querySelector("[data-slot='docs-page-bar']")).toBeNull()
  })

  test("the component page bar still carries its name", async () => {
    await act(async () =>
      root.render(
        <LibraryPage
          title="Button"
          favorite={{ id: "component:button", kind: "component", title: "Button", description: "A button.", path: "/components/button" }}
          saveLabel="Save Button"
          removeLabel="Remove Button"
        >
          <h1>Button</h1>
        </LibraryPage>,
      ),
    )
    const bar = container.querySelector("[data-slot='library-page-bar']")!
    expect(bar.className).toContain("sticky")
    expect(bar.querySelector("p")!.textContent).toBe("Button")
    expect(bar.nextElementSibling).toBeTruthy()
  })
})
