// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { CopyPageButton } from "@/components/copy-page-button"
import { getDictionary } from "@/lib/dictionaries"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let pathname = "/docs/installation"
vi.mock("next/navigation", () => ({ usePathname: () => pathname, useRouter: () => ({ push: vi.fn() }) }))

describe("Copy page", () => {
  let container: HTMLDivElement
  let root: Root
  const written: string[] = []
  const markdown = "# Installation\n\nText."

  beforeEach(() => {
    written.length = 0
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => ({
        ok: !url.includes("missing"),
        status: url.includes("missing") ? 404 : 200,
        text: async () => markdown,
      }))
    )
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(async (t: string) => void written.push(t)) },
    })
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  const press = async () => {
    await act(async () => container.querySelector("button")!.click())
    await act(async () => new Promise((r) => setTimeout(r, 20)))
  }

  test("copies the Markdown of the page being viewed, then says Copied", async () => {
    pathname = "/docs/installation"
    await act(async () => root.render(<CopyPageButton label="Copy page" copiedLabel="Copied" />))
    expect(container.querySelector("button")!.textContent).toBe("Copy page")
    await press()
    expect(fetch).toHaveBeenCalledWith("/docs/installation.md")
    expect(written).toEqual([markdown])
    expect(container.querySelector("button")!.textContent).toBe("Copied")
  })

  test("copies the language being viewed", async () => {
    pathname = "/vi/components/button"
    const { nav } = getDictionary("vi")
    await act(async () => root.render(<CopyPageButton label={nav.copyPage} copiedLabel={nav.copied} />))
    expect(container.querySelector("button")!.textContent).toBe("Copy trang")
    await press()
    expect(fetch).toHaveBeenCalledWith("/vi/components/button.md")
    expect(container.querySelector("button")!.textContent).toBe("Đã copy")
  })

  test("a page that has no Markdown copies nothing and does not claim it did", async () => {
    pathname = "/docs/missing"
    await act(async () => root.render(<CopyPageButton label="Copy page" copiedLabel="Copied" />))
    await press()
    expect(written).toEqual([])
    expect(container.querySelector("button")!.textContent).toBe("Copy page")
  })

  test("with ClipboardItem the clipboard takes the pending text inside the press (Safari)", async () => {
    pathname = "/docs/typography"
    const items: unknown[] = []
    vi.stubGlobal(
      "ClipboardItem",
      class {
        constructor(public data: Record<string, Promise<Blob>>) {
          items.push(this)
        }
      }
    )
    const write = vi.fn(async (list: { data: Record<string, Promise<Blob>> }[]) => {
      const blob = await list[0].data["text/plain"]
      written.push(
        await new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.readAsText(blob)
        })
      )
    })
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { write, writeText: vi.fn() },
    })
    await act(async () => root.render(<CopyPageButton label="Copy page" copiedLabel="Copied" />))
    await press()
    expect(write).toHaveBeenCalledTimes(1)
    expect(written).toEqual([markdown])
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled()
  })
})
