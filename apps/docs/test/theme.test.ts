import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { build } from "@werewolf-ui/tokens/build"

import { buildRegistry } from "../scripts/build-registry.mjs"
import {
  DEFAULT_ACCENT,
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
    expect(exportCss(DEFAULT_ACCENT)).toBe(registryTokens())
  })

  test("with another accent it is byte-identical to the token build for that seed", async () => {
    expect(exportCss(hex("7c3aed"))).toBe(await buildWith({ accent: hex("7c3aed") }))
  })

  test("with any accent it carries the one size ladder and its touch raise", () => {
    const css = exportCss(hex("7c3aed"))
    for (const [step, px] of Object.entries({ sm: 28, md: 32, lg: 36, xl: 44 })) {
      expect(css).toContain(`--size-element-${step}: ${px}px;`)
    }
    const touch = css.slice(css.indexOf("@media (pointer: coarse)"))
    expect(touch).toMatch(/^[^}]*--size-element-md: 36px;\s*--size-element-lg: 44px;\s*--size-element-xl: 48px;/)
  })
}, 60_000)

describe("the live override", () => {
  test("the default theme overrides nothing", () => {
    expect(overrideCss(themeFor(DEFAULT_ACCENT))).toBe("")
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

  test("no accent overrides a size, so the base file's touch sizes stay in charge", () => {
    for (const accent of [hex("e5484d"), hex("000000"), hex("ffffff"), hex("7c5cff")]) {
      const css = overrideCss(themeFor(accent))
      expect(css, accent).not.toContain("html:root{")
      expect(css, accent).not.toContain("--size-")
    }
  })

  test("a changed shared value keeps the whole touch block, so the raised-specificity root can't beat it", () => {
    const base = themeFor(DEFAULT_ACCENT)
    const radius = { "radius-element": "2px" }
    const css = overrideCss({ ...base, dark: { ...base.dark, ...radius }, light: { ...base.light, ...radius } })
    expect(css).toContain("html:root{--radius-element:2px}")
    expect(css).toMatch(/@media \(pointer: coarse\)\{html:root\{--size-element-md:36px;--size-element-lg:44px;--size-element-xl:48px;/)
  })

  test("themes are cached by accent", () => {
    expect(themeFor(hex("7c5cff"))).toBe(themeFor(hex("7c5cff")))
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
