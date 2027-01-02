import fs from "node:fs"
import path from "node:path"
import { beforeAll, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { build } from "@werewolf-ui/tokens/build"

import ColorsPage from "@/app/[lang]/(docs)/docs/foundations/colors/page"
import { COLOR_GROUPS, HUES, colorGroup, groupColorTokens } from "@/lib/color-groups"
import { buildTokens, repoRoot } from "./helpers/tokens"

let names: string[] = []
beforeAll(async () => {
  names = (await buildTokens()).names
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/werewolf.resolver.json"))) await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

test("every color token lands in exactly one group, and no group is empty", () => {
  const colors = names.filter((n) => n.startsWith("color-"))
  const groups = groupColorTokens(names)
  expect(groups.map((g) => g.group)).toEqual([...COLOR_GROUPS])
  expect(groups.flatMap((g) => g.tokens).sort()).toEqual([...colors].sort())
  for (const g of groups) expect(g.tokens.length, g.group).toBeGreaterThan(0)
})

test("grouping rules", () => {
  expect(colorGroup("color-text-on-red")).toBe("Hues")
  expect(colorGroup("color-overlay-hover-on-danger")).toBe("Overlay")
  expect(colorGroup("color-overlay-pressed-on-accent")).toBe("Overlay")
  expect(colorGroup("color-icon-on-danger")).toBe("Status")
  expect(colorGroup("color-icon-on-accent")).toBe("Accent")
  expect(colorGroup("color-focus-ring")).toBe("Border")
  expect(colorGroup("color-text-on-muted")).toBe("Accent")
  expect(colorGroup("color-overlay-scrim")).toBe("Overlay")
  expect(colorGroup("color-chart-1")).toBe("Charts")
})

test("hues sit together, in hue order", () => {
  const hues = groupColorTokens(names).find((g) => g.group === "Hues")!.tokens
  const solids = hues.filter((t) => /^color-[a-z]+$/.test(t))
  expect(solids).toEqual(HUES.map((h) => `color-${h}`))
})

test("chart aliases sit together in series order", () => {
  const charts = groupColorTokens(names).find((g) => g.group === "Charts")!.tokens
  expect(charts).toEqual(Array.from({ length: 8 }, (_, i) => `color-chart-${i + 1}`))
})

test("page renders a section per group with Token names and both mode values", async () => {
  const html = renderToStaticMarkup(await ColorsPage({ params: Promise.resolve({ lang: "en" }) }))
  for (const g of COLOR_GROUPS) expect(html).toContain(`id="${g.toLowerCase()}"`)
  expect(html).toContain('data-slot="token"')
  expect(html).toContain('data-theme="light"')
  expect(html).toContain('data-theme="dark"')
  expect(html).not.toMatch(/StyleX/i)
})

test("Hues and Status matrices cover exactly their group's tokens", async () => {
  const { HUE_COLUMNS, STATUS_COLUMNS, STATUSES, cellToken, hueRows } = await import("@/lib/color-groups")
  const { readChartHues } = await import("@/lib/token-values")
  const groups = groupColorTokens(names)
  const rows = hueRows(readChartHues())
  expect(rows.at(-1)).toBe("gray")
  expect([...rows].sort()).toEqual([...HUES].sort())
  const hueCells = rows.flatMap((x) => HUE_COLUMNS.map((c) => cellToken(c, x)))
  expect(hueCells.sort()).toEqual([...groups.find((g) => g.group === "Hues")!.tokens].sort())
  const statusCells = STATUSES.flatMap((x) => STATUS_COLUMNS.map((c) => cellToken(c, x)))
  expect(statusCells.sort()).toEqual([...groups.find((g) => g.group === "Status")!.tokens].sort())
})

test("swatches sit on the surface the token is used on", async () => {
  const { swatchKind } = await import("@/lib/color-groups")
  expect(swatchKind("color-overlay-hover-on-danger")).toEqual({ kind: "layer", base: "color-danger" })
  expect(swatchKind("color-overlay-scrim")).toEqual({ kind: "layer", base: "color-background-page" })
  expect(swatchKind("color-background-material-thick")).toEqual({ kind: "glass" })
  expect(swatchKind("color-border-material-edge")).toEqual({ kind: "glass" })
  expect(swatchKind("color-overlay-highlight-on-material")).toEqual({ kind: "glass" })
  expect(swatchKind("color-text-on-muted")).toEqual({ kind: "text", base: "color-accent-muted" })
  expect(swatchKind("color-text-on-teal")).toEqual({ kind: "text", base: "color-teal" })
  expect(swatchKind("color-icon-on-warning")).toEqual({ kind: "icon", base: "color-warning" })
  expect(swatchKind("color-border")).toEqual({ kind: "fill" })
})

test("value column is labelled Light / Dark and the intro is our own copy", async () => {
  const html = renderToStaticMarkup(await ColorsPage({ params: Promise.resolve({ lang: "en" }) }))
  expect(html).toContain("Light / Dark")
  expect(html).toContain("named for its job")
  expect(html).not.toMatch(/raw hex/i)
  expect((html.match(/>Aa</g) ?? []).length).toBeGreaterThan(9)
  const vi = renderToStaticMarkup(await ColorsPage({ params: Promise.resolve({ lang: "vi" }) }))
  expect(vi).toContain("Sáng / Tối")
  expect(vi).toContain("Mỗi token đặt tên theo việc nó làm")
  expect(vi).not.toContain("Light / Dark")
  expect(vi).not.toContain("named for its job")
})
