import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { build } from "@werewolf-ui/tokens/build"

import { buildRegistry } from "../scripts/build-registry.mjs"
import {
  DEFAULT_ACCENT,
  DEFAULT_DENSITY,
  accentNotice,
  exportCss,
  overrideCss,
  themeFor,
  usedAccent,
} from "@/lib/theme"
import { repoRoot } from "./helpers/tokens"

const hex = (digits: string) => `#${digits}`
const registryTokens = () =>
  (buildRegistry().items as { name: string; files: { content: string }[] }[]).find((i) => i.name === "tokens")!.files[0]
    .content

// A build from tokens/seed.json with one value changed, the way the CLI will: the file the picker exports must match it.
async function buildWith(change: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ww-theme-"))
  const seed = JSON.parse(fs.readFileSync(path.join(repoRoot, "tokens/seed.json"), "utf8"))
  for (const [k, v] of Object.entries(change)) seed.seed[k].$value = v
  fs.writeFileSync(path.join(dir, "seed.json"), JSON.stringify(seed))
  await build({
    seedPath: path.join(dir, "seed.json"),
    out: path.join(dir, "out"),
  })
  return fs.readFileSync(path.join(dir, "out/web/tailwind.css"), "utf8")
}

describe("the exported file", () => {
  test("with the default accent it is byte-identical to /tokens.css and the tokens registry item", () => {
    expect(exportCss(DEFAULT_ACCENT, DEFAULT_DENSITY)).toBe(registryTokens())
  })

  test("with another accent it is byte-identical to the token build for that seed", async () => {
    expect(exportCss(hex("7c3aed"))).toBe(await buildWith({ accent: hex("7c3aed") }))
  })

  test("with another density it is byte-identical to the token build for that seed", async () => {
    expect(exportCss(DEFAULT_ACCENT, "compact")).toBe(await buildWith({ density: "compact" }))
  })
}, 60_000)

describe("the live override", () => {
  test("the default theme overrides nothing", () => {
    expect(overrideCss(themeFor(DEFAULT_ACCENT, DEFAULT_DENSITY))).toBe("")
  })

  test("another accent overrides only what changes, in both modes, at raised specificity", () => {
    const css = overrideCss(themeFor(hex("e5484d")))
    expect(css).toContain('html[data-theme="dark"],html [data-theme="dark"]{')
    expect(css).toContain('html[data-theme="light"],html [data-theme="light"]{')
    expect(css).toContain("--color-accent:")
    expect(css).not.toContain("--spacing-md") // spacing does not depend on the accent
    expect(css).not.toContain("@media") // sizes didn't change, so no touch block
    expect(css.length).toBeLessThan(exportCss(hex("e5484d")).length / 4)
  })

  test("a density change overrides the shared sizes and keeps the whole touch block", () => {
    const css = overrideCss(themeFor(DEFAULT_ACCENT, "compact"))
    expect(css).toContain("html:root{")
    expect(css).toContain("--size-element-md:")
    expect(css).toMatch(/@media \(pointer: coarse\)\{html:root\{[^}]*--size-element-md:44px/)
  })

  test("every accent the picker can reach passes the generator's contrast checks, or the theme is refused", () => {
    for (const accent of ["#000000", "#ffffff", "#ffff00", "#808080", "#00ff00", "#0000ff", "#7c5cff"]) {
      expect(() => themeFor(accent), accent).not.toThrow()
    }
  })
})

describe("Picked and Used", () => {
  test("a color the theme keeps shows no notice", () => {
    const theme = themeFor(hex("808080"))
    expect(accentNotice(hex("808080"), usedAccent(theme, "light"), "light")).toBeNull()
  })

  test("a light accent that is moved to pass contrast reads as adjusted", () => {
    const theme = themeFor(hex("ffff00"))
    const used = usedAccent(theme, "light")
    expect(used).not.toBe(hex("ffff00"))
    expect(accentNotice(hex("ffff00"), used, "light")).toBe("adjusted")
  })

  test("white flips in light mode to keep text visible, and a black or gray accent flips in dark mode", () => {
    expect(accentNotice(hex("000000"), usedAccent(themeFor(hex("000000")), "dark"), "dark")).toBe("flipped")
    expect(accentNotice(hex("ffffff"), usedAccent(themeFor(hex("ffffff")), "light"), "light")).toBe("adjusted")
  })
})
