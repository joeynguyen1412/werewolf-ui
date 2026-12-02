import { describe, expect, test } from "vitest"
import { docToMarkdown } from "@/lib/docs/markdown"
import { referencesDoc } from "@/lib/docs/references"
import type { Block } from "@/lib/docs/types"

const locales = ["en", "vi"] as const
const tables = (lang: "en" | "vi") =>
  referencesDoc(lang).sections.flatMap((s) => s.blocks.filter((b): b is Extract<Block, { type: "table" }> => b.type === "table"))

describe("References page", () => {
  test("names the sources the design follows, each with its repository link", () => {
    const md = docToMarkdown(referencesDoc("en"))
    for (const repo of ["shadcn-ui/ui", "shadcn-ui/cn", "radix-ui/primitives", "vercel-labs/ui", "tabler/tabler-icons", "0kzh/glisse"]) {
      expect(md).toContain(`[${repo}](https://github.com/${repo})`)
    }
  })

  test("links UI SDK to its site as well as its repository", () => {
    for (const lang of locales) expect(docToMarkdown(referencesDoc(lang))).toContain("[ui-sdk.dev](https://ui-sdk.dev)")
  })

  test("links Glisse to its site as well as its repository", () => {
    for (const lang of locales) {
      const md = docToMarkdown(referencesDoc(lang))
      expect(md).toContain("[0kzh/glisse](https://github.com/0kzh/glisse)")
      expect(md).toContain("[glisse.kelvinzhang.com](https://glisse.kelvinzhang.com)")
    }
  })

  test.each(locales)("%s: every table row fills every column and has a link", (lang) => {
    for (const table of tables(lang)) {
      for (const r of table.rows) {
        expect(r).toHaveLength(table.head.length)
        expect(r.every((cell) => cell.trim() !== "")).toBe(true)
        expect(r.some((cell) => /\]\(https:\/\//.test(cell)) || table.head.length === 3, r[0]).toBe(true)
      }
    }
  })

  test("English and Vietnamese list the same rows and the same links", () => {
    const links = (lang: "en" | "vi") =>
      docToMarkdown(referencesDoc(lang)).match(/\]\(https:\/\/[^)]+\)/g)
    expect(links("vi")).toEqual(links("en"))
  })

  test("only absolute https links and site links, no em dash", () => {
    for (const lang of locales) {
      const md = docToMarkdown(referencesDoc(lang))
      expect(md).not.toContain("\u2014")
      for (const [, href] of md.matchAll(/\]\(([^)]+)\)/g)) expect(href).toMatch(/^(https:\/\/|\/docs\/)/)
    }
  })

  test("each repository is listed once", () => {
    const repos = tables("en").flatMap((t) => t.rows.map((r) => r[1])).filter((c) => c.startsWith("[") && c.includes("github.com"))
    expect(new Set(repos).size).toBe(repos.length)
  })
})
