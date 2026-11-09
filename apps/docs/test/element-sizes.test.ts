import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import { compile } from "@tailwindcss/node"

import { buildTokens, repoRoot } from "./helpers/tokens"

// Agents guess element size classes that do not exist (h-sm, w-element-xs, h-element-xs). These are the only ones:
// one four-step ladder, sm, md, lg and xl, the same set on every screen (touch raises the values, not the names). The
// table in skills/werewolf-design/references/size-loading.md and DESIGN.md 9 lists them. No xs: sm is the smallest control.
const VALID = new Set(["h", "w", "size"].flatMap((p) => ["sm", "md", "lg", "xl"].map((s) => `${p}-element-${s}`)))

const SIZE_LIKE = /(?<![\w-])(?:(?:min-|max-)?[hw]|size)-element-[\w-]+|(?<![\w-])[hw]-(?:xs|sm|md|lg|xl)(?![\w-])/g

// Docs name the wrong guesses on purpose in one line that starts with "Not valid:".
const scan = (text: string) =>
  text
    .split("\n")
    .filter((line) => !/^\s*Not valid:/.test(line))
    .flatMap((line) => line.match(SIZE_LIKE) ?? [])

const uiDir = path.join(repoRoot, "registry/werewolf/ui")
const specDir = path.join(repoRoot, "components")
const sources: [string, string][] = [
  ...fs.readdirSync(uiDir).filter((f) => f.endsWith(".tsx")).map((f): [string, string] => [`registry/werewolf/ui/${f}`, fs.readFileSync(path.join(uiDir, f), "utf8")]),
  ...fs.readdirSync(specDir).filter((f) => f.endsWith(".spec.json")).map((f): [string, string] => {
    const examples: { code: string }[] = JSON.parse(fs.readFileSync(path.join(specDir, f), "utf8")).examples ?? []
    return [`components/${f} examples`, examples.map((e) => e.code).join("\n")]
  }),
  ...fs.readdirSync(path.join(repoRoot, "skills/werewolf-design"), { recursive: true }).flatMap((name): [string, string][] => {
    const rel = String(name).replaceAll(path.sep, "/")
    if (!rel.endsWith(".md") || rel.startsWith("evals/")) return []
    return [[`skills/werewolf-design/${rel}`, fs.readFileSync(path.join(repoRoot, "skills/werewolf-design", rel), "utf8")]]
  }),
  ...["DESIGN.md"].map((f): [string, string] => [f, fs.readFileSync(path.join(repoRoot, f), "utf8")]),
]

describe.each(sources)("%s", (file, text) => {
  test("uses only valid element size classes", () => {
    const invalid = scan(text).filter((c) => !VALID.has(c))
    expect(invalid, `${file}: element sizes are h-, w- and size-element-sm|md|lg|xl`).toEqual([])
  })
})

test("the scan catches the guesses and skips look-alikes", () => {
  for (const bad of ["h-sm", "w-md", "hover:h-lg", "h-xl", "h-element-xs", "w-element-xs", "size-element-xs", "min-w-element-md", "max-w-element-sm", "h-element-md-mobile", "h-element-xl-mobile", "h-element-2xl"]) {
    expect(scan(`<div className="${bad}" />`), bad).toEqual([bad.replace(/^.*:/, "")])
    expect(VALID.has(bad.replace(/^.*:/, "")), bad).toBe(false)
  }
  for (const other of ["max-w-md", "max-w-sm", "w-full", "size-4", "size-(--size-element-lg)", "min-h-(--size-element-sm)", "min-h-(--size-element-xl)", "--height-element-md", "rounded-element"]) {
    expect(scan(`<div className="${other}" />`).filter((c) => !VALID.has(c)), other).toEqual([])
  }
  expect(scan("Not valid: no `h-sm` shorthand.")).toEqual([])
})

describe("the valid set matches the Tailwind output", () => {
  let css = ""
  let emptyLength = 0
  const generates = async (c: string) => (await compile(css, { base: repoRoot, onDependency() {} })).build([c]).length > emptyLength
  beforeAll(async () => {
    const { tailwindCss } = await buildTokens()
    css = `@import "tailwindcss";\n@import "${tailwindCss}";`
    emptyLength = (await compile(css, { base: repoRoot, onDependency() {} })).build([]).length
  }, 60_000)

  test("inline size classes generate CSS in every property, the guesses do not", async () => {
    for (const p of ["h", "w", "size", "min-h", "min-w"]) {
      for (const s of ["xs", "sm", "md"]) expect(await generates(`${p}-inline-${s}`), `${p}-inline-${s}`).toBe(true)
    }
    for (const c of ["h-inline-xl", "h-inline-lg", "size-inline-2xs", "max-w-inline-sm"]) expect(await generates(c), c).toBe(false)
    const built = (await compile(css, { base: repoRoot, onDependency() {} })).build(["min-h-inline-sm", "min-w-inline-md", "h-inline-xs"])
    expect(built).toMatch(/min-height:\s*var\(--[a-z-]*inline-sm\)/)
    expect(built).toMatch(/min-width:\s*var\(--[a-z-]*inline-md\)/)
  }, 60_000)

  test("icon size classes generate CSS in size, width and height, the guesses do not", async () => {
    for (const p of ["h", "w", "size"]) {
      for (const s of ["sm", "md", "lg"]) expect(await generates(`${p}-icon-${s}`), `${p}-icon-${s}`).toBe(true)
    }
    for (const c of ["h-icon-xs", "size-icon-xl", "size-icon-2xs", "max-w-icon-sm"]) expect(await generates(c), c).toBe(false)
    const built = (await compile(css, { base: repoRoot, onDependency() {} })).build(["size-icon-md", "h-icon-sm", "w-icon-lg"])
    expect(built).toMatch(/var\(--[a-z-]*icon-md\)/)
    expect(built).toMatch(/height:\s*var\(--[a-z-]*icon-sm\)/)
    expect(built).toMatch(/width:\s*var\(--[a-z-]*icon-lg\)/)
  }, 60_000)

  test("every valid class generates CSS, the guesses do not", async () => {
    for (const c of VALID) expect(await generates(c), c).toBe(true)
    for (const c of ["h-sm", "h-md", "h-element-xs", "w-element-xs", "size-element-xs", "h-element-2xl"]) expect(await generates(c), c).toBe(false)
  }, 60_000)
})
