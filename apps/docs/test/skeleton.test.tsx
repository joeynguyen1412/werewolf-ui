import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/skeleton.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Skeleton, skeletonLastLineClassName, skeletonLinesClassName, skeletonVariants } from "@/registry/werewolf/ui/skeleton"

const skeletonSpec = spec as ComponentSpec
type Shape = "text" | "circular" | "rectangular"
const shapes = skeletonSpec.props.shape.values as Shape[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Skeleton markup", () => {
  test("an empty block hidden from screen readers, text by default", () => {
    expect(html(<Skeleton />)).toMatch(/^<div data-slot="skeleton" data-shape="text" aria-hidden="true" class="[^"]+"><\/div>$/)
  })

  test("the soft gray fill, not the sunken one: on the dark page sunken barely shows", () => {
    const classes = skeletonVariants().split(" ")
    expect(classes).toContain("bg-background-gray")
    expect(classes).not.toContain("bg-background-sunken")
  })

  test("it pulses only when the user allows motion", () => {
    const classes = skeletonVariants().split(" ")
    expect(classes).toContain("motion-safe:animate-pulse")
    expect(classes.filter((c) => c.startsWith("animate-"))).toEqual([])
  })

  test("each shape has a size of its own, so it shows with no className", () => {
    expect(skeletonVariants({ shape: "text" }).split(" ")).toEqual(expect.arrayContaining(["h-[1em]", "w-full"]))
    expect(skeletonVariants({ shape: "circular" }).split(" ")).toContain("size-8")
    expect(skeletonVariants({ shape: "rectangular" }).split(" ")).toEqual(expect.arrayContaining(["aspect-video", "w-full"]))
  })

  test("width and height go to the inline style for runtime values, and keep any style passed in", () => {
    expect(html(<Skeleton width={120} height="2rem" style={{ opacity: 0.5 }} />)).toContain('style="width:120px;height:2rem;opacity:0.5"')
    expect(html(<Skeleton />)).not.toContain("style=")
  })

  test("lines draws a column of text lines, the last one shorter; className and width go on the column", () => {
    const out = html(<Skeleton lines={3} width="16rem" height={10} className="text-sm" />)
    expect(out).toMatch(/^<div data-slot="skeleton-lines" aria-hidden="true" class="[^"]*\btext-sm\b[^"]*" style="width:16rem">/)
    const lines = [...out.matchAll(/<div data-slot="skeleton" data-shape="text" class="([^"]*)" style="height:10px">/g)].map((m) => m[1])
    expect(lines).toHaveLength(3)
    expect(lines.map((c) => c.split(" ").includes(skeletonLastLineClassName))).toEqual([false, false, true])
    expect(lines[2].split(" ")).not.toContain("w-full")
  })

  test("lines only applies to text", () => {
    expect(html(<Skeleton shape="circular" lines={3} />)).not.toContain("skeleton-lines")
  })

  test("className replaces the default width", () => {
    const classes = html(<Skeleton className="w-2/3" />).match(/class="([^"]*)"/)![1].split(" ")
    expect(classes).toContain("w-2/3")
    expect(classes).not.toContain("w-full")
  })
})

describe("Skeleton matches components/skeleton.spec.json", () => {
  test.each(shapes)("shape=%s applies every bound token", (shape) => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(skeletonVariants({ shape }).split(/\s+/)),
      lines: new Set(skeletonLinesClassName.split(" ")),
    }
    const missing = bindingsFor(skeletonSpec, { shape })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example marks the region that loads with aria-busy", () => {
    for (const example of skeletonSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      expect(out, example.title).toMatch(/^<div aria-busy="true"/)
    }
  })
})
