// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { ThemePanel } from "@/components/theme-panel"
import { ThemeSwitch } from "@/components/theme-switch"
import { getDictionary } from "@/lib/dictionaries"
import { PREFS_KEY, PREFS_STYLE_ID } from "@/lib/site-prefs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/tokens",
  useRouter: () => ({ push() {} }),
}))

class SyncResizeObserver implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function mediaQuery(query: string): MediaQueryList {
  return {
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  }
}

const en = getDictionary("en")
const hex = (digits: string) => `#${digits}`

describe("theme controls share one saved state", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => {}
    globalThis.ResizeObserver ??= SyncResizeObserver
  })

  beforeEach(() => {
    window.innerWidth = 1280
    window.matchMedia = mediaQuery
    localStorage.clear()
    document.getElementById(PREFS_STYLE_ID)?.remove()
    document.documentElement.removeAttribute("data-theme")
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  const press = (el: Element) =>
    act(async () => {
      el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }))
      el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))
      ;(el as HTMLElement).click()
    })
  const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 600)))
  const escape = () =>
    act(async () => {
      ;(document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      )
    })
  const stored = () => JSON.parse(localStorage.getItem(PREFS_KEY)!)
  const openPanel = async (index: number) => {
    await press(container.querySelectorAll('button[aria-label="Theme"]')[index])
    await settle()
    return document.querySelector('[data-slot="theme-panel"]')!
  }

  test("picking Light in one mode switch selects Light in the other", async () => {
    await act(async () =>
      root.render(
        <>
          <ThemeSwitch dict={en.header} />
          <ThemeSwitch dict={en.header} />
        </>,
      ),
    )
    const [first, second] = [...container.querySelectorAll('[role="tablist"]')]
    expect(second.querySelector('[aria-label="System"]')!.getAttribute("aria-selected")).toBe("true")
    await press(first.querySelector('[aria-label="Light"]')!)
    expect(second.querySelector('[aria-label="Light"]')!.getAttribute("aria-selected")).toBe("true")
    expect(second.querySelector('[aria-label="System"]')!.getAttribute("aria-selected")).toBe("false")
  })

  test("a choice saved in one theme panel survives a change in another", async () => {
    await act(async () =>
      root.render(
        <>
          <ThemePanel dict={en} />
          <ThemePanel dict={en} />
        </>,
      ),
    )
    const first = await openPanel(0)
    await press(first.querySelector('[aria-label="Pill"]')!)
    await settle()
    expect(stored().radius).toBe("pill")
    await escape()
    expect(document.querySelector('[data-slot="theme-panel"]')).toBeNull()

    const second = await openPanel(1)
    expect(second.querySelector('[aria-label="Pill"]')!.getAttribute("data-state")).toBe("on")
    const input = second.querySelector('[data-slot="color-picker-hex"] input') as HTMLInputElement
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "7c5cff")
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    await settle()
    expect(stored()).toMatchObject({ accent: hex("7c5cff"), radius: "pill" })

    await press(second.querySelector('[aria-label="Round"]')!)
    await settle()
    expect(stored()).toMatchObject({ accent: hex("7c5cff"), radius: "round" })
  })

  test("the icon-only theme trigger has a title equal to its name", async () => {
    await act(async () => root.render(<ThemePanel dict={en} trigger="icon" />))
    const trigger = container.querySelector('button[aria-label="Theme"]')!
    expect(trigger.getAttribute("title")).toBe("Theme")
  })
})
