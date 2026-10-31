// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { PRESALE_KEY, PRESALE_VERSION, PresaleBar } from "@/components/presale-bar"
import { getDictionary } from "@/lib/dictionaries"
import { prefsScript } from "@/lib/site-prefs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const en = getDictionary("en")

describe("pre-sale bar", () => {
  test("links to Pro in the reader's language and hides once dismissed", () => {
    expect(renderToStaticMarkup(<PresaleBar lang="en" dict={en.presale} />)).toContain('href="/pro"')
    const vi_ = renderToStaticMarkup(<PresaleBar lang="vi" dict={getDictionary("vi").presale} />)
    expect(vi_).toContain('href="/pro/vi"')
    expect(vi_).toContain(`[[data-presale-dismissed=&#x27;${PRESALE_VERSION}&#x27;]_&amp;]:hidden`)
  })

  test("dismissing saves the version and marks the page", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<PresaleBar lang="en" dict={en.presale} />))
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!.click())
    expect(localStorage.getItem(PRESALE_KEY)).toBe(PRESALE_VERSION)
    expect(document.documentElement.getAttribute("data-presale-dismissed")).toBe(PRESALE_VERSION)
    expect(container.querySelector('[data-slot="presale-bar"]')).toBeNull()
    await act(async () => root.unmount())
  })

  test("dismissing still closes the bar when storage is blocked", async () => {
    document.documentElement.removeAttribute("data-presale-dismissed")
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<PresaleBar lang="en" dict={en.presale} />))
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!.click())
    expect(setItem).toHaveBeenCalled()
    expect(document.documentElement.getAttribute("data-presale-dismissed")).toBe(PRESALE_VERSION)
    expect(container.querySelector('[data-slot="presale-bar"]')).toBeNull()
    await act(async () => root.unmount())
    setItem.mockRestore()
  })

  test("the head script restores the dismissal before paint", () => {
    expect(prefsScript).toContain(`localStorage.getItem("${PRESALE_KEY}")`)
    expect(prefsScript).toContain("data-presale-dismissed")
  })
})
