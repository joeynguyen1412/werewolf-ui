// @vitest-environment jsdom
// Markup and token bindings, then id wiring on the server and in the browser.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/field.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { controlsFor, defaultValues, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { contentsWithout } from "./helpers/dialog-title"
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  fieldDescriptionClassName,
  fieldErrorClassName,
  fieldVariants,
} from "@/registry/werewolf/ui/field"
import { Input } from "@/registry/werewolf/ui/input"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const fieldSpec = spec as ComponentSpec
type Orientation = "vertical" | "horizontal"
const orientations = fieldSpec.props.orientation.values as Orientation[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const attr = (markup: string, tag: string, name: string) => markup.match(new RegExp(`<${tag}\\b[^>]* ${name}="([^"]*)"`))?.[1]

function Email(props: { error?: string; description?: string } & Omit<React.ComponentProps<typeof Field>, "children">) {
  const { error, description = "We send receipts to this address.", ...field } = props
  return (
    <Field {...field}>
      <FieldLabel>Email</FieldLabel>
      <FieldControl>
        <Input type="email" />
      </FieldControl>
      <FieldDescription>{description}</FieldDescription>
      <FieldError>{error}</FieldError>
    </Field>
  )
}

// The id of the part with this data-slot, read from the markup.
const partId = (markup: string, slot: string) => markup.match(new RegExp(`data-slot="${slot}" id="([^"]+)"`))?.[1]

describe("Field on the server", () => {
  test("the label points at the control, and the control at its description", () => {
    const out = html(<Email id="email" />)
    expect(attr(out, "label", "for")).toBe("email")
    expect(attr(out, "input", "id")).toBe("email")
    const description = partId(out, "field-description")
    expect(description).toBeTruthy()
    expect(attr(out, "input", "aria-describedby")).toBe(description)
    expect(attr(out, "input", "aria-invalid")).toBeUndefined()
  })

  test("a generated id links the same parts when no id is given", () => {
    const out = html(<Email />)
    const id = attr(out, "input", "id")!
    expect(id).toBeTruthy()
    expect(attr(out, "label", "for")).toBe(id)
    expect(attr(out, "input", "aria-describedby")).toBe(partId(out, "field-description"))
  })

  test("two fields never share an id", () => {
    const out = html(
      <>
        <Email />
        <Email />
      </>
    )
    const ids = [...out.matchAll(/<input[^>]* id="([^"]+)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(2)
  })

  test("an error with text marks the control invalid and joins its description", () => {
    const out = html(<Email id="email" error="Enter an email like you@example.com." />)
    const error = partId(out, "field-error")
    expect(attr(out, "input", "aria-invalid")).toBe("true")
    expect(attr(out, "input", "aria-describedby")).toBe(`${partId(out, "field-description")} ${error}`)
    expect(out).toMatch(new RegExp(`<p data-slot="field-error" id="${error}" class="${fieldErrorClassName}"><span data-slot="field-error-icon" aria-hidden="true"[^>]*><svg[^]*</span><span>Enter an email like you@example.com.</span></p>`))
    expect(attr(out, "div", "data-invalid")).toBe("")
  })

  test("an empty error renders nothing and marks nothing", () => {
    const out = html(<Email id="email" error="" />)
    expect(out).not.toContain('data-slot="field-error"')
    expect(attr(out, "input", "aria-invalid")).toBeUndefined()
    expect(attr(out, "input", "aria-describedby")).toBe(partId(out, "field-description"))
  })

  test("an empty description renders nothing and is left out of aria-describedby", () => {
    const out = html(<Email id="email" description="" />)
    expect(out).not.toContain('data-slot="field-description"')
    expect(attr(out, "input", "aria-describedby")).toBeUndefined()
  })

  test("invalid marks the control without an error part", () => {
    expect(attr(html(<Email id="email" invalid />), "input", "aria-invalid")).toBe("true")
  })

  test("required marks the label and the control", () => {
    const out = html(<Email id="email" required />)
    expect(out).toContain('data-slot="label-marker"')
    expect(out).toMatch(/<input[^>]* required=""/)
  })

  test("disabled dims the label and disables the control", () => {
    const out = html(<Email id="email" disabled />)
    expect(out).toMatch(/<label[^>]* data-disabled=""/)
    expect(out).toMatch(/<input[^>]* disabled=""/)
  })

  test("name reaches the control", () => {
    expect(attr(html(<Email id="email" name="email" />), "input", "name")).toBe("email")
  })

  test("FieldLabel takes optional, unless the field is required", () => {
    const optional = (required: boolean) =>
      html(
        <Field id="company" required={required}>
          <FieldLabel optional>Company</FieldLabel>
          <FieldControl>
            <Input />
          </FieldControl>
        </Field>
      )
    expect(optional(false)).toContain(">Optional</span>")
    expect(optional(true)).not.toContain(">Optional</span>")
    expect(optional(true)).toContain("label-marker")
  })

  test("props on the control win over the field's", () => {
    const out = html(
      <Field id="email">
        <FieldLabel>Email</FieldLabel>
        <FieldControl>
          <Input aria-describedby="hint" />
        </FieldControl>
        <FieldDescription>Work address.</FieldDescription>
      </Field>
    )
    expect(attr(out, "input", "aria-describedby")).toBe("hint")
  })

  test("a part outside a Field says so", () => {
    expect(() => html(<FieldLabel>Email</FieldLabel>)).toThrow("FieldLabel must be inside a Field")
  })
})

describe("Field in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  test("a description and an error nested deeper register once they mount", () => {
    act(() =>
      root.render(
        <Field id="plan">
          <FieldLabel>Plan</FieldLabel>
          <FieldControl>
            <Input />
          </FieldControl>
          <div>
            <FieldDescription>Billed monthly.</FieldDescription>
            <FieldError>Choose a plan.</FieldError>
          </div>
        </Field>
      )
    )
    const input = container.querySelector("input")!
    const ids = ["field-description", "field-error"].map((slot) => container.querySelector(`[data-slot="${slot}"]`)!.id)
    expect(input.getAttribute("aria-describedby")).toBe(ids.join(" "))
    expect(input.getAttribute("aria-invalid")).toBe("true")
  })

  test("removing the error clears aria-invalid and its id", () => {
    act(() => root.render(<Email id="email" error="Enter an email." />))
    expect(container.querySelector("input")!.getAttribute("aria-invalid")).toBe("true")
    act(() => root.render(<Email id="email" />))
    const input = container.querySelector("input")!
    expect(input.hasAttribute("aria-invalid")).toBe(false)
    expect(input.getAttribute("aria-describedby")).toBe(container.querySelector('[data-slot="field-description"]')!.id)
  })

  test("the label is the control's label, so a press on it focuses the control", () => {
    act(() => root.render(<Email id="email" />))
    expect(container.querySelector("label")!.control).toBe(container.querySelector("input"))
  })
})

