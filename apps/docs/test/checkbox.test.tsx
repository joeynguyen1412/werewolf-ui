// @vitest-environment jsdom
// Markup and token bindings, then toggling in jsdom. Checklist: WAI-ARIA APG checkbox pattern (dual and mixed state).
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/checkbox.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Checkbox, checkboxClassName } from "@/registry/werewolf/ui/checkbox"
import { Label, choiceLabelClassName, labelDescriptionClassName, labelRowClassName, labelRowTextClassName, labelRowControlClassName } from "@/registry/werewolf/ui/label"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const checkboxSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classes = new Set(checkboxClassName.split(" "))

describe("Checkbox markup", () => {
  test("renders a checkbox button, off, with no indicator", () => {
    const out = html(<Checkbox id="updates" />)
    expect(out).toMatch(/^<button type="button" role="checkbox" aria-checked="false"/)
    expect(out).toContain('data-state="unchecked"')
    expect(out).not.toContain("checkbox-indicator")
  })

  test("on shows the check, partly on shows the minus, each through the box's own state", () => {
    const on = html(<Checkbox defaultChecked />)
    expect(on).toContain('aria-checked="true"')
    expect(on).toContain('data-slot="checkbox-indicator"')
    const mixed = html(<Checkbox defaultChecked="indeterminate" />)
    expect(mixed).toContain('aria-checked="mixed"')
    expect(mixed).toMatch(/<svg[^>]*class="[^"]*in-data-\[state=indeterminate\]:hidden"/)
    expect(mixed).toMatch(/<svg[^>]*class="[^"]*hidden in-data-\[state=indeterminate\]:block"/)
  })

  test("both glyphs are Tabler outline at 16px", () => {
    const out = html(<Checkbox defaultChecked />)
    expect(out.match(/<svg[^>]*width="16"[^>]*height="16"/g)).toHaveLength(2)
  })

  test("a 20px box in a 24px frame, the RadioGroup ring size, with a size-target-min hit area", () => {
    for (const c of ["size-5", "m-2xs", "relative", "before:absolute", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]) {
      expect(classes, c).toContain(c)
    }
  })

  test("a checked box takes the accent's overlays, joined with aria-checked so they outrank the plain ones", () => {
    for (const c of ["hover:overlay-hover", "aria-checked:hover:overlay-hover-on-accent", "aria-[checked=mixed]:active:overlay-pressed-on-accent"]) {
      expect(classes, c).toContain(c)
    }
    expect(classes).not.toContain("transition-colors")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const out = html(<Checkbox className="rounded-full" />)
    const list = out.match(/class="([^"]*)"/)![1].split(" ")
    expect(list).toContain("rounded-full")
    expect(list).not.toContain("rounded-inner")
  })
})

describe("Checkbox with label and description", () => {
  const digest = (props: Partial<React.ComponentProps<typeof Checkbox>> = {}) => (
    <Checkbox label="Weekly digest" description="A summary of your team's activity, every Monday." {...props} />
  )

  test("the row holds the box, then the label pointing at it, then the description outside the label", () => {
    const out = html(digest())
    const id = out.match(/role="checkbox"[^>]* id="([^"]+)"/)?.[1]
    expect(id).toBeTruthy()
    expect(out).toMatch(new RegExp(`^<div data-slot="label-row" class="${labelRowClassName}"><span class="${labelRowControlClassName.replace(/[[\]()-]/g, "\\$&")}"><button`))
    expect(out).toMatch(new RegExp(`<label data-slot="label"[^>]* for="${id}">Weekly digest</label>`))
    expect(out.match(/<label[^>]*>(.*?)<\/label>/)?.[1]).toBe("Weekly digest")
  })

  test("the description is linked with aria-describedby and keeps any id passed in", () => {
    const out = html(digest({ "aria-describedby": "hint" }))
    const description = out.match(/data-slot="label-description" id="([^"]+)"/)![1]
    expect(out).toMatch(new RegExp(`role="checkbox"[^>]* aria-describedby="hint ${description}"`))
    expect(out).toContain(`class="${labelDescriptionClassName}">A summary of your team&#x27;s activity, every Monday.</p>`)
  })

  test("without a description nothing extra is rendered or linked", () => {
    const out = html(<Checkbox label="Email me product updates" />)
    expect(out).not.toContain("label-description")
    expect(out).not.toContain("aria-describedby")
  })

  test("an id passed in is the box's, and the label points at it", () => {
    const out = html(digest({ id: "digest" }))
    expect(out).toMatch(/role="checkbox"[^>]* id="digest"/)
    expect(out).toContain('for="digest"')
  })

  test("required and disabled reach the label", () => {
    expect(html(digest({ required: true }))).toContain('data-slot="label-marker"')
    expect(html(digest({ disabled: true }))).toMatch(/<label[^>]* data-disabled=""/)
  })

  test("className goes on the row; without label it stays on the box", () => {
    expect(html(digest({ className: "w-full" }))).toMatch(/^<div data-slot="label-row" class="[^"]* w-full"/)
    expect(html(<Checkbox aria-label="Rows" className="w-full" />)).toMatch(/^<button[^>]* class="[^"]* w-full"/)
  })
})

