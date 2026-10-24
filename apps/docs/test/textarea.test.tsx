// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { describe, expect, test, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/textarea.spec.json"
import inputSpec from "../../../components/input.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { contentsWithout } from "./helpers/dialog-title"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { Textarea, textareaCountClassName, textareaGroupVariants, textareaVariants } from "@/registry/werewolf/ui/textarea"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

  test("no ::before hit area (a replaced element can't paint one); hover only steps the edge, no readonly restyle", () => {
    const classes = textareaVariants().split(/\s+/)
    expect(classes.filter((c) => c.startsWith("before:"))).toEqual([])
    expect(classes.filter((c) => /^(hover|read-only):/.test(c))).toEqual(["hover:border-border-control"])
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
    const byPart: Record<string, Set<string>> = {
      root: new Set(textareaVariants({ size }).split(/\s+/)),
      placeholder: new Set(textareaVariants({ size }).split(/\s+/)),
      group: new Set(textareaGroupVariants({ size }).split(/\s+/)),
      count: new Set(textareaCountClassName.split(/\s+/)),
    }
    const missing = bindingsFor(textareaSpec, { size })
      .filter((b) => !byPart[b.part]?.has(b.className))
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

describe("Textarea with showCount", () => {
  const mount = (node: React.ReactElement) => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    act(() => root.render(node))
    return { container, root }
  }
  const type = (textarea: HTMLTextAreaElement, text: string) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!
    act(() => {
      setter.call(textarea, text)
      textarea.dispatchEvent(new Event("input", { bubbles: true }))
    })
  }

  test("without showCount the markup is a lone textarea", () => {
    expect(html(<Textarea maxLength={10} />)).toMatch(/^<textarea /)
  })

  test("the group is the field box; the count reads typed / maxLength and describes the textarea", () => {
    const out = html(<Textarea showCount maxLength={160} defaultValue="Product designer" className="w-80" />)
    expect(out).toMatch(/^<div data-slot="textarea-group" data-size="md" class="/)
    expect(classesOf(out)).toContain("w-80")
    const count = out.match(/<span data-slot="textarea-count" id="([^"]+)" class="[^"]*">16 \/ 160<\/span>/)
    expect(count).not.toBeNull()
    expect(out).toMatch(new RegExp(`<textarea[^>]* aria-describedby="${count![1]}"`))
    expect(out).toMatch(/<textarea[^>]* maxLength="160"/)
  })

  test("without maxLength the count is the length alone", () => {
    expect(html(<Textarea showCount defaultValue="abc" />)).toMatch(/data-slot="textarea-count"[^>]*>3<\/span>/)
  })

  test("typing updates the count and still calls onChange", () => {
    const onChange = vi.fn()
    const { container, root } = mount(<Textarea showCount maxLength={20} onChange={onChange} />)
    type(container.querySelector("textarea")!, "hello")
    expect(container.querySelector('[data-slot="textarea-count"]')!.textContent).toBe("5 / 20")
    expect(onChange).toHaveBeenCalledTimes(1)
    act(() => root.unmount())
  })

  test("a controlled value drives the count", () => {
    expect(html(<Textarea showCount maxLength={8} value="abcd" onChange={() => {}} />)).toMatch(/>4 \/ 8<\/span>/)
  })

  test("the characters left are announced only near the limit, once typing pauses", () => {
    vi.useFakeTimers()
    const { container, root } = mount(<Textarea showCount maxLength={100} countLabel={(n) => `con ${n} ky tu`} />)
    const textarea = container.querySelector("textarea")!
    const status = () => container.querySelector('[data-slot="textarea-count-status"]')!.textContent
    type(textarea, "a".repeat(50))
    act(() => vi.advanceTimersByTime(2000))
    expect(status()).toBe("")
    type(textarea, "a".repeat(92))
    expect(status()).toBe("")
    act(() => vi.advanceTimersByTime(1000))
    expect(status()).toBe("con 8 ky tu")
    act(() => root.unmount())
    vi.useRealTimers()
  })

  test("the textarea inside draws no box: the group owns fill, border and padding", () => {
    const out = html(<Textarea showCount />)
    const inner = new Set(out.match(/<textarea[^>]*class="([^"]*)"/)![1].split(" "))
    expect([...inner].filter((c) => /^(?:[^\s:]+:)*(?:bg-(?!transparent)|border|rounded|px-|py-|shadow-|ring-)/.test(c))).toEqual([])
    expect(inner).toContain("resize-y")
  })
})

test("Textarea invalid sets aria-invalid", () => {
  expect(renderToStaticMarkup(<Textarea invalid />)).toContain('aria-invalid="true"')
  expect(renderToStaticMarkup(<Textarea invalid showCount />)).toContain('aria-invalid="true"')
})
