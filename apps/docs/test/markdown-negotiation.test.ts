import { NextRequest } from "next/server"
import { describe, expect, test } from "vitest"

import nextConfig, { ACCEPT_VARY_SOURCE, DOCS_VARY, NEXT_VARY, ROOT_VARY } from "../next.config.mjs"
import { VARY_ACCEPT, VARY_LANG, proxy, wantsMarkdown } from "../proxy"

const visit = (path: string, accept?: string, extra: Record<string, string> = {}) =>
  proxy(new NextRequest(`http://localhost:3100${path}`, { headers: { ...(accept === undefined ? {} : { accept }), ...extra } }))

const rewrite = (path: string, accept?: string) => visit(path, accept).headers.get("x-middleware-rewrite")

describe("Markdown content negotiation", () => {
  test("Accept: text/markdown gets the page's Markdown route, with Vary: Accept", () => {
    for (const [path, target] of [
      ["/docs/installation", "/md/en/docs/installation"],
      ["/components/button", "/md/en/components/button"],
      ["/docs/foundations/colors", "/md/en/docs/foundations/colors"],
      ["/vi/docs/installation", "/md/vi/docs/installation"],
      ["/vi/components/button", "/md/vi/components/button"],
      ["/vi", "/md/vi/index"],
      ["/", "/md/en/index"],
    ]) {
      const res = visit(path, "text/markdown")
      expect(res.headers.get("x-middleware-rewrite"), path).toBe("http://localhost:3100" + target)
      expect(res.headers.get("location"), path).toBeNull()
      expect(res.headers.get("vary"), path).toBe(path === "/" ? VARY_LANG : VARY_ACCEPT)
    }
  })

  test("a Markdown request skips the saved language and the region on the root, like any agent", () => {
    const res = visit("/", "text/markdown", { cookie: "ww_lang=vi", "cf-ipcountry": "VN", "accept-language": "vi" })
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/md/en/index")
  })

  test("an agent that lists text/markdown first or with a weight still gets Markdown", () => {
    for (const accept of ["text/markdown, text/html", "text/markdown, text/html;q=0.9, */*;q=0.1", "text/markdown;q=0.5, */*;q=0.1", "TEXT/MARKDOWN", "text/plain, text/markdown"])
      expect(rewrite("/docs/tokens", accept), accept).toBe("http://localhost:3100/md/en/docs/tokens")
  })

  test("a browser or a plain client gets HTML: the English page through the /en rewrite, Vietnamese untouched", () => {
    for (const accept of [
      undefined,
      "*/*",
      "text/html",
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "text/html, text/markdown;q=0.5",
      "text/markdown;q=0, text/html",
      "text/*",
      "application/json",
    ]) {
      expect(wantsMarkdown(new NextRequest("http://localhost:3100/docs/tokens", { headers: accept === undefined ? {} : { accept } })), String(accept)).toBe(false)
      expect(rewrite("/docs/tokens", accept), String(accept)).toBe("http://localhost:3100/en/docs/tokens")
      expect(rewrite("/vi/docs/tokens", accept), String(accept)).toBeNull()
      expect(rewrite("/", accept), String(accept)).toBe("http://localhost:3100/en")
    }
  })

  test("the root keeps its language Vary for a browser, and the redirect for a visitor from Vietnam", () => {
    expect(visit("/", "text/html").headers.get("vary")).toBe(VARY_LANG)
    const res = visit("/", "text/html", { "cf-ipcountry": "VN" })
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("http://localhost:3100/vi")
  })

  test("/pro, /ingest and the Pro License Agreement are left alone, whatever Accept says", () => {
    for (const path of ["/pro", "/pro/pricing", "/pro/license", "/pro/vi", "/ingest/e", "/vi/pro/license"]) {
      const res = visit(path, "text/markdown")
      expect(res.headers.get("x-middleware-rewrite"), path).toBeNull()
      expect(res.headers.get("location"), path).toBeNull()
      expect(res.headers.get("vary"), path).toBeNull()
    }
  })

  test("the redirects still come before the negotiation", () => {
    expect(visit("/en/docs/tokens", "text/markdown").headers.get("location")).toBe("http://localhost:3100/docs/tokens")
    expect(visit("/license", "text/markdown").headers.get("location")).toBe("http://localhost:3100/pro/license")
  })

  test("both variants of a docs page take Vary: Accept from next.config, and nothing else does", async () => {
    type Rule = { source: string; headers: { key: string; value: string }[] }
    const rules = (await nextConfig.headers!()) as Rule[]
    const rule = rules.find((r) => r.source === ACCEPT_VARY_SOURCE)!
    // OpenNext replaces Next's Vary with the one from next.config, so the configured value repeats Next's four names.
    expect(NEXT_VARY).toBe("rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch")
    expect(rule.headers).toEqual([
      { key: "Vary", value: "rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept" },
    ])
    expect(DOCS_VARY).toBe("rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept")
    const matches = (path: string) => new RegExp("^" + ACCEPT_VARY_SOURCE + "$").test(path)
    for (const path of ["/docs/installation", "/components/button", "/pricing", "/vi", "/vi/docs/installation", "/promo", "/vi/promo"])
      expect(matches(path), path).toBe(true)
    for (const path of [
      "/", "/pro", "/pro/", "/pro/vi", "/pro/license", "/vi/pro/license", "/vi/pro",
      "/ingest/e", "/api/registry-description", "/_next/static/a", "/llms.txt", "/r/button.json", "/docs/installation.md", "/sitemap.xml", "/og/og-vi.png",
    ])
      expect(matches(path), path).toBe(false)
    // The root keeps ROOT_VARY: Next's four names plus what proxy.ts reads to pick the language.
    expect(rules.filter((r) => r.source === "/").flatMap((r) => r.headers)).toContainEqual({ key: "Vary", value: ROOT_VARY })
  })

  test("the root Vary repeats Next's four names and keeps the old root values", async () => {
    // OpenNext replaces Next's Vary with the one from next.config, so the root would otherwise lose the RSC names.
    type Rule = { source: string; headers: { key: string; value: string }[] }
    const rules = (await nextConfig.headers!()) as Rule[]
    const full = "rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Cookie, Accept-Language, Accept, User-Agent"
    expect(rules.filter((r) => r.source === "/").flatMap((r) => r.headers)).toEqual([{ key: "Vary", value: full }])
    expect(ROOT_VARY).toBe(full)
    expect(DOCS_VARY).toBe("rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept")
  })
})
