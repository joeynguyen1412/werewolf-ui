// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { AccountSlot } from "@/components/account-slot"
import { getDictionary } from "@/lib/dictionaries"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.mock("next/navigation", () => ({ usePathname: () => "/en/docs/tokens" }))

const en = getDictionary("en")
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe("account slot", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  const mount = (enabled: boolean) =>
    act(async () => root.render(<AccountSlot lang="en" enabled={enabled} dict={en.account} />))

  test("off: renders nothing and asks nothing", async () => {
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    await mount(false)
    expect(container.innerHTML).toBe("")
    expect(fetcher).not.toHaveBeenCalled()
  })

  test("while loading it reserves its place", () => {
    const out = renderToStaticMarkup(<AccountSlot lang="en" enabled dict={en.account} />)
    expect(out).toMatch(/<span[^>]*data-slot="account-slot"[^>]*aria-hidden="true"/)
  })

  test("signed out: a Sign in link that comes back to this page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json(null)),
    )
    await mount(true)
    const link = container.querySelector<HTMLAnchorElement>('a[data-slot="account-slot"]')!
    expect(link.textContent).toBe("Sign in")
    expect(link.getAttribute("href")).toBe("/pro/login?next=%2Fdocs%2Ftokens")
  })

  test("signed in: an avatar button named for the account", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url === "/pro/api/access" ? json({ access: true }) : json({ user: { email: "ada@example.com" } }),
      ),
    )
    await mount(true)
    const button = container.querySelector<HTMLButtonElement>('button[data-slot="account-slot"]')!
    expect(button.getAttribute("aria-label")).toBe("Account menu for ada@example.com")
    expect(button.textContent).toBe("A")
  })

  test("a failing zone hides the slot", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ error: "unavailable" }, 503)),
    )
    await mount(true)
    expect(container.querySelector('[data-slot="account-slot"]')).toBeNull()
  })
})
