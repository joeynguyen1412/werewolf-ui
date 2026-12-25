import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, test } from "vitest"

import { readSeed } from "@werewolf-ui/tokens/build"
import { tokensCss } from "@werewolf-ui/tokens/resolve"

import { buildRegistry, writeRegistry } from "../scripts/build-registry.mjs"
import { registryItemUrl } from "../lib/site-url.mjs"
import { repoRoot } from "./helpers/tokens"

type RegistryFile = { path: string; type: string; content: string }
type RegistryItem = {
  $schema: string
  name: string
  type: string
  dependencies?: string[]
  registryDependencies?: string[]
  files: RegistryFile[]
}

const { registry, items } = buildRegistry() as { registry: { name: string; items: unknown[] }; items: RegistryItem[] }
const components = JSON.parse(fs.readFileSync(path.join(repoRoot, "components.json"), "utf8"))

// Bare package name from an npm spec: "@radix-ui/react-slot@^1.3.3" -> "@radix-ui/react-slot".
const packageName = (spec: string) => spec.replace(/^(@?[^@]+).*$/, "$1")
const importsOf = (source: string) => [...source.matchAll(/^import\s[^"']*["']([^"']+)["']/gm)].map((m) => m[1])
const PEERS = ["react", "react-dom"] // provided by the consumer's app

test("components.json declares the @werewolf registry with a public {name} URL", () => {
  expect(registry.name).toBe("werewolf")
  expect(components.registries["@werewolf"]).toMatch(/^https:\/\/.+\/r\/\{name\}\.json$/)
  expect(components.registries["@werewolf"]).not.toContain("localhost")
  expect(components.aliases.utils).toBe("@/registry/werewolf/lib/utils")
})

test("item names are unique", () => {
  const names = items.map((i) => i.name)
  expect(new Set(names).size).toBe(names.length)
})

test("cn is pinned to an exact version", () => {
  const utils = items.find((i) => i.name === "utils")!
  expect(utils.dependencies).toEqual(["cn@0.4.0"])
  const docs = JSON.parse(fs.readFileSync(path.join(repoRoot, "apps/docs/package.json"), "utf8"))
  expect(docs.dependencies.cn).toBe("0.4.0")
})

describe.each(items)("@werewolf/$name", (item) => {
  test("inlines every file with its source", () => {
    expect(item.$schema).toBe(JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")).$schema.replace(/registry\.json$/, "registry-item.json"))
    expect(item.$schema).toMatch(/\/registry-item\.json$/)
    for (const file of item.files) {
      if (file.path.startsWith("dist/")) continue // generated, see the tokens item below
      expect(file.content).toBe(fs.readFileSync(path.join(repoRoot, file.path), "utf8"))
    }
  })

  test("declares every package it imports, and only those", () => {
    const imported = new Set(
      item.files.flatMap((f) => importsOf(f.content)).filter((s) => !s.startsWith("@/") && !s.startsWith(".")).map((s) => (s.startsWith("@") ? s.split("/").slice(0, 2).join("/") : s.split("/")[0]))
    )
    for (const peer of PEERS) imported.delete(peer)
    expect(new Set((item.dependencies ?? []).map(packageName))).toEqual(imported)
  })

  test("declares every external registry item and bundles every internal import", () => {
    const files = new Set(item.files.map(file => file.path))
    const names: string[] = []
    for (const file of item.files) for (const specifier of importsOf(file.content)) {
      if (!specifier.startsWith("@/registry/werewolf/") && !specifier.startsWith(".")) continue
      const source = specifier.startsWith("@/") ? specifier.slice(2) : path.posix.normalize(path.posix.join(path.posix.dirname(file.path), specifier))
      const candidates = [source, `${source}.ts`, `${source}.tsx`, `${source}/index.ts`, `${source}/index.tsx`]
      if (candidates.some(candidate => files.has(candidate))) continue
      // Relative helper imports must be bundled with their importer, never silently ignored.
      expect(specifier.startsWith("."), `${item.name}: missing bundled module ${specifier} from ${file.path}`).toBe(false)
      const owner = items.find(candidate => candidate.files.some(owned => candidates.includes(owned.path)))
      expect(owner, `${item.name}: no registry owner for ${specifier}`).toBeDefined()
      if (owner) names.push(owner.name)
    }
    const expected = [...names, ...(item.type === "registry:ui" ? ["tokens"] : [])].map(name => registryItemUrl(name))
    expect(new Set(item.registryDependencies ?? [])).toEqual(new Set(expected))
  })

  if (item.type === "registry:ui") {
    test("has a spec in components/", () => {
      expect(fs.existsSync(path.join(repoRoot, "components", `${item.name}.spec.json`))).toBe(true)
    })
  }
})

test("writeRegistry writes one JSON per item plus the index, and the Vue, Svelte and Angular items in a folder each", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ww-r-"))
  const { vueNames, svelteNames, angularNames } = writeRegistry({ out })
  expect(fs.readdirSync(out).sort()).toEqual(["registry.json", "angular", "svelte", "vue", ...items.map((i) => `${i.name}.json`)].sort())
  for (const [framework, names, part] of [["vue", vueNames, "button/Button.vue"], ["svelte", svelteNames, "button/Button.svelte"], ["angular", angularNames, "button.ts"]] as const) {
    expect(fs.readdirSync(path.join(out, framework)).sort()).toEqual(["registry.json", ...names.map((name: string) => `${name}.json`)].sort())
    const button = JSON.parse(fs.readFileSync(path.join(out, framework, "button.json"), "utf8"))
    expect(button.files.map((f: { path: string }) => f.path)).toContain(`registry/werewolf/${framework}/ui/${part}`)
    expect(button.registryDependencies).toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`/r/${framework}/utils\\.json$`))]))
    expect(button.files.every((f: { content: string }) => f.content.length > 0)).toBe(true)
  }
})

