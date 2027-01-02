import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { build } from "@werewolf-ui/tokens/build"
import { formatSeedDocument } from "@werewolf-ui/tokens/seed"

import { buildRegistry } from "../scripts/build-registry.mjs"
import { DEFAULT_SEED, accentNotice, exportCss, overrideCss, themeFor, usedAccent } from "@/lib/theme"
import { hasHue, type Seed } from "@/lib/theme-defaults"
import { repoRoot } from "./helpers/tokens"

const hex = (digits: string) => `#${digits}`
const seedWith = (change: Partial<Seed>): Seed => ({ ...DEFAULT_SEED, ...change })
const registryTokens = () =>
  (buildRegistry().items as { name: string; files: { content: string }[] }[]).find((i) => i.name === "tokens")!.files[0]
    .content

// A build from tokens/seed.json with some values changed, the way the CLI does: the file the panel exports must match it.
async function buildWith(change: Partial<Seed>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ww-theme-"))
  const template = JSON.parse(fs.readFileSync(path.join(repoRoot, "tokens/seed.json"), "utf8"))
  const seed = formatSeedDocument(change, template)
  fs.writeFileSync(path.join(dir, "seed.json"), JSON.stringify(seed))
  await build({
    seedPath: path.join(dir, "seed.json"),
    out: path.join(dir, "out"),
    colorMode: "light",
  })
  return fs.readFileSync(path.join(dir, "out/web/tailwind.css"), "utf8")
}

describe("the exported file", () => {
  test("with the default seed it is byte-identical to /tokens.css and the tokens registry item", () => {
    expect(exportCss(DEFAULT_SEED)).toBe(registryTokens())
  })

  test("with another accent it is byte-identical to the token build for that seed", async () => {
    expect(exportCss(seedWith({ accent: hex("7c3aed") }))).toBe(await buildWith({ accent: hex("7c3aed") }))
  })

  test("with a radius level it is byte-identical to the token build for that seed", async () => {
    expect(exportCss(seedWith({ "radius-base": "round" }))).toBe(await buildWith({ "radius-base": "round" }))
  })

  test("with a tint step it is byte-identical to the token build for that seed", async () => {
    const change = { accent: hex("7c5cff"), "gray-tint": 0.5 }
    expect(exportCss(seedWith(change))).toBe(await buildWith(change))
  })

  test("with any accent it carries the one size ladder and its touch raise", () => {
    const css = exportCss(seedWith({ accent: hex("7c3aed") }))
    for (const [step, px] of Object.entries({ sm: 28, md: 32, lg: 36, xl: 44 })) {
      expect(css).toContain(`--size-element-${step}: ${px}px;`)
    }
    const touch = css.slice(css.indexOf("@media (pointer: coarse)"))
    expect(touch).toMatch(/^[^}]*--size-element-md: 36px;\s*--size-element-lg: 44px;\s*--size-element-xl: 48px;/)
  })
}, 60_000)

describe("the live override", () => {
  test("the default theme overrides nothing", () => {
    expect(overrideCss(themeFor(DEFAULT_SEED))).toBe("")
  })

  test("another accent overrides only what changes, in both modes, at raised specificity", () => {
    const css = overrideCss(themeFor(seedWith({ accent: hex("e5484d") })))
    expect(css).toContain('html[data-theme="dark"],html [data-theme="dark"]{')
    expect(css).toContain('html[data-theme="light"],html [data-theme="light"]{')
    expect(css).toContain("--color-accent:")
    expect(css).not.toContain("--spacing-md") // spacing does not depend on the accent
    expect(css).not.toContain("@media") // sizes didn't change, so no touch block
    expect(css.length).toBeLessThan(exportCss(seedWith({ accent: hex("e5484d") })).length / 4)
  })

  test("no accent overrides a size, so the base file's touch sizes stay in charge", () => {
    for (const accent of [hex("e5484d"), hex("000000"), hex("ffffff"), hex("7c5cff")]) {
      const css = overrideCss(themeFor(seedWith({ accent })))
      expect(css, accent).not.toContain("html:root{")
      expect(css, accent).not.toContain("--size-")
    }
  })

  test("a radius level overrides the radius tokens at the root plus the whole touch block, and no color", () => {
    const css = overrideCss(themeFor(seedWith({ "radius-base": "pill" })))
    expect(css).toContain("html:root{")
    expect(css).toContain("--radius-element:24px")
    expect(css).toContain("--radius-container:24px")
    expect(css).toContain("--radius-page:32px")
    expect(css).toContain("--radius-shell:44px")
    // The pill preset has no corner smoothing, so a live switch to it zeroes the variable the smoothing rule reads.
    expect(css).toContain("--corner-smoothing:0")
    // radius-inner is 6px in the default preset too, so there is nothing to override.
    expect(css).not.toContain("--radius-inner")
    expect(css).toMatch(/@media \(pointer: coarse\)\{html:root\{--size-element-md:36px;--size-element-lg:44px;--size-element-xl:48px;/)
    expect(css).not.toContain("--color-")
    expect(css).not.toContain('[data-theme="dark"]')
  })

  test("themes are cached by the whole seed", () => {
    expect(themeFor(seedWith({ accent: hex("7c5cff") }))).toBe(themeFor(seedWith({ accent: hex("7c5cff") })))
    expect(themeFor(seedWith({ "radius-base": "round" }))).not.toBe(themeFor(seedWith({ "radius-base": "pill" })))
  })

  test("every accent the panel can reach passes the generator's contrast checks at every tint step", () => {
    for (const accent of ["#000000", "#ffffff", "#ffff00", "#808080", "#00ff00", "#0000ff", "#7c5cff"]) {
      for (const tint of [0, 0.5, 1]) {
        expect(() => themeFor(seedWith({ accent, "gray-tint": tint })), `${accent} ${tint}`).not.toThrow()
      }
    }
  }, 60_000)

  test("hasHue matches the generator: tint changes the greys exactly when the accent has a hue", () => {
    for (const accent of ["111111", "808080", "ffffff", "000000", "12161d", "111112", "fefeff", "7c5cff", "e5484d"].map(hex)) {
      const page = (tint: number) => themeFor(seedWith({ accent, "gray-tint": tint })).dark["color-background-page"]
      expect(page(1) !== page(0), accent).toBe(hasHue(accent))
    }
  }, 60_000)
})

describe("Picked and Used", () => {
  test("a color the theme keeps shows no notice", () => {
    const theme = themeFor(seedWith({ accent: hex("808080") }))
    expect(accentNotice(hex("808080"), usedAccent(theme, "light"), "light")).toBeNull()
  })

  test("a light accent that is moved to pass contrast reads as adjusted", () => {
    const theme = themeFor(seedWith({ accent: hex("ffff00") }))
    const used = usedAccent(theme, "light")
    expect(used).not.toBe(hex("ffff00"))
    expect(accentNotice(hex("ffff00"), used, "light")).toBe("adjusted")
  })

  test("white flips in light mode to keep text visible, and a black or gray accent flips in dark mode", () => {
    const black = seedWith({ accent: hex("000000") })
    const white = seedWith({ accent: hex("ffffff") })
    expect(accentNotice(hex("000000"), usedAccent(themeFor(black), "dark"), "dark")).toBe("flipped")
    expect(accentNotice(hex("ffffff"), usedAccent(themeFor(white), "light"), "light")).toBe("adjusted")
  })
})
