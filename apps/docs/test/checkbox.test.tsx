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
import { Label } from "@/registry/werewolf/ui/label"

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
    expect(mixed).toMatch(/<svg[^>]*class="in-data-\[state=indeterminate\]:hidden"/)
    expect(mixed).toMatch(/<svg[^>]*class="hidden in-data-\[state=indeterminate\]:block"/)
  })

  test("both glyphs are Phosphor regular at 16px", () => {
    const out = html(<Checkbox defaultChecked />)
    expect(out.match(/<svg[^>]*width="16"[^>]*height="16"/g)).toHaveLength(2)
  })

  test("a 16px box with a size-target-min hit area", () => {
    for (const c of ["size-4", "relative", "before:absolute", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]) {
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
    const missing = bindingsFor(checkboxSpec, {})
      .filter((b) => !classes.has(b.className))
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
