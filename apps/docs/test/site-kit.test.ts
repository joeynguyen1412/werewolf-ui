// The site kit is what the Pro zone syncs to draw the same theme panel and mobile sheet (scripts/build-site-kit.mjs).
// It must stand on its own outside this repository: no import of the docs app, the token package or the token files.
import { describe, expect, test } from "vitest"

import { buildSiteKit } from "../scripts/build-site-kit.mjs"

type Kit = { files: { path: string; content: string }[]; dependencies: Record<string, string> }
const kit = buildSiteKit() as Kit
const byPath = new Map(kit.files.map((file) => [file.path, file.content]))

describe("site kit", () => {
  test("carries the panel, the mobile sheet, the preferences and the theme engine with its token files", () => {
    for (const path of ["chrome.ts", "theme-panel.tsx", "mobile-sheet.tsx", "site-prefs.ts", "theme.ts", "theme-defaults.ts", "tokens/resolve.mjs", "tokens/derive.mjs", "tokens/theme.mjs", "tokens/radius.mjs", "tokens/tailwind.mjs", "tokens/alias.json", "tokens/seed.json"]) {
      expect(byPath.has(path), path).toBe(true)
    }
  })

  test("kit files point at their own copies of the engine and tokens, never at the docs app or the repository", () => {
    for (const [path, content] of byPath) {
      if (!/\.(ts|tsx)$/.test(path)) continue
      expect(content, path).not.toMatch(/["']@\/(lib|components|app)\//)
      expect(content, path).not.toContain("@werewolf-ui/tokens")
      expect(content, path).not.toContain("../../../tokens/")
    }
    expect(byPath.get("theme.ts")).toContain('"./tokens/resolve.mjs"')
    expect(byPath.get("theme.ts")).toContain('"./tokens/alias.json"')
  })

  test("every relative import lands on a file of the kit", () => {
    for (const [path, content] of byPath) {
      for (const [, spec] of content.matchAll(/(?:from\s+|import\s*\()\s*["'](\.\/[^"']+)["']/g)) {
        const target = `${path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : ""}${spec.slice(2)}`
        expect([target, `${target}.ts`, `${target}.tsx`].some((candidate) => byPath.has(candidate)), `${path} imports ${spec}`).toBe(true)
      }
    }
  })

  test("names the engine's packages at exact versions", () => {
    expect(Object.keys(kit.dependencies).sort()).toEqual(["colorjs.io", "culori"])
    for (const version of Object.values(kit.dependencies)) expect(version).toMatch(/^\d+\.\d+\.\d+$/)
  })
})
