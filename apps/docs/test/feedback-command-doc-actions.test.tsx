// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, expect, test, vi } from "vitest"

import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import type { ComponentSpec } from "@/lib/spec"
import { SPECS } from "@/lib/specs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement | undefined
let root: Root | undefined

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  container?.remove()
  root = undefined
  container = undefined
  vi.useRealTimers()
})

async function renderDoc(spec: ComponentSpec, lang: "en" | "vi" = "en") {
  const element = document.createElement("div")
  container = element
  document.body.append(element)
  const mountedRoot = createRoot(element)
  root = mountedRoot
  await act(async () => mountedRoot.render(<ComponentDoc spec={spec} lang={lang} />))
  const preview = element.querySelector<HTMLElement>('section[aria-labelledby="preview"]')
  if (!preview) throw new Error("Missing component preview")
  return preview
}

test("dismissing the alert preview removes its banner", async () => {
  const preview = await renderDoc(SPECS.alert)
  const toggle = preview.querySelector<HTMLButtonElement>('[role="switch"][aria-label="dismissible"]')
  if (!toggle) throw new Error("Missing dismissible preview control")
  await act(async () => toggle.click())
  const dismiss = preview.querySelector<HTMLButtonElement>('[aria-label="Dismiss notification"]')
  if (!dismiss) throw new Error("Missing alert dismiss button")
  expect(preview.querySelector('[data-slot="alert"]')).not.toBeNull()
  await act(async () => dismiss.click())
  expect(preview.querySelector('[data-slot="alert"]')).toBeNull()
})

test("command selection gives visible feedback without closing the inline list", async () => {
  const preview = await renderDoc(SPECS.command)
  const item = preview.querySelector<HTMLElement>('[role="option"]')
  if (!item) throw new Error("Missing command option")
  await act(async () => item.click())
  expect(preview.textContent).toContain("Selected: new-project")
  expect(preview.querySelector('[role="combobox"]')).not.toBeNull()
})

test("command dialog example opens, selects and restores focus with its own state", async () => {
  await renderDoc(SPECS.command)
  const trigger = [...document.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent === "Open commands")
  if (!trigger) throw new Error("Missing command dialog trigger")
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  await act(async () => {
    trigger.focus()
    trigger.click()
  })
  const dialog = document.querySelector('[role="dialog"]')
  const input = dialog?.querySelector<HTMLInputElement>('[role="combobox"]')
  if (!input) throw new Error("Missing dialog command input")
  expect(dialog?.textContent).toContain("Workspace actions")
  await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  await vi.waitFor(() => expect(document.activeElement).toBe(trigger))
  expect(container?.textContent).toContain("Selected: create")
})

test("Vietnamese command selection feedback uses the page language", async () => {
  const preview = await renderDoc(SPECS.command, "vi")
  const item = preview.querySelector<HTMLElement>('[role="option"]')
  if (!item) throw new Error("Missing command option")
  await act(async () => item.click())
  expect(preview.textContent).toContain("Đã chọn: new-project")
})

test("Toast examples remain readable after their automatic close timers", async () => {
  vi.useFakeTimers()
  await renderDoc(SPECS.toast)
  const examples = container?.querySelector('section[aria-labelledby="examples"]')
  // One toast per example, four in the stacked one (its oldest is hidden by maxVisible but still open).
  const count = SPECS.toast.examples.reduce((sum, example) => sum + (example.code.match(/<Toast\b/g)?.length ?? 0), 0)
  expect(examples?.querySelectorAll('[data-slot="toast"]')).toHaveLength(count)
  await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
  expect(examples?.querySelectorAll('[data-slot="toast"][data-state="open"]')).toHaveLength(count)
})
