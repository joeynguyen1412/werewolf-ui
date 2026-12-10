import fs from "node:fs"
import path from "node:path"

import { describe, expect, test } from "vitest"

import nextConfig, { DOCS_HEADERS_SOURCE, LINK_HEADER } from "../next.config.mjs"
import { SITE_URL } from "../lib/site-url.mjs"

type Rule = { source: string; headers: { key: string; value: string }[] }

const LLMS = `<${SITE_URL}/llms.txt>; rel="describedby"; type="text/plain"`
const REGISTRY = `<${SITE_URL}/r/registry.json>; rel="service-desc"; type="application/json"`

describe("Link header for agent discovery", () => {
  test("points to llms.txt and the registry index with registered relations", () => {
    expect(LINK_HEADER).toBe(`${LLMS}, ${REGISTRY}`)
  })

  test("docs paths get it, the Pro zone does not", async () => {
    const rules = (await nextConfig.headers!()) as Rule[]
    const linkRules = rules.filter((rule) => rule.headers.some((h) => h.key === "Link"))
    expect(linkRules).toHaveLength(1)
    expect(linkRules[0].source).toBe(DOCS_HEADERS_SOURCE)
    expect(linkRules[0].headers).toEqual([{ key: "Link", value: LINK_HEADER }])

    const matches = (p: string) => new RegExp(`^${DOCS_HEADERS_SOURCE}$`).test(p)
    for (const p of ["/", "/vi", "/docs/installation", "/components/button", "/features", "/llms.txt", "/pro/license", "/vi/pro/license"])
      expect(matches(p), p).toBe(true)
    for (const p of ["/pro", "/pro/vi", "/pro/pricing"]) expect(matches(p), p).toBe(false)
  })

  test("the registry link is the built registry index", () => {
    const script = fs.readFileSync(path.resolve(import.meta.dirname, "../scripts/build-registry.mjs"), "utf8")
    // build-registry.mjs writes the index as registry.json into apps/docs/public/r, served at /r/registry.json.
    expect(script).toContain("'apps/docs/public/r'")
    expect(script).toContain("path.join(out, 'registry.json')")
  })

  test("public/_headers sets the same Link value for static files, which the Worker never sees", () => {
    const text = fs.readFileSync(path.resolve(import.meta.dirname, "../public/_headers"), "utf8")
    const blocks = text.split(/\n\s*\n/).map((block) => block.trim().split("\n").map((line) => line.trim()))
    const block = blocks.find(([pattern]) => pattern === "/*")!
    expect(block).toEqual(["/*", `Link: ${LINK_HEADER}`])
    expect(text.match(/^\s+Link:/gm)).toHaveLength(1)
    expect(text).toContain("/_next/static/*")
  })

  test("adds no Vary", async () => {
    const rules = (await nextConfig.headers!()) as Rule[]
    const linkRules = rules.filter((rule) => rule.headers.some((h) => h.key === "Link"))
    expect(linkRules.flatMap((rule) => rule.headers).map((h) => h.key)).toEqual(["Link"])
  })
})
