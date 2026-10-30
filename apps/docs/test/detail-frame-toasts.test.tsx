// @vitest-environment jsdom
// The library detail card makes the page behind it inert, but not the site's toasts: a favorite saved from the card
// shows its Undo over the card, where it can be pressed, and the stack still spreads out under the pointer.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }) }))

import { DetailFrame } from "@/components/library/detail-frame"
import { SiteToaster } from "@/components/site-toaster"
import { readFavorites } from "@/lib/favorites"
import { toast } from "@/registry/werewolf/ui/toast"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let toaster: HTMLDivElement
let page: HTMLDivElement
let behind: HTMLElement
let roots: Root[]

beforeEach(() => {
  localStorage.clear()
  document.documentElement.lang = "vi"
  // As in app/[lang]/layout.tsx: the Toaster first in the body, the page after it.
  toaster = document.createElement("div")
  page = document.createElement("div")
  // The list behind the card, and a sibling of the toaster inside a shared wrapper.
  behind = document.createElement("main")
  const wrapper = document.createElement("div")
  wrapper.append(toaster, document.createElement("aside"))
  document.body.append(wrapper, behind, page)
  roots = [createRoot(toaster), createRoot(page)]
})

afterEach(async () => {
  await act(async () => toast.dismiss())
  for (const root of roots) await act(async () => root.unmount())
  toaster.parentElement!.remove()
  behind.remove()
  page.remove()
  document.documentElement.lang = "en"
})

const entry = { id: "component:button", kind: "component" as const, title: "Button", description: "A button.", path: "/components/button" }

async function openCard() {
  await act(async () => roots[0].render(<SiteToaster lang="vi" />))
  await act(async () =>
    roots[1].render(
      <DetailFrame
        id="button"
        favorite={entry}
        saveLabel="Lưu Button"
        removeLabel="Bỏ Button"
        closeHref="/vi/components"
        closeLabel="Đóng"
        previous={null}
        next={null}
        groups={[]}
        group="components"
        navLabel="Nhóm"
      >
        <p>Nội dung</p>
      </DetailFrame>
    )
  )
}

const viewport = () => document.querySelector('[data-slot="toast-viewport"]') as HTMLElement

describe("toasts over the library detail card", () => {
  test("the site toaster stays out of the inert page, so Undo works and hover spreads the stack", async () => {
    await openCard()
    // The rest of the page is inert while the card is open; the toaster is not.
    expect(viewport().closest("[inert]")).toBeNull()
    expect(behind.hasAttribute("inert")).toBe(true)
    expect(toaster.parentElement!.querySelector("aside")!.hasAttribute("inert")).toBe(true)
    const favorite = document.querySelector<HTMLButtonElement>('[data-slot="library-modal"] button[aria-pressed]')!
    await act(async () => favorite.click())
    await act(async () => favorite.click())
    expect(readFavorites()).toEqual([])
    const undo = document.querySelector<HTMLButtonElement>('[data-slot="toast-action"]')!
    expect(undo.textContent).toBe("Hoàn tác")
    expect(undo.closest("[inert]")).toBeNull()
    await act(async () => viewport().dispatchEvent(new MouseEvent("pointerenter")))
    expect(viewport().dataset.expanded).toBe("true")
    await act(async () => undo.click())
    expect(readFavorites().map((f) => f.id)).toEqual(["component:button"])
  })

  test("in Vietnamese the region and the close button are named in Vietnamese", async () => {
    await openCard()
    await act(async () => {
      toast({ title: "Đã sao chép" })
    })
    expect(viewport().parentElement!.getAttribute("aria-label")).toBe("Thông báo (F8)")
    expect(document.querySelector('[data-slot="toast-close"]')!.textContent).toBe("Đóng thông báo")
  })
})
