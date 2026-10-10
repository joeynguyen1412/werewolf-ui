// @vitest-environment jsdom
// The docs print token values next to demos that follow the site settings. The printed value must follow them too:
// the accent picker swaps a <style> in <head>, the theme picker sets data-theme, and touch screens get their own
// sizes. jsdom doesn't cascade custom properties, so getComputedStyle is stubbed with what the page would read.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { LiveTokenValue } from "@/components/live-token-value"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
let current: Record<string, string>
let coarseListeners: (() => void)[]

beforeEach(() => {
  current = { "--size-element-md": "32px" }
  coarseListeners = []
  vi.spyOn(window, "getComputedStyle").mockImplementation(
    () => ({ getPropertyValue: (name: string) => ` ${current[name] ?? ""}` }) as unknown as CSSStyleDeclaration
  )
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: (_: string, fn: () => void) => coarseListeners.push(fn),
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  document.head.querySelector("#prefs")?.remove()
  vi.restoreAllMocks()
})

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

test("server markup shows the built value", () => {
  expect(renderToStaticMarkup(<LiveTokenValue token="size-element-md" fallback="32px" />)).toContain(">32px<")
})

test("reads the applied value on mount, trimmed", async () => {
  // A touch screen raises md from 32px to 36px.
  current["--size-element-md"] = "36px"
  await act(async () => root.render(<LiveTokenValue token="size-element-md" fallback="32px" />))
  expect(container.textContent).toBe("36px")
})

test("follows the accent override in <head>", async () => {
  current["--color-accent"] = "#111111"
  await act(async () => root.render(<LiveTokenValue token="color-accent" fallback="#111111" />))
  const style = document.createElement("style")
  style.id = "prefs"
  current["--color-accent"] = "#e5484d"
  document.head.append(style)
  await settle()
  expect(container.textContent).toBe("#e5484d")
  current["--color-accent"] = "#7c5cff"
  style.textContent = 'html[data-theme="dark"]{--color-accent:#7c5cff}'
  await settle()
  expect(container.textContent).toBe("#7c5cff")
})

test("follows the theme attribute and the pointer type", async () => {
  current["--color-accent"] = "#111111"
  await act(async () => root.render(<LiveTokenValue token="color-accent" fallback="#111111" />))
  current["--color-accent"] = "#f5f5f5"
  document.documentElement.setAttribute("data-theme", "light")
  await settle()
  expect(container.textContent).toBe("#f5f5f5")
  current["--color-accent"] = "#eeeeee"
  await act(async () => coarseListeners.forEach((fn) => fn()))
  expect(container.textContent).toBe("#eeeeee")
})

test("a mode column reads inside that mode", async () => {
  await act(async () => root.render(<LiveTokenValue token="color-accent" fallback="#111111" mode="light" />))
  expect(container.querySelector("[data-theme]")?.getAttribute("data-theme")).toBe("light")
})

test("short hex from the CSS prints in the same long form as the built JSON", async () => {
  current["--color-accent"] = "#111"
  current["--color-border-material-edge"] = "#0001"
  await act(async () =>
    root.render(
      <>
        <LiveTokenValue token="color-accent" fallback="#111111" />
        <LiveTokenValue token="color-border-material-edge" fallback="#00000011" />
      </>
    )
  )
  expect(container.textContent).toBe("#111111#00000011")
})

test("falls back to the built value when the variable is missing", async () => {
  await act(async () => root.render(<LiveTokenValue token="not-a-token" fallback="-" />))
  expect(container.textContent).toBe("-")
})

test("prints the JSON hex form inside a value with several colors (a dark shadow and its edge)", async () => {
  current["--shadow-low"] = "0px 1px 3px 0px #0006, inset 0px 1px 0px 0px #ffffff1a"
  await act(async () => root.render(<LiveTokenValue token="shadow-low" fallback="" mode="dark" />))
  expect(container.textContent).toBe("0px 1px 3px 0px #00000066, inset 0px 1px 0px 0px #ffffff1a")
})
