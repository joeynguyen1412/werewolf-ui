import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { RulerIcon } from "@phosphor-icons/react"

import spec from "../../../components/token.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Token, tokenSwatchClassName, tokenVariants } from "@/registry/werewolf/ui/token"

const tokenSpec = spec as ComponentSpec
type Color = NonNullable<Parameters<typeof tokenVariants>[0]>["color"] & string
const colors = tokenSpec.props.color.values as Color[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const rootClasses = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))

describe("Token", () => {
  test("renders a span with data-slot and the spec default color (pink)", () => {
    const markup = html(<Token>color-accent</Token>)
    expect(markup).toMatch(/^<span data-slot="token" data-color="pink"/)
    expect(tokenSpec.props.color.default).toBe("pink")
    expect(rootClasses(markup)).toContain("bg-background-pink")
    expect(markup).not.toContain("role=")
  })

  test.each(colors)("color=%s applies every bound token and only the soft pair", (color) => {
    const classes = new Set(tokenVariants({ color }).split(/\s+/))
    const rows = bindingsFor(tokenSpec, { color }).filter((b) => b.part !== "swatch")
    for (const r of rows) expect(classes, `${color}: ${r.className}`).toContain(r.className)
    expect([...classes].filter((c) => /^bg-/.test(c))).toEqual([`bg-background-${color}`])
    expect([...classes].some((c) => /text-on-/.test(c))).toBe(false)
  })

  test("the swatch is 12px, decorative, bound to the spec, and filled with the given color", () => {
    const markup = html(<Token swatch="var(--color-accent)">color-accent</Token>)
    expect(markup).toContain('data-slot="token-swatch" aria-hidden="true"')
    expect(markup).toContain("background-color:var(--color-accent)")
    const swatch = new Set(tokenSwatchClassName.split(" "))
    expect(swatch).toContain("size-3")
    for (const r of bindingsFor(tokenSpec, {}).filter((b) => b.part === "swatch")) expect(swatch).toContain(r.className)
  })

  test("no swatch element without the swatch prop", () => {
    expect(html(<Token>spacing-md</Token>)).not.toContain("token-swatch")
  })

  test("a child icon is sized 12px by the root", () => {
    expect(tokenVariants().split(/\s+/)).toContain("[&_svg:not([class*='size-'])]:size-3")
    expect(html(<Token><RulerIcon size={12} weight="regular" />size-element-md</Token>)).toContain("<svg")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = rootClasses(html(<Token className="px-md">x</Token>))
    expect(classes).toContain("px-md")
    expect(classes).not.toContain("px-sm")
  })

  test("every spec example uses only Token and Phosphor icons", () => {
    for (const ex of tokenSpec.examples) {
      const tags = [...ex.code.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1])
      for (const t of tags) expect(t === "Token" || t.endsWith("Icon"), `${ex.title}: <${t}>`).toBe(true)
    }
  })
})
