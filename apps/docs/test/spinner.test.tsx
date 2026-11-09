import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/spinner.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Spinner, spinnerVariants } from "@/registry/werewolf/ui/spinner"

const spinnerSpec = spec as ComponentSpec
type Tone = "secondary" | "accent" | "current"
const tones = spinnerSpec.props.tone.values as Tone[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Spinner markup", () => {
  test("a status region named by visually hidden text; the arc is hidden", () => {
    const out = html(<Spinner />)
    expect(out).toMatch(/^<span role="status" data-slot="spinner" data-size="md"/)
    expect(out).toContain('<span class="sr-only">Loading</span>')
    expect(out).toMatch(/<svg[^>]* aria-hidden="true"/)
  })

  test("label names what loads", () => {
    expect(html(<Spinner label="Loading comments" />)).toContain('<span class="sr-only">Loading comments</span>')
  })

  test.each([
    ["sm", 16, "size-icon-md"],
    ["md", 20, "size-icon-lg"],
    ["lg", 24, "size-6"],
  ] as const)("size=%s draws a %ipx regular arc in a box the same size", (size, px, box) => {
    const out = html(<Spinner size={size} />)
    expect(out).toMatch(new RegExp(`<svg[^>]* width="${px}" height="${px}"`))
    expect(spinnerVariants({ size }).split(" ")).toContain(box)
  })

  test("it turns only when the user allows motion", () => {
    const svg = html(<Spinner />).match(/<svg[^>]*>/)![0]
    expect(svg).toContain('motion-safe:animate-spin')
  })

  test("tone current sets no color, so it takes the text color around it", () => {
    const classes = spinnerVariants({ tone: "current" }).split(" ")
    expect(classes.filter((c) => c.startsWith("text-"))).toEqual([])
  })
})

describe("Spinner matches components/spinner.spec.json", () => {
  test.each(tones)("tone=%s applies every bound token", (tone) => {
    const classes = new Set(spinnerVariants({ tone }).split(/\s+/))
    const missing = bindingsFor(spinnerSpec, { tone })
      .filter((b) => !classes.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example names what loads instead of the default label", () => {
    for (const example of spinnerSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const label = out.match(/<span class="sr-only">([^<]+)<\/span>/)![1]
      expect(label, example.title).not.toBe(spinnerSpec.props.label.default)
    }
  })
})
