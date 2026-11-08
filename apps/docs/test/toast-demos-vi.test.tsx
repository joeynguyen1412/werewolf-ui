// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

vi.mock("next/navigation", () => ({ usePathname: () => "/components/toast", useRouter: () => ({ push() {}, replace() {} }) }))
window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia

import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import { SPECS } from "@/lib/specs"
import { Toaster } from "@/registry/werewolf/ui/toast"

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

const showButtons = () => [...document.querySelectorAll("button")].filter((b) => b.textContent === "Show toast" || b.textContent === "Archive project")

describe("toast demos on the component page", () => {
  test.each(["en", "vi"] as const)("%s page: demos are buttons, with no toast or Toaster inside the page", async (lang) => {
    await act(async () => root.render(<ComponentDoc spec={SPECS.toast} lang={lang} />))
    expect(showButtons().length).toBeGreaterThan(1)
    expect(document.querySelectorAll('[data-slot="toast-viewport"], [data-slot="toast"]')).toHaveLength(0)
  })

  test("pressing a demo button shows a real toast in the site's Toaster", async () => {
    await act(async () =>
      root.render(
        <>
          <Toaster labels={{ region: "Thông báo", dismiss: "Đóng thông báo" }} />
          <ComponentDoc spec={SPECS.toast} lang="vi" />
        </>
      )
    )
    await act(async () => showButtons()[0].click())
    const shown = [...document.querySelectorAll('[data-slot="toast"]')]
    expect(shown).toHaveLength(1)
    expect(container.contains(shown[0]) && container.querySelector('[data-slot="toast-viewport"]')?.contains(shown[0])).toBe(true)
    expect(shown[0].querySelector('[data-slot="toast-close"]')!.textContent).toBe("Đóng thông báo")
  })

  test("the printed code of every example is a button that calls toast()", () => {
    for (const example of SPECS.toast.examples) expect(example.code).toMatch(/^<Button .*onClick=\{(\(\) => toast\(|archiveProject)/)
  })
})
