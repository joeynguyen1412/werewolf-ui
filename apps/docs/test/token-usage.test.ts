// Token names in the docs always render with Token, never as plain <code> or a bare {token} cell.
import fs from "node:fs"
import path from "node:path"
import { beforeAll, expect, test } from "vitest"

import { buildTokens, repoRoot } from "./helpers/tokens"

const docsRoot = path.join(repoRoot, "apps/docs")
function walk(abs: string): string[] {
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(abs, e.name)) : e.name.endsWith(".tsx") ? [path.join(abs, e.name)] : []
  )
}
const files = ["app", "lib"].flatMap((d) => walk(path.join(docsRoot, d)))
const rel = (f: string) => path.relative(repoRoot, f)

let names = new Set<string>()
beforeAll(async () => {
  names = new Set((await buildTokens()).names)
}, 60_000)

// A {token} or {x.token} expression shown as text: the variable that holds a token name.
const TOKEN_EXPR = /^\{\s*(\w+\.)?token\s*\}$/

/** Plain-text children of <tag>...</tag> with no nested element, and the tag that wraps them. */
function textElements(source: string) {
  return [...source.matchAll(/<([a-zA-Z]\w*)\b[^<>]*>([^<>]*)<\/\1>/g)].map((m) => ({ tag: m[1], text: m[2].trim() }))
}

test("no token name shows as plain <code>", () => {
  const hits: string[] = []
  for (const f of files) {
    for (const { tag, text } of textElements(fs.readFileSync(f, "utf8"))) {
      if (tag === "code" && (names.has(text) || TOKEN_EXPR.test(text))) hits.push(`${rel(f)}: <code>${text}</code>`)
    }
  }
  expect(names.size).toBeGreaterThan(50)
  expect(hits, "use <Token> for token names").toEqual([])
})

test("token-name variables render inside Token, not as a bare text cell", () => {
  const hits: string[] = []
  for (const f of files) {
    for (const { tag, text } of textElements(fs.readFileSync(f, "utf8"))) {
      if (tag !== "Token" && TOKEN_EXPR.test(text)) hits.push(`${rel(f)}: <${tag}>${text}</${tag}>`)
    }
  }
  expect(hits).toEqual([])
})

test("the check catches the plain forms", () => {
  const bad = `<code className="font-mono">color-accent</code><td className="x">{r.token}</td>`
  const found = textElements(bad).filter(({ tag, text }) => tag !== "Token" && (names.has(text) || TOKEN_EXPR.test(text)))
  expect(found.map((h) => h.tag)).toEqual(["code", "td"])
  expect(textElements(`<Token>{token}</Token>`).filter(({ tag }) => tag !== "Token")).toEqual([])
})

test("no token name hides in a plain string prop like note or description", () => {
  const hits: string[] = []
  for (const f of files) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/\b(note|description|title)="([^"]*)"/g)) {
      const words = m[2].split(/[\s,.:;()]+/).filter((w) => w.includes("-") || w.includes("."))
      for (const w of words) if (names.has(w) || w.startsWith("seed.")) hits.push(`${rel(f)}: ${m[1]}="…${w}…"`)
    }
  }
  expect(hits, "pass a ReactNode and wrap token names in <Token>").toEqual([])
})

test("docs show token names in mono", () => {
  const hits: string[] = []
  for (const f of files) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/<Token\b([^>]*)>/g)) {
      if (!/font-mono/.test(m[1])) hits.push(`${rel(f)}: <Token${m[1]}>`)
    }
  }
  expect(hits).toEqual([])
})
