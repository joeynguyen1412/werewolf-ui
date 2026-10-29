// @vitest-environment jsdom
// The docs site's action toasts: a favorite with Undo, a code copy and a refused copy, in the page's language.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { CopyButton } from "@/components/code-block"
import { FavoriteButton } from "@/components/library/favorite-button"
import { toastTheme } from "@/lib/action-toasts"
import { readFavorites } from "@/lib/favorites"
import { Toaster, toast } from "@/registry/werewolf/ui/toast"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  localStorage.clear()
  document.documentElement.lang = "en"
})

afterEach(async () => {
  await act(async () => toast.dismiss())
  await act(async () => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

const titles = () => [...document.querySelectorAll('[data-slot="toast-title"]')].map((t) => t.textContent)
const entry = { id: "component:button", kind: "component" as const, title: "Button", description: "A button.", path: "/components/button" }

describe("action toasts", () => {
  test("saving a favorite says so, names the item, and Undo removes it again", async () => {
    await act(async () =>
      root.render(
        <>
          <Toaster />
          <FavoriteButton entry={entry} saveLabel="Save Button to favorites" removeLabel="Remove Button from favorites" />
        </>
      )
    )
    await act(async () => (container.querySelector("button[aria-pressed]") as HTMLButtonElement).click())
    expect(titles()).toEqual(["Saved to favorites"])
    expect(document.querySelector('[data-slot="toast-description"]')!.textContent).toBe("Button")
    expect(readFavorites().map((f) => f.id)).toEqual(["component:button"])
    await act(async () => (document.querySelector('[data-slot="toast-action"]') as HTMLButtonElement).click())
    expect(readFavorites()).toEqual([])
  })

  test("a code copy confirms in a toast; a refused clipboard says why", async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("denied"))
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } })
    await act(async () =>
      root.render(
        <>
          <Toaster />
          <CopyButton code="npm i" />
        </>
      )
    )
    const button = container.querySelector("button") as HTMLButtonElement
    await act(async () => button.click())
    expect(titles()).toEqual(["Code copied"])
    await act(async () => button.click())
    // The same toast is replaced, not stacked.
    expect(titles()).toEqual(["Couldn't copy"])
  })

  test("theme saves reuse one toast, in the page's language", async () => {
    document.documentElement.lang = "vi"
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toastTheme("saved")
      toastTheme("saved")
    })
    expect(titles()).toEqual(["Đã lưu theme"])
  })
})
