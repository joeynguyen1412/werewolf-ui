import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, test } from "vitest"

import { buildRegistry, writeRegistry } from "../scripts/build-registry.mjs"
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

test("components.json declares the @werewolf registry with a {name} URL", () => {
  expect(registry.name).toBe("werewolf")
  expect(components.registries["@werewolf"]).toMatch(/\{name\}\.json$/)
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

  test("declares every registry file it imports", () => {
    const local = item.files.flatMap((f) => importsOf(f.content)).filter((s) => s.startsWith("@/registry/werewolf/"))
    const expected = local.map((s) => `@werewolf/${s === "@/registry/werewolf/lib/utils" ? "utils" : path.basename(s)}`)
    expect(new Set(item.registryDependencies ?? [])).toEqual(new Set(expected))
    for (const dep of expected) expect(items.map((i) => `@werewolf/${i.name}`)).toContain(dep)
  })

  if (item.type === "registry:ui") {
    test("has a spec in components/", () => {
      expect(fs.existsSync(path.join(repoRoot, "components", `${item.name}.spec.json`))).toBe(true)
    })
  }
})

test("writeRegistry writes one JSON per item plus the index", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ww-r-"))
  writeRegistry({ out })
  expect(fs.readdirSync(out).sort()).toEqual(["registry.json", ...items.map((i) => `${i.name}.json`)].sort())
})
