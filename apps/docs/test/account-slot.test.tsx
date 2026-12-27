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
    localStorage.clear()
  })

  const mount = (enabled: boolean) =>
    act(async () => root.render(<AccountSlot lang="en" enabled={enabled} dict={en.account} />))

  const openMenu = () =>
    act(async () => {
      container
        .querySelector<HTMLButtonElement>('button[data-slot="account-slot"]')!
        .dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }))
    })
  const menuLinks = () =>
    [...document.body.querySelectorAll<HTMLAnchorElement>('[role="menu"] a')].map((a) => [a.textContent, a.getAttribute("href")])

  test("off: a user menu with the favorites alone, and no request", async () => {
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    await mount(false)
    const button = container.querySelector<HTMLButtonElement>('button[data-slot="account-slot"]')!
    expect(button.getAttribute("aria-label")).toBe("Account menu")
    await openMenu()
    expect(menuLinks()).toEqual([["Favorites", "/favorites"]])
    expect(fetcher).not.toHaveBeenCalled()
  })

  test("the favorites item counts what is saved in this browser", async () => {
    localStorage.setItem(
      "werewolf-favorites",
      JSON.stringify([{ id: "component:button", kind: "component", title: "Button", description: "Triggers an action.", path: "/components/button", savedAt: 1 }]),
    )
    await mount(false)
    await openMenu()
    expect(menuLinks()).toEqual([["Favorites1", "/favorites"]])
  })

  test("while loading it reserves its place", () => {
    const out = renderToStaticMarkup(<AccountSlot lang="en" enabled dict={en.account} />)
    expect(out).toMatch(/<span[^>]*data-slot="account-slot"[^>]*aria-hidden="true"/)
  })

  test("signed out: the user menu has the favorites and a Sign in link that comes back to this page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json(null)),
    )
    await mount(true)
    expect(container.querySelector('button[data-slot="account-slot"]')!.getAttribute("aria-label")).toBe("Account menu")
    await openMenu()
    expect(menuLinks()).toEqual([
      ["Favorites", "/favorites"],
      ["Sign in", "/pro/login?next=%2Fdocs%2Ftokens"],
    ])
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

  test("a failing zone leaves the favorites and offers no sign in", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ error: "unavailable" }, 503)),
    )
    await mount(true)
    await openMenu()
    expect(menuLinks()).toEqual([["Favorites", "/favorites"]])
  })

  const proMember = vi.fn(async (url: string) =>
    url === "/pro/api/access" ? json({ access: true }) : json({ user: { email: "ada@example.com" } }),
  )

  test("signed in: the menu holds the favorites beside the account", async () => {
    vi.stubGlobal("fetch", proMember)
    await mount(true)
    await openMenu()
    expect(menuLinks().map(([text]) => text)).toEqual(["Favorites", "Account", "Template library"])
  })

  test("signed in: the menu shows the plan beside the email", async () => {
    vi.stubGlobal("fetch", proMember)
    await mount(true)
    await act(async () => {
      container
        .querySelector<HTMLButtonElement>('button[data-slot="account-slot"]')!
        .dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }))
    })
    const badge = document.body.querySelector('[data-slot="badge"]')
    expect(badge?.textContent).toBe("Templates")
  })

  test("a free account reads Free", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url === "/pro/api/access" ? json({ access: false }) : json({ user: { email: "ada@example.com" } }),
      ),
    )
    await mount(true)
    await act(async () => {
      container
        .querySelector<HTMLButtonElement>('button[data-slot="account-slot"]')!
        .dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }))
    })
    expect(document.body.querySelector('[data-slot="badge"]')?.textContent).toBe("Free")
  })

  test("the last known account shows before the session check answers", async () => {
    localStorage.setItem("werewolf-account", "ada@example.com")
    localStorage.setItem("werewolf-pro-access", "1")
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})))
    await mount(true)
    const button = container.querySelector<HTMLButtonElement>('button[data-slot="account-slot"]')!
    expect(button.getAttribute("aria-label")).toBe("Account menu for ada@example.com")
  })

  test("a known signed-out visitor gets the user menu with Sign in at once", async () => {
    localStorage.setItem("werewolf-account", "")
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})))
    await mount(true)
    await openMenu()
    expect(menuLinks().map(([text]) => text)).toEqual(["Favorites", "Sign in"])
  })

  test("the session check updates the hint for the next page", async () => {
    vi.stubGlobal("fetch", proMember)
    await mount(true)
    expect(localStorage.getItem("werewolf-account")).toBe("ada@example.com")
    expect(localStorage.getItem("werewolf-pro-access")).toBe("1")
  })
})
