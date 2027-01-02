import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { beforeAll, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { readBuiltTokens } from "@werewolf-ui/tokens/read"

import { groupTokens, TOKEN_SECTIONS, tokenSection } from "@/lib/token-groups"
import TokensPage from "@/app/[lang]/(docs)/docs/tokens/page"
import { buildTokens, ensureBuiltTokens, repoRoot } from "./helpers/tokens"

let names: string[] = []
beforeAll(async () => {
  names = (await buildTokens()).names
  // The page reads built token JSON, and the hooks run tests without build:tokens, so a stale dist is rebuilt here.
  await ensureBuiltTokens(path.join(repoRoot, "dist/tokens"), names)
}, 60_000)

test("a built token folder that lacks a token is rebuilt, a current one is left alone", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ww-dist-"))
  expect(await ensureBuiltTokens(dir, names)).toBe(true)
  expect(await ensureBuiltTokens(dir, names)).toBe(false)
  const file = path.join(dir, "json/base.tokens.json")
  const stale = JSON.parse(fs.readFileSync(file, "utf8"))
  delete stale.size.icon.sm
  fs.writeFileSync(file, JSON.stringify(stale))
  expect(await ensureBuiltTokens(dir, names)).toBe(true)
  expect((readBuiltTokens(path.join(dir, "json"), { theme: "dark" }).tokens as Record<string, string>)["size-icon-sm"]).toBe("12px")
  fs.rmSync(dir, { recursive: true, force: true })
}, 60_000)

test("every built token has exactly one home: a Tokens page section or the Colors page", () => {
  expect(names.length).toBeGreaterThan(100)
  for (const name of names) expect(() => tokenSection(name), name).not.toThrow()
})

test("a token with an unknown prefix fails loudly instead of landing in a catch-all", () => {
  expect(() => tokenSection("gradient-hero")).toThrow(/token-groups/)
})

test("every section has tokens, and the groups cover every non-Colors token once", () => {
  const groups = groupTokens(names)
  for (const section of TOKEN_SECTIONS) expect(groups[section].length, section).toBeGreaterThan(0)
  const placed = TOKEN_SECTIONS.flatMap((s) => groups[s])
  expect(placed.sort()).toEqual(names.filter((n) => tokenSection(n) !== "Colors").sort())
})

test("a new token with a known prefix joins its section without code changes", () => {
  expect(groupTokens([...names, "spacing-5xl", "radius-huge", "duration-instant"]).Spacing).toContain("spacing-5xl")
  expect(tokenSection("radius-huge")).toBe("Radius")
  expect(tokenSection("duration-instant")).toBe("Motion")
})

test("the Tokens page shows every token in its own section and has no catch-all section", async () => {
  const markup = renderToStaticMarkup(await TokensPage({ params: Promise.resolve({ lang: "en" }) }))
  expect(markup).not.toContain("New tokens")
  // Split the page at each h2; the text before the first h2 is the header.
  const sections = new Map(
    markup
      .split(/<h2[^>]*>/)
      .slice(1)
      .map((chunk) => [chunk.slice(0, chunk.indexOf("</h2>")).replace(/&#x27;/g, "'"), chunk] as const)
  )
  expect([...sections.keys()]).toEqual([...TOKEN_SECTIONS])
  const groups = groupTokens(names)
  for (const section of TOKEN_SECTIONS) {
    for (const token of groups[section]) {
      expect(sections.get(section), `${token} in ${section}`).toMatch(new RegExp(`data-slot="token"[^>]*>(?:<span[^>]*></span>)?${token}<`))
    }
  }
})

test("the Size section shows each icon token with an icon of its size and explains the three steps", async () => {
  const markup = renderToStaticMarkup(await TokensPage({ params: Promise.resolve({ lang: "en" }) }))
  const size = markup.split(/<h2[^>]*>/).find((chunk) => chunk.startsWith("Size"))!
  for (const step of ["sm", "md", "lg"]) {
    const row = size.split("<div class=\"flex items-center gap-lg\">").find((chunk) => chunk.includes(`>size-icon-${step}<`))!
    expect(row, step).toBeTruthy()
    expect(row, step).toContain("<svg")
    expect(row, step).toContain(`width:var(--size-icon-${step})`)
    expect(row, step).toContain(`height:var(--size-icon-${step})`)
    expect(row, step).not.toContain("w-16")
  }
  expect(size).toContain("Icon sizes")
  expect(size).toContain("size-icon-md 16px")
  const vi = renderToStaticMarkup(await TokensPage({ params: Promise.resolve({ lang: "vi" }) }))
  expect(vi).toContain("Cỡ icon")
})

test("token-values reads via @werewolf-ui/tokens/read without pulling build, write, or style-dictionary", () => {
  const source = fs.readFileSync(path.join(repoRoot, "apps/docs/lib/token-values.ts"), "utf8")
  expect(source).toContain("@werewolf-ui/tokens/read")
  expect(source).not.toContain("@werewolf-ui/tokens/build")
  expect(source).not.toContain("@werewolf-ui/tokens/write")
  expect(source).not.toContain("style-dictionary")
})
