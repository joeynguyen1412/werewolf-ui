import fs from "node:fs"
import path from "node:path"
import { beforeAll, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { build } from "@werewolf-ui/tokens/build"

import { groupTokens, TOKEN_SECTIONS, tokenSection } from "@/lib/token-groups"
import TokensPage from "@/app/[lang]/(docs)/docs/tokens/page"
import { buildTokens, repoRoot } from "./helpers/tokens"

let names: string[] = []
beforeAll(async () => {
  names = (await buildTokens()).names
  // The page reads built token JSON; CI runs tests before build:tokens.
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/dark.json"))) await build({ out: path.join(repoRoot, "dist/tokens") })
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
