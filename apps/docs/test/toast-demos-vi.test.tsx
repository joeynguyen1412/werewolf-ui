// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

vi.mock("next/navigation", () => ({ usePathname: () => "/components/toast", useRouter: () => ({ push() {}, replace() {} }) }))
window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia

import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import { localizeCode } from "@/lib/dictionaries/samples"
import { SPECS } from "@/lib/specs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

/** What a screen reader hears from the demo Toasters: each region's name and each close button. */
async function toastWords(lang: "en" | "vi") {
  await act(async () => root.render(<ComponentDoc spec={SPECS.toast} lang={lang} />))
  const regions = [...document.querySelectorAll('[role="region"]')].filter((region) => region.querySelector('[data-slot="toast-viewport"]'))
  const closes = [...document.querySelectorAll('[data-slot="toast-close"]')]
  return {
    regions: regions.map((region) => region.getAttribute("aria-label") ?? ""),
    closes: closes.map((button) => button.textContent ?? ""),
  }
}

describe("toast demos on the component page", () => {
  test("a Vietnamese page names every demo Toaster and close button in Vietnamese", async () => {
    const { regions, closes } = await toastWords("vi")
    expect(regions.length).toBeGreaterThan(1)
    expect(closes.length).toBeGreaterThan(1)
    for (const label of regions) expect(label).toBe("Thông báo (F8)")
    for (const label of closes) expect(label).toBe("Đóng thông báo")
    const heard = [...regions, ...closes].join(" ")
    expect(heard).not.toMatch(/Dismiss|Notifications/)
  })

  test("an English page keeps Notifications and Dismiss", async () => {
    const { regions, closes } = await toastWords("en")
    expect(regions.length).toBeGreaterThan(1)
    for (const label of regions) expect(label).toBe("Notifications (F8)")
    for (const label of closes) expect(label).toBe("Dismiss")
  })

  test("the printed Vietnamese code passes the labels it renders, once", () => {
    for (const example of SPECS.toast.examples) {
      const code = localizeCode(example.code, "vi")
      expect(code).toContain('labels={{ region: "Thông báo", dismiss: "Đóng thông báo" }}')
      expect(localizeCode(code, "vi").match(/labels=/g)).toHaveLength(1)
      expect(localizeCode(example.code, "en")).not.toContain("labels=")
    }
  })
})
