import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { IconRuler } from "@tabler/icons-react"

import spec from "../../../components/token.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Token, tokenAvatarClassName, tokenRemoveClassName, tokenSwatchClassName, tokenVariants } from "@/registry/werewolf/ui/token"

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
    const rows = bindingsFor(tokenSpec, { color }).filter((b) => b.part === "root" || b.part === "icon")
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

  test("no remove button without onRemove", () => {
    expect(html(<Token>spacing-md</Token>)).not.toContain("token-remove")
  })

  test("onRemove adds a named remove button after the label, with a 12px X", () => {
    const markup = html(
      <Token onRemove={() => {}} removeLabel="Remove spacing-md">
        spacing-md
      </Token>
    )
    expect(markup).toMatch(/>spacing-md<button type="button" data-slot="token-remove" aria-label="Remove spacing-md"[^>]*><svg[^>]*width="12"/)
    expect(markup).toMatch(/<\/button><\/span>$/)
  })

  test("the remove button is bound to the spec, with a focus ring and a size-target-min hit area", () => {
    const remove = new Set(tokenRemoveClassName.split(/\s+/))
    const rows = bindingsFor(tokenSpec, {}).filter((b) => b.part === "remove" || b.part === "hitArea")
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) expect(remove, `${r.scope} ${r.part}.${r.property}`).toContain(r.className)
    for (const c of ["relative", "before:absolute", "focus-visible:focus-ring", "hover:overlay-hover", "active:overlay-pressed"]) expect(remove).toContain(c)
    expect(remove).not.toContain("transition-colors")
    // Neutral overlays: the soft fill is not a solid.
    expect([...remove].some((c) => /overlay-(hover|pressed)-on-/.test(c))).toBe(false)
  })

  test("the pill has an explicit size-inline-sm height and no block padding", () => {
    const classes = tokenVariants({}).split(/\s+/)
    const rows = bindingsFor(tokenSpec, {}).filter((b) => b.part === "root" && b.property === "height")
    expect(rows.map((b) => b.className)).toEqual(["h-inline-sm"])
    expect(classes).toContain("h-inline-sm")
    expect(classes.filter((c) => /^(py|pt|pb)-/.test(c))).toEqual([])
    expect(bindingsFor(tokenSpec, {}).some((b) => b.property === "padding-block")).toBe(false)
  })

  test("no swatch element without the swatch prop", () => {
    expect(html(<Token>spacing-md</Token>)).not.toContain("token-swatch")
  })

  test("a child icon is sized 12px by the root", () => {
    expect(tokenVariants().split(/\s+/)).toContain("[&_svg:not([class*='size-'])]:size-icon-sm")
    expect(html(<Token><IconRuler size={12} />size-element-md</Token>)).toContain("<svg")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = rootClasses(html(<Token className="px-md">x</Token>))
    expect(classes).toContain("px-md")
    expect(classes).not.toContain("px-sm")
  })

  test("every spec example uses only Token, a leading Avatar and Tabler icons", () => {
    for (const ex of tokenSpec.examples) {
      const tags = [...ex.code.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1])
      for (const t of tags) expect(t === "Token" || t === "Avatar" || t.startsWith("Icon"), `${ex.title}: <${t}>`).toBe(true)
      // DESIGN.md 5.2: inside a Token the avatar is solid, and the token's label names the person.
      for (const tag of ex.code.match(/<Avatar\b[^>]*>/g) ?? []) {
        expect(tag, ex.title).toContain('variant="solid"')
        expect(tag, ex.title).toContain('alt=""')
      }
    }
  })

  test("a leading avatar is 16px with 12px initials, pulled into the padding, and hidden from screen readers", () => {
    const markup = html(
      <Token color="gray" avatar={<Avatar variant="solid" color="blue" alt="Ada">A</Avatar>}>
        ada@example.com
      </Token>
    )
    expect(markup).toMatch(/<span data-slot="token-avatar" aria-hidden="true" class="[^"]*"><span[^>]*data-slot="avatar"/)
    const wrapper = new Set(tokenAvatarClassName.split(" "))
    for (const c of ["-ms-xs", "[&>[data-slot=avatar]]:size-4", "[&>[data-slot=avatar]]:text-xs"]) expect(wrapper).toContain(c)
    // The avatar comes first, before the label.
    expect(markup.indexOf("token-avatar")).toBeLessThan(markup.indexOf("ada@example.com"))
  })

  test("no avatar element without the avatar prop", () => {
    expect(html(<Token>spacing-md</Token>)).not.toContain("token-avatar")
  })
})

// Type check only (tsc): a removable token must name its remove button.
export function RemovableNeedsALabel() {
  return (
    <>
      {/* @ts-expect-error onRemove requires removeLabel */}
      <Token onRemove={() => {}}>spacing-md</Token>
      <Token onRemove={() => {}} removeLabel="Remove spacing-md">
        spacing-md
      </Token>
    </>
  )
}

describe("Token disabled", () => {
  test("hides the remove button, keeps the value and sets data-disabled", () => {
    const markup = html(
      <Token disabled onRemove={() => {}} removeLabel="Remove design">
        design
      </Token>
    )
    expect(markup).toContain("data-disabled")
    expect(markup).toContain("design")
    expect(markup).not.toContain("token-remove")
    expect(html(<Token>design</Token>)).not.toContain("data-disabled")
  })

  test("is visibly disabled and announced as such", () => {
    const markup = html(<Token disabled>design</Token>)
    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain("bg-background-disabled")
    expect(markup).toContain("text-text-disabled")
    expect(markup).not.toContain("bg-background-pink")
    expect(html(<Token>design</Token>)).not.toContain("aria-disabled")
  })
})
