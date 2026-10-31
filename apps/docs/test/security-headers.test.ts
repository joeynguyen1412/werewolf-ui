import { describe, expect, test } from "vitest"

import nextConfig from "../next.config.mjs"

type Rule = { source: string; headers: { key: string; value: string }[] }

describe("security headers", () => {
  test("every docs path gets the policy, /pro is left to the Pro zone", async () => {
    const rules = (await nextConfig.headers!()) as Rule[]
    expect(rules).toHaveLength(1)
    const [{ source, headers }] = rules
    // Next matches the source as a path-to-regexp pattern; the group here is a plain regular expression.
    const matches = (path: string) => new RegExp(`^${source}$`).test(path)
    for (const path of ["/", "/vi", "/docs/installation", "/components/button", "/r/button.json", "/pricing", "/promo", "/demo/dashboard-before.html"])
      expect(matches(path), path).toBe(true)
    for (const path of ["/pro", "/pro/", "/pro/vi", "/pro/api/access"]) expect(matches(path), path).toBe(false)

    const byKey = Object.fromEntries(headers.map((h) => [h.key, h.value]))
    expect(byKey["Content-Security-Policy"]).toContain("frame-ancestors 'self'")
    expect(byKey["Content-Security-Policy"]).toContain("object-src 'none'")
    expect(byKey["X-Frame-Options"]).toBe("SAMEORIGIN")
    expect(byKey["X-Content-Type-Options"]).toBe("nosniff")
    expect(byKey["Referrer-Policy"]).toBe("strict-origin-when-cross-origin")
    expect(byKey["Permissions-Policy"]).toContain("camera=()")
    expect(byKey["Strict-Transport-Security"]).toBe("max-age=63072000; includeSubDomains; preload")
  })
})
