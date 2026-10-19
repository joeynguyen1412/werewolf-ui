// @vitest-environment jsdom
// The props panel in a browser-like DOM: a coded value shows its human label in the UI font, the code under the
// preview keeps the prop value.
import fs from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, expect, test } from "vitest"

import { ComponentDoc } from "@/app/[lang]/(docs)/components/component-doc"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const load = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(repoRoot, "components", `${name}.spec.json`), "utf8")) as ComponentSpec

let container: HTMLDivElement
let root: Root

beforeAll(() => {
  // jsdom has no layout or pointer capture; the panel only needs these to exist.
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.releasePointerCapture ??= () => {}
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

async function renderPage(name: string) {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root.render(<ComponentDoc spec={load(name)} />))
}

const trigger = (prop: string) => container.querySelector<HTMLButtonElement>(`[role="combobox"][aria-label="${prop}"]`)!

test("calendar weekStartsOn shows Sunday in the UI font; mode stays mono", async () => {
  await renderPage("calendar")
  expect(trigger("weekStartsOn").textContent).toBe("Sunday")
  expect(trigger("weekStartsOn").className).not.toContain("font-mono")
  expect(trigger("mode").textContent).toBe("single")
  expect(trigger("mode").className).toContain("font-mono")
})

test("unit selects show the unit; token swatch shows None", async () => {
  await renderPage("tooltip")
  expect(trigger("sideOffset").textContent).toBe("4 px")
  expect(trigger("delayDuration").textContent).toBe("200 ms")
  await act(async () => root.unmount())
  container.remove()
  await renderPage("token")
  expect(trigger("swatch").textContent).toBe("None")
})


test("inactive code stays mounted without reserving preview height", async () => {
  await renderPage("combobox")
  const panels = [...container.querySelectorAll('[role="tabpanel"][data-state="inactive"]')]
  expect(panels.length).toBeGreaterThan(0)
  for (const panel of panels) expect(panel.className).toContain("data-[state=inactive]:absolute")
})

test("picker playgrounds omit technical controls but keep usable choices", async () => {
  await renderPage("color-picker")
  for (const name of ["value", "open", "defaultOpen", "name", "align", "showHexField", "areaLabel", "hueLabel", "saturationLabel", "brightnessLabel", "hexLabel", "hexPlaceholder", "hexError", "title"]) {
    expect(container.querySelector(`#preview`)?.parentElement?.querySelector(`[aria-label="${name}"]`), name).toBeNull()
  }
  expect(trigger("variant")).toBeTruthy()
  await act(async () => root.unmount())
  container.remove()
  await renderPage("date-picker")
  for (const name of ["value", "defaultValue", "minDate", "maxDate", "locale", "weekStartsOn", "rangeStartLabel", "rangeEndLabel", "modal", "captionLayout"]) {
    expect(container.querySelector(`#preview`)?.parentElement?.querySelector(`[aria-label="${name}"]`), name).toBeNull()
  }
  expect(trigger("mode")).toBeTruthy()
})
