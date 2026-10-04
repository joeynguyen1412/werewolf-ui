import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/button.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button, buttonVariants } from "@/registry/werewolf/ui/button"

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const buttonSpec = spec as ComponentSpec
const variants = buttonSpec.props.variant.values as ("solid" | "secondary" | "destructive" | "destructive-soft")[]
const sizes = buttonSpec.props.size.values as ("sm" | "md" | "lg")[]

describe("Button", () => {
  test("renders a type=button element with the spec defaults", () => {
    const out = html(<Button>Save</Button>)
    expect(out).toMatch(/^<button /)
    expect(out).toContain('type="button"')
    expect(out).toContain('data-slot="button"')
    expect(out).toContain(`data-variant="${buttonSpec.props.variant.default}"`)
    expect(out).toContain(`data-size="${buttonSpec.props.size.default}"`)
    expect(out).toContain(">Save</button>")
  })

  test("keeps an explicit type", () => {
    expect(html(<Button type="submit">Send</Button>)).toContain('type="submit"')
  })

  test("disabled uses the native attribute", () => {
    expect(html(<Button disabled>Save</Button>)).toMatch(/ disabled=""/)
  })

  test("asChild renders the child with button styles and no type", () => {
    const out = html(
      <Button asChild variant="secondary">
        <a href="/docs">Docs</a>
      </Button>
    )
    expect(out).toMatch(/^<a /)
    expect(out).toContain('href="/docs"')
    expect(out).not.toContain("type=")
    expect(classesOf(out).has("bg-background-surface")).toBe(true)
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Button className="rounded-full">Save</Button>))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-element")).toBe(false)
  })

  test("a focus ring that is actually visible", () => {
    // One utility sets style, width, offset and color. outline-none (style: none) must not sneak back in.
    const classes = classesOf(html(<Button>Save</Button>))
    expect(classes.has("focus-visible:focus-ring")).toBe(true)
    expect(classes.has("outline-none")).toBe(false)
    // transition-colors also animates outline-color, so the ring would fade in from the text color.
    expect(classes.has("transition-colors")).toBe(false)
  })

  test("hit area never smaller than size-target-min, on every size", () => {
    for (const size of sizes) {
      const classes = new Set(buttonVariants({ size }).split(/\s+/))
      for (const c of ["relative", "before:absolute", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]) {
        expect(classes.has(c), `${size}: ${c}`).toBe(true)
      }
    }
  })

  test("icon size follows DESIGN.md 9.1: 16px in sm and md, 20px in lg", () => {
    const icon = (size: "sm" | "md" | "lg") => buttonVariants({ size }).split(/\s+/).filter((c) => c.startsWith("[&_svg:not"))
    expect(icon("sm")).toEqual(["[&_svg:not([class*='size-'])]:size-4"])
    expect(icon("md")).toEqual(["[&_svg:not([class*='size-'])]:size-4"])
    expect(icon("lg")).toEqual(["[&_svg:not([class*='size-'])]:size-5"])
  })

  test("press feedback: overlay always, scale only without reduced motion, and the scale is animated", () => {
    const classes = classesOf(html(<Button>Save</Button>))
    expect(classes.has("motion-safe:active:scale-pressed")).toBe(true)
    expect(classes.has("active:scale-pressed")).toBe(false)
    expect(classes.has("active:overlay-pressed-on-accent")).toBe(true)
    expect(classes.has("transition-[color,background-color,border-color,scale]")).toBe(true)
  })
})

describe("Button matches components/button.spec.json", () => {
  for (const variant of variants) {
    for (const size of sizes) {
      test(`variant=${variant} size=${size} applies every bound token`, () => {
        const classes = new Set(buttonVariants({ variant, size }).split(/\s+/))
        const missing = bindingsFor(buttonSpec, { variant, size })
          .filter((b) => !classes.has(b.className))
          .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
        expect(missing).toEqual([])
      })
    }
  }

  test("no variant leaks another variant's fill", () => {
    for (const variant of variants) {
      const classes = buttonVariants({ variant }).split(/\s+/)
      const fills = classes.filter((c) => /^bg-(?!none)/.test(c))
      expect(fills, variant).toHaveLength(1)
    }
  })
})