describe("Checkbox in the browser", () => {
  let container: HTMLDivElement
  let root: Root
  let changes: (boolean | "indeterminate")[]

  beforeAll(() => {
    // jsdom has no layout; the form's hidden input measures the box with this.
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    changes = []
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const box = () => container.querySelector('[role="checkbox"]') as HTMLButtonElement

  test("a press toggles it and reports the new state", () => {
    act(() => root.render(<Checkbox aria-label="Updates" onCheckedChange={(c) => changes.push(c)} />))
    act(() => box().click())
    expect(box().getAttribute("aria-checked")).toBe("true")
    act(() => box().click())
    expect(box().getAttribute("aria-checked")).toBe("false")
    expect(changes).toEqual([true, false])
  })

  test("partly on turns on with a press", () => {
    act(() => root.render(<Checkbox aria-label="Select all rows" defaultChecked="indeterminate" onCheckedChange={(c) => changes.push(c)} />))
    act(() => box().click())
    expect(box().getAttribute("aria-checked")).toBe("true")
    expect(changes).toEqual([true])
  })

  test("Enter does not toggle it, as in a native checkbox", () => {
    act(() => root.render(<Checkbox aria-label="Updates" />))
    act(() => {
      box().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    })
    expect(box().getAttribute("aria-checked")).toBe("false")
  })

  test("a press on its Label toggles it, and the Label names it", () => {
    act(() =>
      root.render(
        <>
          <Checkbox id="updates" />
          <Label htmlFor="updates">Email me product updates</Label>
        </>
      )
    )
    expect([...box().labels!].map((l) => l.textContent)).toEqual(["Email me product updates"])
    act(() => container.querySelector("label")!.click())
    expect(box().getAttribute("aria-checked")).toBe("true")
  })

  test("a press on the label prop toggles it; the name is the label alone and the description describes it", () => {
    act(() => root.render(<Checkbox label="Weekly digest" description="Every Monday." />))
    expect([...box().labels!].map((l) => l.textContent)).toEqual(["Weekly digest"])
    const described = box().getAttribute("aria-describedby")!
    expect(document.getElementById(described)!.textContent).toBe("Every Monday.")
    act(() => container.querySelector("label")!.click())
    expect(box().getAttribute("aria-checked")).toBe("true")
  })

  test("disabled can't be toggled", () => {
    act(() => root.render(<Checkbox aria-label="SSO" disabled />))
    act(() => box().click())
    expect(box().getAttribute("aria-checked")).toBe("false")
    expect(box().disabled).toBe(true)
  })

  test("inside a form, a hidden input carries name and value while it is on", () => {
    act(() =>
      root.render(
        <form>
          <Checkbox aria-label="Terms" name="terms" value="yes" required defaultChecked />
        </form>
      )
    )
    const data = new FormData(container.querySelector("form")!)
    expect(data.get("terms")).toBe("yes")
  })
})

describe("Checkbox matches components/checkbox.spec.json", () => {
  test("every bound token is a class, compound states joined in order (aria-checked:hover:)", () => {
    // The box's own parts, then the row, label and description, which come from the shared LabelRow and Label.
    const byPart: Record<string, Set<string>> = {
      label: new Set(choiceLabelClassName.split(" ")),
      row: new Set(labelRowClassName.split(" ")),
      text: new Set(labelRowTextClassName.split(" ")),
      description: new Set(labelDescriptionClassName.split(" ")),
    }
    const missing = bindingsFor(checkboxSpec, {})
      .filter((b) => !(byPart[b.part] ?? classes).has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("on the accent, the glyph takes only the on-accent icon color", () => {
    const icon = bindingsFor(checkboxSpec, {}).filter((b) => b.part === "icon" && b.state === undefined)
    expect(icon.map((b) => b.token)).toEqual(["color-icon-on-accent"])
  })

  test("every example names each box with a Label or aria-label", () => {
    for (const example of checkboxSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      for (const tag of out.match(/<button[^>]*role="checkbox"[^>]*>/g) ?? []) {
        const id = tag.match(/ id="([^"]+)"/)?.[1]
        const named = / aria-label="[^"]+"/.test(tag) || (!!id && new RegExp(`<label[^>]* for="${id}"`).test(out))
        expect(named, `${example.title}: ${tag}`).toBe(true)
      }
    }
  })
})

// Type check only (tsc): a description is a second line under a label, so it needs one.
export function DescriptionNeedsALabel() {
  return (
    <>
      {/* @ts-expect-error description requires label */}
      <Checkbox description="Every Monday." aria-label="Weekly digest" />
      <Checkbox label="Weekly digest" description="Every Monday." />
    </>
  )
}

test("Checkbox invalid sets aria-invalid on the box", () => {
  expect(renderToStaticMarkup(<Checkbox invalid aria-label="Accept" />)).toMatch(/<button[^>]*aria-invalid="true"/)
})
