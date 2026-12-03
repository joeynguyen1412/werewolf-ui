import fs from "node:fs"
import path from "node:path"

import { NextRequest } from "next/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import { contentViolations, pathViolations } from "../../../packages/cli/scripts/pro-guard.mjs"
import { docFor } from "@/lib/docs/all"
import { docToMarkdown } from "@/lib/docs/markdown"
import { config, proxy } from "../proxy"

// Everything under /pro belongs to the Pro zone, which next.config.mjs forwards to WEREWOLF_PRO_ORIGIN. The Pro License Agreement is
// a page of this site that lives under /pro, so it must never reach the zone.
const ORIGIN = "https://zone.example.test"

type Rewrite = { source: string; destination: string }

async function rewritesWith(origin: string | undefined): Promise<Rewrite[]> {
  vi.resetModules()
  vi.stubEnv("WEREWOLF_PRO_ORIGIN", origin ?? "")
  const { default: nextConfig } = await import("../next.config.mjs")
  return (await nextConfig.rewrites!()) as Rewrite[]
}

/** The simple path patterns of next.config.mjs as regular expressions: `:name*`, `:name+` and `:name`. */
function pattern(source: string): RegExp {
  const body = source
    .split(/(:[A-Za-z]+[*+]?)/)
    .map((part) => {
      if (!part.startsWith(":")) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      if (part.endsWith("*")) return "(?:.*)"
      if (part.endsWith("+")) return "(?:.+)"
      return "[^/]+"
    })
    .join("")
  return new RegExp(`^${body}$`)
}

/** The rewrite that answers `pathname`: the first rule whose source matches, as the framework picks it. */
const answer = (rules: Rewrite[], pathname: string) => rules.find((rule) => pattern(rule.source).test(pathname))

afterEach(() => vi.unstubAllEnvs())

describe("/pro/license is served by this site, never by the Pro zone", () => {
  test.each([
    ["no Pro zone", undefined],
    ["a Pro zone", ORIGIN],
  ])("the first rewrite for the license URLs is the license route, with %s", async (_name, origin) => {
    const rules = await rewritesWith(origin)
    expect(answer(rules, "/pro/license")?.destination).toBe("/en/license")
    expect(answer(rules, "/vi/pro/license")?.destination).toBe("/vi/license")
    expect(answer(rules, "/pro/license")?.destination.startsWith(ORIGIN)).toBe(false)
  })

  test("the license rules come before the zone rules, and the zone still answers everything else under /pro", async () => {
    const rules = await rewritesWith(ORIGIN)
    const sources = rules.map((rule) => rule.source)
    expect(sources.indexOf("/pro/license")).toBeGreaterThan(-1)
    expect(sources.indexOf("/pro/license")).toBeLessThan(sources.indexOf("/pro/:path*"))
    expect(sources.indexOf("/vi/pro/license")).toBeLessThan(sources.indexOf("/pro/:path*"))
    for (const pathname of ["/pro", "/pro/pricing", "/pro/vi", "/pro/vi/pricing", "/pro/api/access", "/pro/licenses", "/pro/license/extra"])
      expect(answer(rules, pathname)?.destination.startsWith(`${ORIGIN}/pro`), pathname).toBe(true)
  })

  test("without the Pro zone nothing under /pro/license is forwarded", async () => {
    const rules = await rewritesWith(undefined)
    expect(rules.filter((rule) => rule.source.startsWith("/pro"))).toEqual([{ source: "/pro/license", destination: "/en/license" }])
  })

  test("proxy.ts lets both license URLs through to those rewrites and keeps one address per page", () => {
    const run = (pathname: string) => proxy(new NextRequest(`http://localhost:3100${pathname}`))
    for (const pathname of ["/pro/license", "/vi/pro/license"]) {
      const res = run(pathname)
      expect(res.headers.get("x-middleware-next"), pathname).toBe("1")
      expect(res.headers.get("x-middleware-rewrite"), pathname).toBeNull()
      expect(res.headers.get("location"), pathname).toBeNull()
    }
    const english = run("/en/pro/license")
    expect(english.status).toBe(308)
    expect(english.headers.get("location")).toBe("http://localhost:3100/pro/license")
    for (const [from, to] of [["/license", "/pro/license"], ["/vi/license", "/vi/pro/license"]]) {
      const res = run(from)
      expect(res.status, from).toBe(308)
      expect(res.headers.get("location"), from).toBe(`http://localhost:3100${to}`)
    }
    const [matcher] = config.matcher
    for (const pathname of ["/pro/license", "/vi/pro/license", "/license", "/vi/license"]) expect(new RegExp(`^${matcher}$`).test(pathname), pathname).toBe(true)
  })
})

describe("the Pro guard has nothing to flag on /pro/license", () => {
  const root = path.resolve(__dirname, "../../..")
  const files = [
    "apps/docs/app/[lang]/license/page.tsx",
    "apps/docs/lib/legal.ts",
    "apps/docs/lib/legal/license.en.md",
    "apps/docs/test/license-route.test.ts",
    "apps/docs/test/legal-pages.test.tsx",
  ]

  test("no file of the page has a path segment named pro, or a Pro identifier in it", () => {
    for (const file of files) {
      expect(fs.existsSync(path.join(root, file)), file).toBe(true)
      expect(pathViolations(file), file).toEqual([])
      expect(contentViolations(file, fs.readFileSync(path.join(root, file), "utf8")), file).toEqual([])
    }
  })

  test("the rendered text, in both languages, and its Markdown version are clean", () => {
    for (const lang of ["en", "vi"] as const) {
      const markdown = docToMarkdown(docFor("/pro/license", lang)!)
      expect(markdown.length).toBeGreaterThan(10_000)
      expect(contentViolations(`/${lang}/pro/license`, markdown)).toEqual([])
    }
  })
})
