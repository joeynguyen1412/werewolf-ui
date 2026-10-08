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
  } as unknown as typeof ResizeObserver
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
