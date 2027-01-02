import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import { build } from "@werewolf-ui/tokens/build"

import { LLMS_DOCS, docFor, llmsFullTxt, llmsTxt, markdownFor } from "@/lib/docs/all"
import { components } from "@/lib/nav"
import { repoRoot } from "./helpers/tokens"

// The pages read built token JSON. CI runs tests before build:tokens, so build it when missing.
beforeAll(async () => {
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/werewolf.resolver.json")))
    await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

const SITE = "https://www.werewolf-ui.dev"
const pagePaths = () => [...LLMS_DOCS, ...components.map((c) => `/components/${c.name}`)]

describe("/llms-full.txt", () => {
  test("the route answers 200 as plain text with the full text", async () => {
    const { GET } = await import("@/app/llms-full.txt/route")
    const res = GET()
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8")
    const body = await res.text()
    expect(body).toBe(llmsFullTxt())
    expect(body.startsWith("# Werewolf\n")).toBe(true)
  })

  test("holds the Markdown of every English docs page and component, in the order llms.txt lists them", () => {
    const text = llmsFullTxt()
    let from = 0
    for (const p of pagePaths()) {
      const source = `Source: ${SITE}${p}.md`
      const at = text.indexOf(source, from)
      expect(at, source).toBeGreaterThanOrEqual(from)
      expect(text.indexOf(markdownFor(p, "en")!.trim(), at), p).toBe(at + source.length + 2)
      from = at
    }
    expect(text.match(/^Source: /gm)).toHaveLength(LLMS_DOCS.length + components.length)
  })

  test("names every page's title and covers exactly the pages llms.txt links", () => {
    const text = llmsFullTxt()
    for (const p of LLMS_DOCS) expect(text).toContain(`\n# ${docFor(p, "en")!.title}\n`)
    for (const c of components) expect(text).toContain(`\n# ${docFor(`/components/${c.name}`, "en")!.title}\n`)
    const linked = [...llmsTxt().matchAll(/\]\(([^)]+\.md)\)/g)].map((m) => m[1])
    const sources = [...text.matchAll(/^Source: (.+)$/gm)].map((m) => m[1])
    expect(sources).toEqual(linked)
  })

  test("has no Vietnamese page", () => {
    const text = llmsFullTxt()
    for (const source of text.matchAll(/^Source: (.+)$/gm)) expect(source[1]).not.toContain("/vi/")
    for (const p of pagePaths()) {
      const vi = markdownFor(p, "vi")!.trim()
      const en = markdownFor(p, "en")!.trim()
      if (vi !== en) expect(text, p).not.toContain(vi)
    }
  })

  test("has no pricing page, no price and no launch date", () => {
    const text = llmsFullTxt()
    const pricing = docFor("/pricing", "en")!
    expect(text).not.toContain(`# ${pricing.title}`)
    expect(text).not.toContain(pricing.description)
    expect(text).not.toMatch(/^Source: \S+\/(pricing|pro|terms|privacy)\.md$/m)
    expect(text).not.toContain(`${SITE}/pricing`)
    expect(text).not.toMatch(/[$€£]\s?\d[\d.,]*\s?(\/|per |USD|a month|a year|month|year)/i)
    expect(text).not.toMatch(/\b\d+(\.\d+)?\s?(USD|VND|EUR)\b/)
    expect(text).not.toMatch(/\bper (month|year|seat)\b|\/(month|mo|year|yr)\b/i)
    expect(text).not.toContain('"offers"')
    expect(text).not.toMatch(/\b(launch(es|ed)? (on|in)|launch date|early.bird|discount|coupon)\b/i)
  })
})
