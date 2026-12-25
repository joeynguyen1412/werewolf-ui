import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

const docs = path.resolve(import.meta.dirname, "..")
const root = path.resolve(docs, "../..")

/** The file a runtime import points at inside this repository, or null for a package, a type or a data file. */
function resolve(specifier: string, from: string): string | null {
  const base = specifier.startsWith("@/registry/")
    ? path.join(root, specifier.slice(2))
    : specifier.startsWith("@/")
      ? path.join(docs, specifier.slice(2))
      : specifier.startsWith(".")
        ? path.resolve(path.dirname(from), specifier)
        : null
  if (!base) return null
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((file) => /\.(tsx?|mjs)$/.test(file) && fs.existsSync(file)) ?? null
}

/** Import path from a page to a module, following only imports that stay in the built code; null when there is none. */
function importPath(page: string, target: string): string[] | null {
  const start = path.join(docs, page)
  const from = new Map<string, string | null>([[start, null]])
  for (const file of from.keys()) {
    if (file === path.join(docs, target)) {
      const steps: string[] = []
      for (let step: string | null = file; step; step = from.get(step) ?? null) steps.unshift(path.relative(root, step))
      return steps
    }
    const source = fs.readFileSync(file, "utf8")
    for (const [, clause, specifier] of source.matchAll(/^(?:import|export)\s+(?!type\b)([^"';]*?\bfrom\s+)?["']([^"']+)["']/gm)) {
      const names = clause?.match(/^\{([^}]*)\}/)?.[1].split(",").map((name) => name.trim()).filter(Boolean)
      if (names?.length && names.every((name) => name.startsWith("type "))) continue
      const next = resolve(specifier, file)
      if (next && !from.has(next)) from.set(next, file)
    }
  }
  return null
}

// lib/example-scope.ts holds every component a demo may render, the rich text editor included. A page that reaches it
// through one small helper makes its visitors download all of them.
const PAGES = [
  "app/[lang]/layout.tsx",
  "app/[lang]/page.tsx",
  "app/[lang]/blog/page.tsx",
  "app/[lang]/terms/page.tsx",
  "app/[lang]/pricing/page.tsx",
  "app/[lang]/(docs)/docs/[slug]/page.tsx",
  "app/[lang]/(docs)/docs/tokens/page.tsx",
  "components/on-this-page.tsx",
]

test.each(PAGES)("%s does not load the component demos", (page) => {
  expect(importPath(page, "lib/example-scope.ts")).toBeNull()
})

test("the check follows imports: a component page does load them", () => {
  expect(importPath("app/[lang]/(library)/components/[name]/page.tsx", "lib/example-scope.ts")?.length).toBeGreaterThan(1)
})

test("no page loads posthog-js up front", () => {
  expect(fs.readFileSync(path.join(docs, "lib/analytics-client.tsx"), "utf8")).not.toMatch(/^import (?!type\b).*"posthog-js"/m)
})
