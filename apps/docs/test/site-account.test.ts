import { describe, expect, test, vi } from "vitest"

import { initials, loadProAccount, signOutOfPro, type Fetcher } from "@/lib/site-account"
import { proHref, proLoginHref, proZoneEnabled, publicPath, sameOriginPath } from "@/lib/site-zone"

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe("Pro zone", () => {
  test("the zone, and with it the shared sign-in, switches on only with the Pro origin", () => {
    expect(proZoneEnabled({})).toBe(false)
    expect(proZoneEnabled({ NEXT_PUBLIC_PRO_ACCOUNTS: "1" })).toBe(false)
    expect(proZoneEnabled({ WEREWOLF_PRO_ORIGIN: "https://pro.example" })).toBe(true)
  })

  test("hrefs follow the Pro base path and language", () => {
    expect(proHref("en", "/account")).toBe("/pro/account")
    expect(proHref("vi", "/account")).toBe("/pro/vi/account")
    expect(proHref("en", "/")).toBe("/pro")
  })

  test("the login link returns to the current page and never to another origin", () => {
    expect(proLoginHref("en", "/docs/tokens")).toBe("/pro/login?next=%2Fdocs%2Ftokens")
    expect(proLoginHref("vi", "/vi")).toBe("/pro/vi/login?next=%2Fvi")
    expect(proLoginHref("en", "//evil.example")).toBe("/pro/login?next=%2F")
    expect(proLoginHref("en", "https://evil.example")).toBe("/pro/login?next=%2F")
    expect(proLoginHref("en", "/\\evil.example")).toBe("/pro/login?next=%2F")
    expect(proLoginHref("en", "/\t/evil.example")).toBe("/pro/login?next=%2F")
    expect(proLoginHref("en", "/\n/evil.example")).toBe("/pro/login?next=%2F")
  })

  test("sameOriginPath keeps a same-origin path with its query and hash", () => {
    expect(sameOriginPath("/docs/tokens?x=1#a")).toBe("/docs/tokens?x=1#a")
  })

  test("publicPath drops the internal /en prefix", () => {
    expect(publicPath("/en/docs/tokens")).toBe("/docs/tokens")
    expect(publicPath("/en")).toBe("/")
    expect(publicPath("/vi/components")).toBe("/vi/components")
  })
})

describe("Pro account", () => {
  test("signed out when the session is null", async () => {
    const fetcher = vi.fn<Fetcher>(async () => json(null))
    expect(await loadProAccount(fetcher)).toEqual({ status: "signed-out" })
    expect(fetcher).toHaveBeenCalledWith("/pro/api/auth/get-session", {
      credentials: "same-origin",
      cache: "no-store",
    })
  })

  test("signed in with access from the access endpoint", async () => {
    const fetcher = vi.fn<Fetcher>(async (url) =>
      url === "/pro/api/access" ? json({ access: true }) : json({ user: { email: "ada@example.com" } }),
    )
    expect(await loadProAccount(fetcher)).toEqual({
      status: "signed-in",
      email: "ada@example.com",
      access: true,
    })
  })

  test("session and access are asked for together, in one round trip", async () => {
    let answer = () => {}
    const sessionAnswered = new Promise<void>((resolve) => (answer = resolve))
    const fetcher = vi.fn<Fetcher>(async (url) => {
      if (url === "/pro/api/access") return json({ access: true })
      await sessionAnswered
      return json({ user: { email: "ada@example.com" } })
    })
    const result = loadProAccount(fetcher)
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual(["/pro/api/auth/get-session", "/pro/api/access"])
    answer()
    expect(await result).toEqual({ status: "signed-in", email: "ada@example.com", access: true })
  })

  test("access errors mean no access, not signed out", async () => {
    const fetcher = vi.fn<Fetcher>(async (url) =>
      url === "/pro/api/access" ? json({ error: "unavailable" }, 503) : json({ user: { email: "ada@example.com" } }),
    )
    expect(await loadProAccount(fetcher)).toEqual({
      status: "signed-in",
      email: "ada@example.com",
      access: false,
    })
  })

  test("a missing zone or a network error turns the slot off", async () => {
    expect(await loadProAccount(async () => json({ error: "not-found" }, 404))).toEqual({ status: "off" })
    expect(await loadProAccount(async () => Promise.reject(new TypeError("offline")))).toEqual({ status: "off" })
  })

  test("sign out posts to the Pro auth route", async () => {
    const fetcher = vi.fn<Fetcher>(async () => json({ success: true }))
    await signOutOfPro(fetcher)
    expect(fetcher).toHaveBeenCalledWith("/pro/api/auth/sign-out", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: "{}",
    })
  })

  test("sign out fails when the response is not ok", async () => {
    await expect(signOutOfPro(async () => json({ error: "no" }, 500))).rejects.toThrow("Sign out failed")
  })

  test("initials take the first letter of the email", () => {
    expect(initials("ada@example.com")).toBe("A")
    expect(initials("  ")).toBe("?")
  })
})
