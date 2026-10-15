import fs from "node:fs"
import path from "node:path"
import { beforeAll, expect, test } from "vitest"
import { compile } from "@tailwindcss/node"
import { renderToStaticMarkup } from "react-dom/server"

import { Button } from "@/registry/werewolf/ui/button"
import { Card } from "@/registry/werewolf/ui/card"
import { buildTokens, repoRoot } from "./helpers/tokens"

let css = ""
beforeAll(async () => {
  const { tailwindCss } = await buildTokens()
  const markup = renderToStaticMarkup(
    <Card tabIndex={0} className="shadow-med focus-visible:focus-ring">
      <Button variant="glossy">Save</Button>
    </Card>,
  )
  const classes = [...markup.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(/\s+/))
  const compiler = await compile(`@import "tailwindcss";\n@import "${tailwindCss}";`, {
    base: path.join(repoRoot, "apps/docs"), onDependency() {},
  })
  css = compiler.build([...classes, "material-thick", "focus-ring", "shadow-low"])
}, 60_000)

test("focused Card and glossy Button compose the offset gap with their elevation and inset shadows", () => {
  const focus = css.slice(css.indexOf(".focus-visible\\:focus-ring"))
  expect(focus).toContain("--werewolf-focus-gap: 0 0 0 var(--outline-offset-focus-ring) var(--ring-offset-color, var(--color-background-page))")
  expect(focus).toContain("box-shadow: var(--werewolf-focus-gap), var(--tw-inset-shadow")
  expect(focus).toContain("var(--tw-shadow, 0 0 #0000)")
  for (const level of ["low", "med"]) {
    const shadow = css.slice(css.indexOf(`.shadow-${level}`))
    expect(shadow).toContain(`--tw-shadow: var(--werewolf-shadow-${level})`)
    expect(shadow).toContain("box-shadow: var(--werewolf-focus-gap, 0 0 #0000), var(--tw-inset-shadow")
  }
  expect(css).toContain("@property --werewolf-focus-gap")
  expect(css).toMatch(/@property --werewolf-focus-gap\s*\{\s*syntax: "\*";\s*inherits: false/)
})

test("forced colors remove the focused element's gap and elevation but preserve its outline", () => {
  const focus = css.slice(css.indexOf(".focus-visible\\:focus-ring"))
  expect(focus).toContain("outline: var(--outline-width-focus-ring) solid var(--color-focus-ring)")
  expect(focus).toMatch(/@media \(forced-colors: active\)\s*\{\s*box-shadow: none/)
})

test("raised component surfaces and materials supply the inherited opaque offset color", () => {
  for (const name of ["card", "popover", "dialog", "sheet", "dropdown-menu", "select", "toast"]) {
    const source = fs.readFileSync(path.join(repoRoot, `registry/werewolf/ui/${name}.tsx`), "utf8")
    expect(source).toContain(`[--ring-offset-color:var(--color-background-${name === "card" ? "surface" : "raised"})]`)
  }
  expect(css).toContain("--ring-offset-color: var(--color-background-raised)")
})
