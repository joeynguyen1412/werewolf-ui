import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import { compile } from "@tailwindcss/node"

import { buildTokens, repoRoot } from "./helpers/tokens"

const docsRoot = path.join(repoRoot, "apps/docs")

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return sourceFiles(p)
    return /\.(tsx?|css)$/.test(e.name) ? [p] : []
  })
}

const registryFiles = sourceFiles(path.join(repoRoot, "registry"))
const docsFiles = ["app", "lib"].flatMap((d) => sourceFiles(path.join(docsRoot, d)))
const rel = (f: string) => path.relative(repoRoot, f)

/** Class candidates in a component: whitespace-separated words inside double-quoted strings, minus imports and comments. */
function classCandidates(source: string): string[] {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^import .*$/gm, "")
  const strings = [...code.matchAll(/"([^"\n]*)"/g)].map((m) => m[1])
  return [...new Set(strings.flatMap((s) => s.split(/\s+/)))].filter((w) => /[-:]/.test(w) && !/^[@./]/.test(w))
}

let css = ""
let emptyLength = 0
beforeAll(async () => {
  const { tailwindCss } = await buildTokens()
  css = `@import "tailwindcss";\n@import "${tailwindCss}";`
  emptyLength = (await compile(css, { base: docsRoot, onDependency() {} })).build([]).length
}, 60_000)

/** True when Tailwind emits CSS for the class. A fresh compiler each time: build() is incremental. */
async function generates(candidate: string) {
  const compiler = await compile(css, { base: docsRoot, onDependency() {} })
  return compiler.build([candidate]).length > emptyLength
}

describe.each(registryFiles.filter((f) => f.endsWith(".tsx")))("%s", (file) => {
  test("every class resolves against the Werewolf Tailwind theme", async () => {
    const candidates = classCandidates(fs.readFileSync(file, "utf8"))
    expect(candidates.length).toBeGreaterThan(10)
    const unknown: string[] = []
    for (const c of candidates) if (!(await generates(c))) unknown.push(c)
    expect(unknown, `${rel(file)}: classes with no CSS (typo, removed Tailwind default, or wrong property for the token)`).toEqual([])
  }, 60_000)
})

test("the check rejects classes Werewolf removed or never had", async () => {
  for (const bad of ["bg-red-500", "text-white", "bg-black", "rounded-lg", "font-bold", "shadow-md", "bg-text-primary", "bg-overlay-hover", "text-background-page"]) {
    expect(await generates(bad), bad).toBe(false)
  }
  for (const good of ["bg-accent", "text-text-on-accent", "hover:overlay-hover", "h-element-md", "text-heading-1"]) {
    expect(await generates(good), good).toBe(true)
  }
}, 60_000)

const HARDCODED = [
  { name: "hex color", re: /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{1,5})?\b(?![-\w])/ },
  { name: "color function", re: /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix)\(/ },
  { name: "Tailwind palette class", re: /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|divide|placeholder|decoration|shadow|accent|caret)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/ },
  { name: "dark: variant (tokens switch modes on their own)", re: /\bdark:[a-z[*&]/ },
]

describe.each([...registryFiles, ...docsFiles])("%s", (file) => {
  test("hardcodes no colors", () => {
    const source = fs.readFileSync(file, "utf8")
    for (const { name, re } of HARDCODED) expect(source.match(re)?.[0], `${rel(file)}: ${name}`).toBeUndefined()
  })
})
