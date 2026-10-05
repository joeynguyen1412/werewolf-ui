import fs from "node:fs"
import path from "node:path"
import { beforeAll, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { build } from "@werewolf-ui/tokens/build"

import ColorsPage from "@/app/foundations/colors/page"
import { COLOR_GROUPS, HUES, colorGroup, groupColorTokens } from "@/lib/color-groups"
import { buildTokens, repoRoot } from "./helpers/tokens"

let names: string[] = []
beforeAll(async () => {
  names = (await buildTokens()).names
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/dark.json"))) await build({ out: path.join(repoRoot, "dist/tokens") })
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
})

test("hues sit together, in hue order", () => {
  const hues = groupColorTokens(names).find((g) => g.group === "Hues")!.tokens
  const solids = hues.filter((t) => /^color-[a-z]+$/.test(t))
  expect(solids).toEqual(HUES.map((h) => `color-${h}`))
})

test("page renders a section per group with Token names and both mode values", () => {
  const html = renderToStaticMarkup(<ColorsPage />)
  for (const g of COLOR_GROUPS) expect(html).toContain(`id="${g.toLowerCase()}"`)
  expect(html).toContain('data-slot="token"')
  expect(html).toContain('data-theme="light"')
  expect(html).toContain('data-theme="dark"')
  expect(html).not.toMatch(/StyleX/i)
})
