import { describe, expect, test } from "vitest"

import nextConfig, { ROOT_VARY } from "../next.config.mjs"
import { VARY_LANG } from "../proxy"

type Rule = { source: string; headers: { key: string; value: string }[] }

describe("security headers", () => {
  test("every docs path gets the policy, /pro is left to the Pro zone", async () => {
    const rules = (await nextConfig.headers!()) as Rule[]
    const { source, headers } = rules.find((rule) => rule.headers.some((h) => h.key === "Content-Security-Policy"))!
    // The framework matches the source as a path-to-regexp pattern; the group here is a plain regular expression.
    const matches = (path: string) => new RegExp(`^${source}$`).test(path)
    for (const path of ["/", "/vi", "/docs/installation", "/components/button", "/r/button.json", "/pricing", "/promo", "/demo/dashboard-before.html", "/pro/license", "/vi/pro/license"])
      expect(matches(path), path).toBe(true)
    for (const path of ["/pro", "/pro/", "/pro/vi", "/pro/api/access", "/pro/pricing", "/pro/licenses", "/pro/license/extra"]) expect(matches(path), path).toBe(false)

    const byKey = Object.fromEntries(headers.map((h) => [h.key, h.value]))
    expect(byKey["Content-Security-Policy"]).toContain("frame-ancestors 'self'")
    expect(byKey["Content-Security-Policy"]).toContain("object-src 'none'")
    expect(byKey["X-Frame-Options"]).toBe("SAMEORIGIN")
    expect(byKey["X-Content-Type-Options"]).toBe("nosniff")
    expect(byKey["Referrer-Policy"]).toBe("strict-origin-when-cross-origin")
    expect(byKey["Permissions-Policy"]).toContain("camera=()")
    expect(byKey["Strict-Transport-Security"]).toBe("max-age=63072000; includeSubDomains; preload")
  })

  test("the root varies on what proxy.ts reads to pick its language", async () => {
    // proxy.ts rewrites agents to /en; the page response drops a Vary set on that rewrite, so next.config sets it.
    const rules = (await nextConfig.headers!()) as Rule[]
    const root = rules.filter((rule) => rule.source === "/").flatMap((rule) => rule.headers)
    // OpenNext replaces Next's Vary with the one from next.config, so the root value repeats Next's four names, then VARY_LANG.
    expect(root).toContainEqual({ key: "Vary", value: ROOT_VARY })
    expect(ROOT_VARY.endsWith(VARY_LANG)).toBe(true)
    expect(ROOT_VARY).toBe("rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, " + VARY_LANG)
    for (const key of ["Cookie", "Accept-Language", "Accept", "User-Agent"]) expect(ROOT_VARY.split(", ")).toContain(key)
  })
})