describe("Field matches components/field.spec.json", () => {
  test.each(orientations)("orientation=%s applies every bound token", (orientation) => {
    const classes = {
      root: new Set(fieldVariants({ orientation }).split(/\s+/)),
      description: new Set(fieldDescriptionClassName.split(" ")),
      error: new Set(fieldErrorClassName.split(" ")),
    }
    const missing = bindingsFor(fieldSpec, { orientation })
      .filter((b) => !classes[b.part as keyof typeof classes]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("horizontal puts the label in the first third and everything else in the other two", () => {
    const classes = fieldVariants({ orientation: "horizontal" }).split(/\s+/)
    for (const c of ["grid", "grid-cols-3", "[&>:not([data-slot=field-label])]:col-start-2", "[&>:not([data-slot=field-label])]:col-span-2"]) {
      expect(classes).toContain(c)
    }
  })

  test("every example has a FieldLabel and a FieldControl", () => {
    for (const example of fieldSpec.examples) {
      expect(contentsWithout(example.code, "Field", "FieldLabel"), example.title).toBe(0)
      expect(contentsWithout(example.code, "Field", "FieldControl"), example.title).toBe(0)
    }
  })

  // Agents copy examples: the rendered label must point at the control, and an error must be linked to it.
  for (const example of fieldSpec.examples) {
    test(`${example.title}: the label points at the control, and messages are linked to it`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const id = attr(out, "label", "for")!
      expect(out, `no control with id ${id}`).toMatch(new RegExp(`<(input|button)\\b[^>]* id="${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`))
      const describedBy = attr(out, "input", "aria-describedby") ?? attr(out, "button", "aria-describedby")
      for (const slot of ["field-description", "field-error"]) {
        const part = partId(out, slot)
        if (part) expect(describedBy?.split(" "), slot).toContain(part)
      }
    })
  }

  test("date and time are field controls", () => {
    const defaults = defaultValues(controlsFor(fieldSpec))
    for (const control of ["date", "time"] as const) {
      const out = renderToStaticMarkup(<>{renderJsx(previewTree(fieldSpec, { ...defaults, control }), { components: scopeComponents })}</>)
      if (control === "date") {
        expect(out).toContain('data-slot="date-picker-trigger"')
        expect(out).toContain("Check-in")
      } else {
        expect(out).toContain('data-slot="time-picker-trigger"')
        expect(out).toContain("Check-in time")
      }
    }
  })
})