describe("one-step install", () => {
  const tokens = items.find((i) => i.name === "tokens")!
  const alias = JSON.parse(fs.readFileSync(path.join(repoRoot, "tokens/alias.json"), "utf8"))

  test("the tokens item installs the Tailwind build as styles/werewolf.css", () => {
    expect(tokens.type).toBe("registry:file")
    expect(tokens.files).toHaveLength(1)
    expect(tokens.files[0]).toMatchObject({ path: "dist/tokens/web/tailwind.css", type: "registry:file", target: "styles/werewolf.css" })
    expect(tokens.files[0].content).toBe(tokensCss(readSeed(path.join(repoRoot, "tokens/seed.json")), alias, "light"))
  })

  test("every registry:ui item depends on the tokens item", () => {
    for (const item of items.filter((i) => i.type === "registry:ui")) {
      expect(item.registryDependencies, item.name).toContain(registryItemUrl("tokens"))
    }
  })

  test("published files have no @werewolf/ names, only full URLs", () => {
    for (const item of items) {
      for (const dep of item.registryDependencies ?? []) expect(dep, item.name).toMatch(/^https:\/\/[^/]+\/r\/[a-z-]+\.json$/)
    }
    // The source registry.json keeps the short names.
    expect(JSON.stringify(registry)).toContain("@werewolf/tokens")
  })

  test("--base points the dependency URLs at another origin", () => {
    const local = (buildRegistry({ base: "http://localhost:3100" }).items as RegistryItem[]).find((i) => i.name === "button")!
    expect(local.registryDependencies).toEqual(["http://localhost:3100/r/utils.json", "http://localhost:3100/r/tokens.json"])
  })

  test("the tokens file is byte-identical to the token build output, light on :root like a new app", async () => {
    const { build } = await import("@werewolf-ui/tokens/build")
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "ww-tokens-"))
    await build({ out, colorMode: "light" })
    expect(tokens.files[0].content).toBe(fs.readFileSync(path.join(out, "web/tailwind.css"), "utf8"))
  })
})
