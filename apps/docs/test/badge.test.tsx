import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/badge.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Badge, badgeDotClassName, badgeDotRingClassName, badgeVariants } from "@/registry/werewolf/ui/badge"

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const badgeSpec = spec as ComponentSpec
const variants = badgeSpec.props.variant.values as (
  | "default"
  | "accent"
  | "outline"
  | "destructive"
  | "success"
  | "warning"
  | "info"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "teal"
  | "blue"
  | "purple"
  | "pink"
)[]

describe("Badge", () => {
  test("renders a span with the spec defaults", () => {
    const out = html(<Badge>Beta</Badge>)
    expect(out).toMatch(/^<span /)
    expect(out).toContain('data-slot="badge"')
    expect(out).toContain(`data-variant="${badgeSpec.props.variant.default}"`)
    expect(out).toContain(">Beta</span>")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Badge className="rounded-full">Beta</Badge>))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-element")).toBe(false)
  })

  test("destructive is soft (danger tokens), never a solid danger fill", () => {
    const classes = new Set(badgeVariants({ variant: "destructive" }).split(/\s+/))
    expect(classes.has("bg-background-danger")).toBe(true)
    expect(classes.has("text-text-danger")).toBe(true)
    expect(classes.has("bg-danger")).toBe(false)
    expect(classes.has("text-text-on-danger")).toBe(false)
  })

  test("variant names match Button: destructive, not danger", () => {
    expect(badgeSpec.props.variant.values).toContain("destructive")
    expect(badgeSpec.props.variant.values).not.toContain("danger")
  })

  test("info is soft (info tokens), like the other status variants", () => {
    const classes = new Set(badgeVariants({ variant: "info" }).split(/\s+/))
    expect(classes.has("bg-background-info")).toBe(true)
    expect(classes.has("text-text-info")).toBe(true)
    expect(classes.has("[&_svg]:text-text-info")).toBe(true)
    expect(classes.has("bg-info")).toBe(false)
    expect(classes.has("text-text-on-info")).toBe(false)
  })

  test("outline is transparent with a border and primary text", () => {
    const classes = new Set(badgeVariants({ variant: "outline" }).split(/\s+/))
    expect(classes.has("bg-transparent")).toBe(true)
    expect(classes.has("border-border")).toBe(true)
    expect(classes.has("text-text-primary")).toBe(true)
    expect(classes.has("border-transparent")).toBe(false)
  })

  test("there is no gray variant (it duplicated default)", () => {
    expect(badgeSpec.props.variant.values).not.toContain("gray")
  })

  test("has every category hue Token has, so a category keeps its color", () => {
    const hues = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"]
    for (const hue of hues) expect(badgeSpec.props.variant.values, hue).toContain(hue)
  })

  test("accent uses muted fill with on-muted text and the accent icon", () => {
    const classes = new Set(badgeVariants({ variant: "accent" }).split(/\s+/))
    expect(classes.has("bg-accent-muted")).toBe(true)
    expect(classes.has("text-text-on-muted")).toBe(true)
    expect(classes.has("[&_svg]:text-icon-accent")).toBe(true)
  })

  test("icon size is 12px (size-3)", () => {
    const icon = badgeVariants().split(/\s+/).filter((c) => c.startsWith("[&_svg:not"))
    expect(icon).toEqual(["[&_svg:not([class*='size-'])]:size-icon-sm"])
  })

  test("is 24px tall (h-inline-md) with the label centered, not padded to height", () => {
    for (const variant of variants) {
      const classes = badgeVariants({ variant }).split(/\s+/)
      expect(classes, variant).toContain("h-inline-md")
      expect(classes.filter((c) => /^h-\d/.test(c)), variant).toEqual([])
      expect(classes.filter((c) => /^(py|pt|pb)-/.test(c)), variant).toEqual([])
    }
  })
})

