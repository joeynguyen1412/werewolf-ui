import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import { build } from "@werewolf-ui/tokens/build"
import { nativeTitleList } from "../../../scripts/native-components.mjs"

import { docToMarkdown } from "@/lib/docs/markdown"
import { llmsTxt, markdownFor } from "@/lib/docs/all"
import { loadDoc } from "@/lib/docs"
import { dependencyCountFor, dependencySummary } from "@/lib/dependency-counts"
import { nativeStatusText } from "@/lib/native-page"
import { nativeShotsFor } from "@/lib/native-shots"
import { firstSentence } from "@/lib/nav"
import { SPECS } from "@/lib/specs"
import { repoRoot } from "./helpers/tokens"

beforeAll(async () => {
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/dark.json")))
    await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

const SITE = "https://www.werewolf-ui.dev"

describe("page markdown and llms.txt", () => {
  test("the button page names native status, examples and platform install in both languages", () => {
    const en = markdownFor("/components/button", "en")!
    expect(en).toContain("Native: iOS stable, Android stable.")
    expect(en).toContain("npx werewolf-ui add button --platform ios")
    expect(en).toContain("npx werewolf-ui add button --platform android")
    expect(en).toContain("WerewolfButton(action: { save() })")
    expect(en).toContain("WerewolfButton(onClick = { save() })")
    expect(en).toContain("Not generated for iOS and Android.")
    expect(en).toContain(
      "Deferred on iOS and Android: glossy, destructive-glossy.",
    )
    expect(en).not.toContain("\u2014")

    const vi = markdownFor("/components/button", "vi")!
    expect(vi).toContain("Native: iOS ổn định, Android ổn định.")
    expect(vi).toContain("npx werewolf-ui add button --platform ios")
    expect(vi).toContain("WerewolfButton(action: { save() })")
    expect(vi).not.toContain("\u2014")
  })

  test("a component without native status stays a web page", () => {
    for (const lang of ["en", "vi"] as const) {
      const md = markdownFor("/components/breadcrumb", lang)!
      expect(md).not.toContain("Native:")
      expect(md).not.toContain("--platform")
    }
  })

  test("llms.txt names native status in English and leaves other components unchanged", () => {
    const text = llmsTxt()
    const button = text
      .split("\n")
      .find((line) => line.includes("/components/button.md"))!
    const breadcrumb = text
      .split("\n")
      .find((line) => line.includes("/components/breadcrumb.md"))!
    const deps = dependencySummary(dependencyCountFor("button"))
    expect(button).toBe(
      `- [Button](${SITE}/components/button.md): ${firstSentence(SPECS.button.description)} ${deps} ${nativeStatusText(SPECS.button, "en")}`,
    )
    expect(breadcrumb).not.toContain("Native:")
    expect(text).not.toMatch(/[ăâêôơưđạảãàáậầấẩẫ]/i)
    expect(text).not.toContain("\u2014")
  })
})

describe("installation and CLI native sections", () => {
  test("Installation explains native init and add in both languages", () => {
    const en = loadDoc("installation", "en")
    expect(en.sections.map((section) => section.title)).toContain(
      "Native apps",
    )
    const enMd = docToMarkdown(en)
    expect(enMd).toContain("npx werewolf-ui init --platform ios")
    expect(enMd).toContain("npx werewolf-ui init --platform android")
    expect(enMd).toContain("npx werewolf-ui add button --platform ios")
    expect(enMd).toContain("npx werewolf-ui add button --platform android")
    expect(enMd).toContain(nativeTitleList())
    expect(enMd).not.toContain("\u2014")

    const vi = loadDoc("installation", "vi")
    expect(vi.sections.map((section) => section.title)).toContain(
      "App iOS và Android",
    )
    const viMd = docToMarkdown(vi)
    expect(viMd).toContain("npx werewolf-ui init --platform ios")
    expect(viMd).toContain("npx werewolf-ui add button --platform android")
    expect(enMd).toContain(nativeTitleList())
    expect(viMd).not.toContain("\u2014")
  })

  test("the CLI page has a native section and the init platform option", () => {
    for (const lang of ["en", "vi"] as const) {
      const doc = loadDoc("cli", lang)
      expect(doc.sections.some((section) => section.id === "native")).toBe(
        true,
      )
      const md = docToMarkdown(doc)
      expect(md).toContain("npx werewolf-ui init --platform ios")
      expect(md).toContain("npx werewolf-ui add button --platform ios")
      expect(md).toContain("WW_NATIVE_UNSUPPORTED")
      expect(md).not.toContain("\u2014")
    }
    expect(docToMarkdown(loadDoc("cli", "en"))).toContain("## Native apps")
    expect(docToMarkdown(loadDoc("cli", "vi"))).toContain(
      "## App iOS và Android",
    )
  })
})

describe("native screenshot files", () => {
  test("a missing folder leaves the page without shots", () => {
    expect(nativeShotsFor("button")).toEqual([])
  })
})

