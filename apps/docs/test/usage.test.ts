import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

import { usage } from "@/lib/usage"
import { repoRoot } from "./helpers/tokens"

const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as {
  items: { name: string; type: string }[]
}
const uiNames = registry.items.filter((i) => i.type === "registry:ui").map((i) => i.name)

test("every registry:ui component has usage, and nothing else does", () => {
  expect(Object.keys(usage).sort()).toEqual([...uiNames].sort())
  for (const name of uiNames) {
    expect(usage[name].when.length, `${name}.when`).toBeGreaterThan(0)
    expect(usage[name].whenNot.length, `${name}.whenNot`).toBeGreaterThan(0)
  }
})

test("usage copy has no em dash", () => {
  expect(JSON.stringify(usage)).not.toMatch(/\u2014/)
})
