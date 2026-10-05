import fs from "node:fs"
import path from "node:path"
import { beforeAll, expect, test } from "vitest"

import { usage } from "@/lib/usage"
import { buildTokens, repoRoot } from "./helpers/tokens"

const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as {
  items: { name: string; type: string; title: string }[]
}
const uiItems = registry.items.filter((i) => i.type === "registry:ui")
const uiNames = uiItems.map((i) => i.name)
const uiTitles = new Set(uiItems.map((i) => i.title))

const lines = Object.entries(usage).flatMap(([name, u]) =>
  [...u.when.map((s) => ({ at: `${name}.when`, s })), ...u.whenNot.map((s) => ({ at: `${name}.whenNot`, s }))]
)

let tokenNames = new Set<string>()
beforeAll(async () => {
  tokenNames = new Set((await buildTokens()).names)
}, 60_000)

/** Words in a line that are token names. Token names are lowercase words joined by hyphens. */
const tokenWords = (s: string) =>
  (s.match(/[a-z0-9-]+/gi) ?? []).map((w) => w.toLowerCase().replace(/^-+|-+$/g, "")).filter((w) => tokenNames.has(w))

/** Component names a line recommends: the capitalized word after "Use" or "use". */
const recommended = (s: string) => [...s.matchAll(/\b[Uu]se ([A-Z][A-Za-z]*)/g)].map((m) => m[1])

test("every registry:ui component has usage, and nothing else does", () => {
  expect(Object.keys(usage).sort()).toEqual([...uiNames].sort())
  for (const name of uiNames) {
    expect(usage[name].when.length, `${name}.when`).toBeGreaterThan(0)
    expect(usage[name].whenNot.length, `${name}.whenNot`).toBeGreaterThan(0)
  }
})

test("every usage line is a non-blank string", () => {
  const bad = lines.filter(({ s }) => typeof s !== "string" || s.trim().length === 0).map(({ at }) => at)
  expect(bad).toEqual([])
})

test("usage copy has no em dash", () => {
  expect(JSON.stringify(usage)).not.toMatch(/\u2014/)
})

test("usage copy names no token", () => {
  expect(tokenNames.size).toBeGreaterThan(50)
  const hits = lines.flatMap(({ at, s }) => tokenWords(s).map((w) => `${at}: ${w}`))
  expect(hits, "describe the role in words; token names show only inside Token").toEqual([])
})

test('every "Use <Name>" points at a registry:ui component', () => {
  const refs = lines.flatMap(({ at, s }) => recommended(s).map((name) => ({ at, name })))
  expect(refs.length).toBeGreaterThan(0)
  const unknown = refs.filter(({ name }) => !uiTitles.has(name)).map(({ at, name }) => `${at}: ${name}`)
  expect(unknown, "recommend a registry component, or a native element in lowercase").toEqual([])
})

test("the checks catch bad copy", () => {
  expect(tokenWords("Pad it with spacing-md, then (--color-accent).")).toEqual(["spacing-md", "color-accent"])
  expect(recommended("Long content. Use Sheet; for a choice use Dialog, or use a native select.")).toEqual([
    "Sheet",
    "Dialog",
  ])
})
