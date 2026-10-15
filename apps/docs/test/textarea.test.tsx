import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/textarea.spec.json"
import inputSpec from "../../../components/input.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { contentsWithout } from "./helpers/dialog-title"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { Textarea, textareaVariants } from "@/registry/werewolf/ui/textarea"

const textareaSpec = spec as ComponentSpec
type Size = "sm" | "md" | "lg" | "xl"
type Resize = "none" | "vertical" | "both"
const sizes = textareaSpec.props.size.values as Size[]
const resizes = textareaSpec.props.resize.values as Resize[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))

describe("Textarea", () => {
  test("renders a textarea with the spec defaults: md, vertical resize, 3 rows", () => {
    const out = html(<Textarea />)
    expect(out).toMatch(/^<textarea data-slot="textarea" data-size="md" rows="3" class="/)
    expect(textareaSpec.props.rows.default).toBe(3)
    expect(classesOf(out)).toContain("resize-y")
  })

  test("multiline fields use container corners so pill presets keep a finite radius", () => {
    for (const size of sizes) {
      const classes = new Set(textareaVariants({ size }).split(/\s+/))
      expect(classes).toContain("rounded-container")
      expect(classes).not.toContain("rounded-element")
    }
  })

  test("rows, readOnly, disabled and the value reach the element", () => {
    const out = html(<Textarea rows={6} readOnly disabled defaultValue="Hello" />)
    expect(out).toContain('rows="6"')
    expect(out).toContain('readOnly=""')
    expect(out).toContain('disabled=""')
    expect(out).toContain(">Hello</textarea>")
  })

  test("resize maps to the CSS resize utilities", () => {
    const expected = { none: "resize-none", vertical: "resize-y", both: "resize" }
    for (const resize of resizes) expect(textareaVariants({ resize }).split(/\s+/)).toContain(expected[resize])
  })

  test("text follows the input size (16px on touch) at body leading, so iOS doesn't zoom", () => {
    const classes = textareaVariants().split(/\s+/)
    expect(classes).toContain("text-input")
    expect(classes).toContain("leading-(--body-leading)")
  })

  test("no ::before hit area (a replaced element can't paint one), and no hover or readonly restyle", () => {
    const classes = textareaVariants().split(/\s+/)
    expect(classes.filter((c) => c.startsWith("before:"))).toEqual([])
    expect(classes.filter((c) => /^(hover|read-only):/.test(c))).toEqual([])
  })

  test("disabled text can still scroll: no pointer-events-none", () => {
    expect(textareaVariants().split(/\s+/)).not.toContain("disabled:pointer-events-none")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Textarea className="min-h-40" />))
    expect(classes).toContain("min-h-40")
    expect(classes).not.toContain("min-h-(--size-element-md)")
  })

  test("in a Field, the label names it and the error marks it invalid and describes it", () => {
    const out = html(
      <Field id="reason">
        <FieldLabel>Reason</FieldLabel>
        <FieldControl>
          <Textarea />
        </FieldControl>
        <FieldError>Tell us in a sentence or two.</FieldError>
      </Field>
    )
    expect(out).toMatch(/<label[^>]* for="reason"/)
    expect(out).toMatch(/<textarea[^>]* id="reason"[^>]* aria-invalid="true"/)
    const error = out.match(/data-slot="field-error" id="([^"]+)"/)![1]
    expect(out).toMatch(new RegExp(`<textarea[^>]* aria-describedby="${error}"`))
  })
})

describe("Textarea matches components/textarea.spec.json", () => {
  test.each(sizes)("size=%s applies every bound token", (size) => {
    const classes = new Set(textareaVariants({ size }).split(/\s+/))
    const missing = bindingsFor(textareaSpec, { size })
      .filter((b) => !classes.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("the field box matches Input in fill, border, text and states, with container corners", () => {
    const input = inputSpec as ComponentSpec
    const box = (s: ComponentSpec) =>
      bindingsFor(s, {})
        .filter((b) => b.part === "root" && !["height", "min-height", "padding-inline", "padding-block", "line-height", "border-radius"].includes(b.property))
        .map((b) => b.className)
        .sort()
    expect(box(textareaSpec)).toEqual(box(input))
    expect(textareaSpec.tokens.base.root["border-radius"]).toBe("radius-container")
    expect(input.tokens.base.root["border-radius"]).toBe("radius-element")
  })

  test("padding and minimum height line up with Input of the same size", () => {
    const input = inputSpec as ComponentSpec
    expect(sizes).toEqual(input.props.size.values)
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    for (const size of sizes) {
      const t = textareaSpec.tokens.variants!.size[size].root
      const i = input.tokens.variants!.size[size].root
      expect(t["padding-inline"], size).toBe(i["padding-inline"])
      expect(t["min-height"], size).toBe(i.height)
    }
  })

  test("every example sits in a Field with a FieldLabel", () => {
    for (const example of textareaSpec.examples) {
      expect(contentsWithout(example.code, "Field", "FieldLabel"), example.title).toBe(0)
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const id = out.match(/<textarea[^>]* id="([^"]+)"/)?.[1]
      expect(id, example.title).toBeTruthy()
      expect(out, example.title).toContain(`for="${id}"`)
    }
  })
})