describe("Badge matches components/badge.spec.json", () => {
  for (const variant of variants) {
    test(`variant=${variant} applies every bound token`, () => {
      const root = new Set(badgeVariants({ variant }).split(/\s+/))
      const dot = new Set(html(<Badge variant={variant} dot>x</Badge>).match(/data-slot="badge-dot"[^>]*class="([^"]*)"/)?.[1].split(" "))
      // The ring part is native layout; the web draws the same ring as a shadow (tested below).
      const missing = bindingsFor(badgeSpec, { variant })
        .filter((b) => b.part !== "ring")
        .filter((b) => !(b.part === "dot" ? dot : root).has(b.className))
        .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
      expect(missing).toEqual([])
    })
  }

  test.each(["sm", "md"] as const)("size=%s applies every bound token", (size) => {
    const classes = new Set(badgeVariants({ size }).split(/\s+/))
    const rows = bindingsFor(badgeSpec, { size }).filter((b) => b.part !== "dot" && b.part !== "ring")
    expect(rows.some((b) => b.property === "height")).toBe(true)
    expect(rows.filter((b) => !classes.has(b.className)).map((b) => b.className)).toEqual([])
  })

  test("the status dot is bound: a circle in the solid of the badge's hue, with a size expression and no size token", () => {
    const dotRows = (variant: string) => bindingsFor(badgeSpec, { variant }).filter((b) => b.part === "dot")
    for (const variant of variants) {
      const fills = dotRows(variant).filter((b) => b.property === "background-color")
      expect(fills, variant).toHaveLength(1)
      const rendered = html(<Badge variant={variant} dot>x</Badge>).match(/data-slot="badge-dot"[^>]*class="([^"]*)"/)?.[1].split(" ") ?? []
      expect(rendered, variant).toContain(fills[0].className)
    }
    expect(dotRows("default").some((b) => b.property === "border-radius" && b.className === "rounded-full")).toBe(true)
    const base = badgeSpec.tokens.base.dot as Record<string, unknown>
    expect(base.width).toEqual(base.height)
    expect(typeof (base.width as { expr: string }).expr).toBe("string")
  })

  test("no variant leaks another variant's fill", () => {
    for (const variant of variants) {
      const classes = badgeVariants({ variant }).split(/\s+/)
      const fills = classes.filter((c) => /^bg-(?!none)/.test(c))
      expect(fills, variant).toHaveLength(1)
    }
  })

  test("no hue solid is used for text badges", () => {
    for (const variant of variants) {
      const classes = new Set(badgeVariants({ variant }).split(/\s+/))
      for (const solid of ["bg-red", "bg-orange", "bg-yellow", "bg-green", "bg-teal", "bg-blue", "bg-purple", "bg-pink", "bg-gray", "bg-danger", "bg-info"]) {
        expect(classes.has(solid), `${variant} ${solid}`).toBe(false)
      }
    }
  })
})

test("badge is not a live region by default: spec role is generic and the component sets no role", () => {
  expect(badgeSpec.a11y.role).toBe("generic")
  expect(renderToStaticMarkup(<Badge>New</Badge>)).not.toContain("role=")
})

describe("Badge P2 and P3 props", () => {
  test("a dot with no label renders only the round dot, named by aria-label", () => {
    const out = html(<Badge dot variant="destructive" aria-label="New mail" />)
    expect(out).toMatch(/^<span[^>]*data-slot="badge"[^>]*>\s*<\/span>$/)
    expect(out).toContain('role="img"')
    expect(out).toContain('aria-label="New mail"')
    expect(out).toContain("data-dot-only")
    const classes = classesOf(out)
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("bg-danger")).toBe(true)
    expect([...classes].some((c) => c.startsWith("px-") || c.startsWith("h-badge"))).toBe(false)
  })

  test("a dot with no label and no name is decorative, and ring adds the page-color ring", () => {
    const out = html(<Badge dot ring />)
    expect(out).toContain('aria-hidden="true"')
    expect(out).not.toContain('role="img"')
    expect(classesOf(out).has(badgeDotRingClassName)).toBe(true)
    expect(classesOf(html(<Badge dot />)).has(badgeDotRingClassName)).toBe(false)
    expect(badgeDotRingClassName).toContain("var(--spacing-2xs)")
    expect(badgeDotRingClassName).toContain("var(--color-background-page)")
    expect(badgeSpec.tokens.base.ring).toEqual({ "background-color": "color-background-page", "border-radius": "radius-full", padding: "spacing-2xs" })
  })

  test("dot draws a decorative 6px dot on the hue solid before the label", () => {
    const markup = html(
      <Badge variant="destructive" dot>
        Failed
      </Badge>
    )
    expect(markup).toMatch(/data-slot="badge-dot" aria-hidden="true" class="[^"]*bg-danger/)
    expect(markup.indexOf("badge-dot")).toBeLessThan(markup.indexOf("Failed"))
    expect(badgeDotClassName.split(" ")).toContain("size-1.5")
    expect(html(<Badge variant="blue" dot>Design</Badge>)).toContain("bg-blue")
    expect(html(<Badge>New</Badge>)).not.toContain("badge-dot")
  })

  test("size sm is 20px with tighter padding; md stays 24px by default", () => {
    const sm = new Set(badgeVariants({ size: "sm" }).split(/\s+/))
    expect(sm.has("h-inline-sm")).toBe(true)
    expect(sm.has("px-xs")).toBe(true)
    expect(sm.has("h-inline-md")).toBe(false)
    const md = new Set(badgeVariants({}).split(/\s+/))
    expect(md.has("h-inline-md")).toBe(true)
    expect(html(<Badge size="sm">New</Badge>)).toContain('data-size="sm"')
  })
})
