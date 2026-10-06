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

/** Class candidates in a component: whitespace-separated words inside double-quoted strings, minus imports, comments and
 * quoted object keys such as the "destructive-soft" variant name. */
function classCandidates(source: string): string[] {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^import .*$/gm, "")
    // data-slot values are names (card-header), not classes.
    .replace(/data-slot="[^"]*"/g, "")
  const strings = [...code.matchAll(/(^[ \t]*)?"([^"\n]*)"([ \t]*:)?/gm)].filter((m) => !(m[1] !== undefined && m[3])).map((m) => m[2])
  // Single-quoted and template strings too (cn('p-4'), `gap-2 ${x}`), read after the double-quoted ones are removed so
  // the quotes inside [class*='size-'] don't count. Template interpolations are dropped, not guessed.
  const rest = code.replace(/"[^"\n]*"/g, '""')
  for (const m of rest.matchAll(/'([^'\n]*)'|`([^`]*)`/g)) strings.push((m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, " "))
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
    const source = fs.readFileSync(file, "utf8")
    const candidates = classCandidates(source)
    // A component that reuses another one's class strings (AlertDialog imports Dialog's, Pagination Button's variants)
    // only adds a few of its own.
    const reusesClasses = /^import \{[^}]*(?:ClassName|Variants)\b[^}]*\} from "@\/registry\/werewolf\/ui\//m.test(source)
    expect(candidates.length).toBeGreaterThan(reusesClasses ? 0 : 10)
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
  { name: "color function", re: /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix|color|light-dark)\(/ },
  { name: "Tailwind palette class", re: /\b(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|inset-ring|inset-shadow|text-shadow|outline|fill|stroke|from|via|to|divide|placeholder|decoration|shadow|accent|caret)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/ },
  { name: "dark: variant (tokens switch modes on their own)", re: /\bdark:[a-z[*&]/ },
]

test("the hardcoded color check catches what agents write out of habit", () => {
  const hit = (src: string) => HARDCODED.some(({ re }) => re.test(src))
  for (const bad of ["#fff", "#1a1a1a", "#ffffff33", "bg-[#0a0a0a]", "rgb(0 0 0)", "rgba(0,0,0,.5)", "hsl(0 0% 0%)", "oklch(0.5 0.1 200)", "color-mix(in oklab, red, blue)", "color(display-p3 1 0 0)", "light-dark(white, black)", "bg-red-500", "text-white", "border-t-gray-200", "border-x-zinc-800", "ring-offset-white", "hover:bg-slate-50", "inset-shadow-black", "dark:bg-accent"]) {
    expect(hit(bad), bad).toBe(true)
  }
  for (const good of ["bg-accent", "text-text-primary", "border-border-control", "ring-1", "text-heading-1", "#preview", "href=\"#install\"", "shadow-raised", "border-t", "to-transparent"]) {
    expect(hit(good), good).toBe(false)
  }
})

describe.each([...registryFiles, ...docsFiles])("%s", (file) => {
  test("hardcodes no colors", () => {
    const source = fs.readFileSync(file, "utf8")
    for (const { name, re } of HARDCODED) expect(source.match(re)?.[0], `${rel(file)}: ${name}`).toBeUndefined()
  })
})

// Tailwind's numeric scale stays on (size-4, w-64 need it), so p-4 or gap-1.5 still produce CSS. Components must use the
// spacing tokens instead (p-lg, gap-sm), see DECISIONS 2026-10-05. Matches any variant prefix, negative margins and
// arbitrary values (p-[13px], p-(--var)). Zero (p-0) stays allowed: there is no zero spacing token.
const NUMERIC_SPACING = /^(?:[^\s:]+:)*-?(?:p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y)-(?:(?!0$)\d+(?:\.\d+)?|px|\[[^\]]*\]|\([^)]*\))$/

describe.each(registryFiles.filter((f) => f.endsWith(".tsx")))("%s", (file) => {
  test("uses spacing tokens, never numeric padding, margin, gap or space classes", () => {
    const numeric = classCandidates(fs.readFileSync(file, "utf8")).filter((c) => NUMERIC_SPACING.test(c))
    expect(numeric, `${rel(file)}: use p-md, gap-sm, ... (spacing-xs to spacing-4xl)`).toEqual([])
  })
})

test("the numeric spacing check catches what agents write out of habit", () => {
  for (const bad of ["p-4", "px-2", "py-1.5", "gap-2", "gap-x-1", "space-y-4", "-mt-2", "hover:px-3", "sm:p-6", "m-px", "p-0.5", "p-[13px]", "gap-[6px]", "hover:mt-[2px]", "-mx-[1rem]", "p-(--my-gap)", "gap-(--spacing-md)"]) {
    expect(NUMERIC_SPACING.test(bad), bad).toBe(true)
  }
  for (const good of ["p-md", "px-lg", "gap-sm", "space-y-xs", "size-4", "w-64", "h-element-md", "-translate-1/2", "top-1/2", "pt-lg", "p-0", "pt-0", "gap-0", "-mt-0", "w-[13px]"]) {
    expect(NUMERIC_SPACING.test(good), good).toBe(false)
  }
})
