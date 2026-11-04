import { describe, expect, test } from "vitest"

import { docToMarkdown } from "@/lib/docs/markdown"
import { migrationDoc } from "@/lib/docs/migration"
import { SITE_URL } from "@/lib/site-url.mjs"
import { locales } from "@/lib/i18n"

describe("migration guide", () => {
  test("every risk says what breaks and how to fix it, in both languages", () => {
    for (const lang of locales) {
      const doc = migrationDoc(lang)
      const risks = doc.sections.find((section) => section.id === "risks")!.sections!
      expect(risks.map((risk) => risk.id)).toEqual([
        "tailwind-theme",
        "bridge-map",
        "bridge-copy",
        "base-styles",
        "color-mode",
        "variables",
        "components",
        "packages",
        "agents",
        "paths",
      ])
      for (const risk of risks)
        expect(risk.blocks.filter((block) => block.type === "p").length).toBeGreaterThanOrEqual(2)
    }
  })

  test("the user picks the path: three paths, and the agent prompt waits for a choice", () => {
    for (const lang of locales) {
      const doc = migrationDoc(lang)
      const paths = doc.sections.find((section) => section.id === "paths")!.sections!
      expect(paths.map((path) => path.id)).toEqual(["switch-at-once", "screen-by-screen", "try-it"])
    }
    const md = docToMarkdown(migrationDoc("en"))
    expect(md).toContain(`${SITE_URL}/docs/migration.md`)
    expect(md).toContain("Don't change UI code until I choose.")
    expect(md).toContain("Don't add --overwrite.")
  })

  test("the fixes match what the CLI checks", () => {
    const md = docToMarkdown(migrationDoc("en"))
    expect(md).toContain("`WW_CLASS_REMOVED`")
    expect(md).toContain("@theme inline")
    expect(md).toContain('"ui": "@/components/werewolf/ui"')
    expect(md).toContain('"ui": "src/components/werewolf/ui"')
    expect(md).toContain("`WW_PROJECT_ALIAS`")
    expect(md).toContain('data-theme="light"')
    expect(md).toContain("--color-mode")
    expect(md).not.toMatch(/dark on `:root`/)
  })

  test("no em dash and no raw color in the guide", () => {
    for (const lang of locales) {
      const md = docToMarkdown(migrationDoc(lang))
      expect(md).not.toContain("\u2014")
      expect(md).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(/i)
    }
  })
})
