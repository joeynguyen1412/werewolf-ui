// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest"

import { ComponentCards } from "@/app/[lang]/(docs)/components/component-cards"
import { ComponentDoc } from "@/app/[lang]/(docs)/components/component-doc"
import { controlsFor, defaultValues, previewCode, previewTree, visualEnums } from "@/lib/previews"
import { SPECS } from "@/lib/specs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const parts = [
  ["context-menu", "context-menu-trigger"],
  ["hover-card", "hover-card-trigger"],
  ["bottom-nav", "bottom-nav"],
  ["scroll-area", "scroll-area-viewport"],
] as const
let container: HTMLDivElement
let root: Root

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.releasePointerCapture ??= () => {}
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})
beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

test("the four component cards render their real preview parts", async () => {
  await act(async () => root.render(<ComponentCards lang="en" />))
  for (const [name, slot] of parts) {
    const card = [...container.querySelectorAll("article")].find((article) => article.querySelector(`h3 a[href$="/components/${name}"]`))
    expect(card?.querySelector(`[data-preview] [data-slot="${slot}"]`), name).toBeTruthy()
  }
})

test.each(parts)("%s has a working playground on its documentation page", async (name, slot) => {
  await act(async () => root.render(<ComponentDoc spec={SPECS[name]} />))
  const preview = container.querySelector('#preview')?.closest("section")
  expect(preview?.querySelector(`[data-slot="${slot}"]`)).toBeTruthy()
})

test("preview controls are routed to the correct compound parts and numbers print as numbers", () => {
  const code = (name: string, values: { [key: string]: string | boolean }) => previewCode(previewTree(SPECS[name], { ...defaultValues(controlsFor(SPECS[name])), ...values }))
  expect(code("context-menu", { disabled: true, longPressDelay: "700" })).toMatch(/<ContextMenuTrigger[^>]*disabled/)
  expect(code("context-menu", { longPressDelay: "700" })).toContain("longPressDelay={700}")
  expect(code("hover-card", { side: "left", openDelay: "200", sideOffset: "8" })).toMatch(/<HoverCardContent[^>]*side="left"[^>]*sideOffset=\{8\}/)
  expect(code("hover-card", { openDelay: "200" })).toContain("openDelay={200}")
  expect(code("scroll-area", { orientation: "horizontal", type: "always" })).toContain('orientation="horizontal"')
  expect(code("scroll-area", { orientation: "both" })).toContain('orientation="both"')
  expect(visualEnums(SPECS["scroll-area"]).map(([name]) => name)).toEqual(["orientation", "type"])
})

test("the BottomNav playground updates selection locally when a destination is clicked", async () => {
  await act(async () => root.render(<ComponentDoc spec={SPECS["bottom-nav"]} />))
  const preview = container.querySelector('#preview')?.closest("section")
  const inbox = preview?.querySelector<HTMLAnchorElement>('a[href="#inbox"]')
  expect(inbox).toBeTruthy()
  await act(async () => inbox?.click())
  expect(inbox?.getAttribute("aria-current")).toBe("page")
  expect(preview?.querySelectorAll('a[aria-current="page"]').length).toBe(1)
})

test("the BottomNav playground toggles labels and prints the matching prop", async () => {
  await act(async () => root.render(<ComponentDoc spec={SPECS["bottom-nav"]} />))
  const preview = container.querySelector('#preview')?.closest("section")
  const toggle = container.querySelector<HTMLButtonElement>('[role="switch"][aria-label="showLabels"]')
  expect(toggle).toBeTruthy()
  await act(async () => toggle?.click())
  const labels = [...(preview?.querySelectorAll('[data-slot="bottom-nav-label"]') ?? [])]
  expect(labels).toHaveLength(3)
  expect(labels.every((label) => label.classList.contains("sr-only"))).toBe(true)
  const values = { ...defaultValues(controlsFor(SPECS["bottom-nav"])), showLabels: false }
  expect(previewCode(previewTree(SPECS["bottom-nav"], values))).toContain("showLabels={false}")
  const inbox = preview?.querySelector<HTMLAnchorElement>('a[href="#inbox"]')
  await act(async () => inbox?.click())
  expect(inbox?.getAttribute("aria-current")).toBe("page")
  await act(async () => toggle?.click())
  const visibleLabels = [...(preview?.querySelectorAll('[data-slot="bottom-nav-label"]') ?? [])]
  expect(visibleLabels).toHaveLength(3)
  expect(visibleLabels.every((label) => !label.classList.contains("sr-only"))).toBe(true)
})
