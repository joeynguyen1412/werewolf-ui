// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/label.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Field, FieldControl, FieldLabel } from "@/registry/werewolf/ui/field"
import { Input } from "@/registry/werewolf/ui/input"
import { Label, labelClassName, labelGroupClassName, labelIconClassName, labelInfoClassName, labelMarkerClassName, labelOptionalClassName } from "@/registry/werewolf/ui/label"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const labelSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const rootClasses = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))

describe("Label", () => {
  test("renders a label element that points at its control", () => {
    const markup = html(<Label htmlFor="email">Email</Label>)
    expect(markup).toMatch(/^<label data-slot="label" class="[^"]*" for="email">Email<\/label>$/)
    expect(markup).not.toContain('data-disabled=""')
  })

  test("required adds a Required note at the end of the row, hidden from screen readers", () => {
    const markup = html(<Label htmlFor="name" required>Name</Label>)
    expect(markup).toContain(`Name<span data-slot="label-marker" aria-hidden="true" class="${labelMarkerClassName}">Required</span>`)
    expect(html(<Label>Name</Label>)).not.toContain("label-marker")
  })

  test("the notes are quiet text pushed to the end: xs, regular, tertiary, never danger red, dimmed when disabled", () => {
    for (const note of [labelMarkerClassName, labelOptionalClassName]) {
      const classes = note.split(" ")
      for (const c of ["ms-auto", "text-xs", "font-regular", "text-text-tertiary", "in-data-disabled:text-text-disabled"]) {
        expect(classes, c).toContain(c)
      }
      expect(classes).not.toContain("text-text-danger")
    }
  })

  test("requiredText and optionalText translate the notes", () => {
    expect(html(<Label required requiredText="Bắt buộc">Tên</Label>)).toContain('aria-hidden="true" class="' + labelMarkerClassName + '">Bắt buộc</span>')
    expect(html(<Label optional optionalText="Không bắt buộc">Công ty</Label>)).toContain(">Không bắt buộc</span>")
  })

  test("leadingIcon renders a decorative icon before the text, hidden from screen readers", () => {
    const markup = html(
      <Label htmlFor="search" leadingIcon={<svg data-icon="true" />}>
        Search
      </Label>
    )
    const icon = markup.match(/<span data-slot="label-icon"[^>]*>/)?.[0] ?? ""
    expect(icon).toContain('aria-hidden="true"')
    for (const c of labelIconClassName.split(" ")) expect(icon).toContain(c.replaceAll("&", "&amp;").replaceAll("'", "&#x27;"))
    expect(markup).toContain("</span>Search")
    expect(html(<Label>Search</Label>)).not.toContain("label-icon")
  })

  test("optional adds a readable Optional note at the end of the row", () => {
    const markup = html(<Label htmlFor="company" optional>Company</Label>)
    expect(markup).toContain(`Company<span data-slot="label-optional" class="${labelOptionalClassName}">Optional</span>`)
    expect(markup).not.toContain("aria-hidden")
  })

  test("disabled sets data-disabled, which dims the text and the optional note", () => {
    const markup = html(<Label disabled optional>Region</Label>)
    expect(markup).toContain('data-disabled=""')
    expect(rootClasses(markup)).toContain("data-disabled:text-text-disabled")
    expect(labelOptionalClassName.split(" ")).toContain("in-data-disabled:text-text-disabled")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = rootClasses(html(<Label className="text-md">Email</Label>))
    expect(classes).toContain("text-md")
    expect(classes).not.toContain("text-sm")
  })
})

describe("Label with a tooltip", () => {
  const apiKey = (props: { className?: string } = {}) => (
    <Label htmlFor="api-key" tooltip="Find it under Settings, then API." tooltipLabel="About API keys" {...props}>
      API key
    </Label>
  )

  test("the info button sits next to the label element, not inside it, so it stays out of the control's name", () => {
    const out = html(apiKey())
    expect(out).toMatch(/^<span data-slot="label" class="[^"]*"><label data-slot="label-text" class="[^"]*" for="api-key">API key<\/label><button /)
    expect(out.match(/<label[^>]*>(.*?)<\/label>/)?.[1]).toBe("API key")
    expect(out).toMatch(/<button type="button" data-slot="label-info" aria-label="About API keys"[^>]*><svg/)
  })

  test("className goes on the outer row; the label keeps its own classes", () => {
    const out = html(apiKey({ className: "self-start" }))
    expect(rootClasses(out)).toEqual(new Set([...labelGroupClassName.split(" "), "self-start"]))
    expect(out).toContain(`<label data-slot="label-text" class="${labelClassName}"`)
  })

  test("inside a Field, the outer row is the field's label, so a horizontal field lays both out in the first third", () => {
    const out = html(
      <Field id="api-key" orientation="horizontal">
        <FieldLabel tooltip="Find it under Settings, then API." tooltipLabel="About API keys">
          API key
        </FieldLabel>
        <FieldControl>
          <Input />
        </FieldControl>
      </Field>
    )
    expect(out).toMatch(/<span data-slot="field-label"[^>]*><label data-slot="label-text"[^>]* for="api-key">/)
  })

  test("the info button is 20px with a size-target-min hit area, neutral overlays and the focus ring", () => {
    const classes = new Set(labelInfoClassName.split(" "))
    for (const c of ["h-icon-lg", "w-icon-lg", "before:min-h-(--size-target-min)", "hover:overlay-hover", "active:overlay-pressed", "focus-visible:focus-ring", "text-icon-secondary"]) {
      expect(classes, c).toContain(c)
    }
    expect(classes).not.toContain("transition-colors")
  })

  describe("in the browser", () => {
    let container: HTMLDivElement
    let root: Root

    beforeAll(() => {
      globalThis.ResizeObserver ??= class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as unknown as typeof ResizeObserver
    })

    beforeEach(() => {
      container = document.createElement("div")
      document.body.append(container)
      root = createRoot(container)
    })

    afterEach(async () => {
      await act(async () => root.unmount())
      container.remove()
    })

    const button = () => container.querySelector("button")!
    const tooltip = () => document.querySelector('[role="tooltip"]')

    test("a press toggles the tooltip, so it opens on touch screens too", async () => {
      await act(async () => root.render(apiKey()))
      await act(async () => button().click())
      expect(tooltip()?.textContent).toBe("Find it under Settings, then API.")
      expect(button().getAttribute("aria-describedby")).toBe(tooltip()!.id)
      await act(async () => button().click())
      expect(tooltip()).toBeNull()
    })

    test("focus opens it and Escape closes it", async () => {
      await act(async () => root.render(apiKey()))
      await act(async () => button().focus())
      expect(tooltip()).not.toBeNull()
      await act(async () => {
        button().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
      })
      expect(tooltip()).toBeNull()
    })

    test("the label still names the control on its own", async () => {
      await act(async () =>
        root.render(
          <>
            {apiKey()}
            <Input id="api-key" />
          </>
        )
      )
      const input = container.querySelector("input")!
      expect([...input.labels!].map((l) => l.textContent)).toEqual(["API key"])
    })
  })
})

describe("Label matches components/label.spec.json", () => {
  test("every bound token is a class on its part, the disabled state read from data-disabled", () => {
    const info = new Set(labelInfoClassName.split(" "))
    const icon = new Set(labelIconClassName.split(" "))
    const classes = { root: new Set(labelClassName.split(" ")), optional: new Set(labelOptionalClassName.split(" ")), info, hitArea: info, icon, marker: new Set(labelMarkerClassName.split(" ")) }
    const missing = bindingsFor(labelSpec, {})
      .filter((b) => !classes[b.part as keyof typeof classes]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
    expect(labelSpec.stateAttributes).toEqual({ disabled: "data-disabled" })
  })

  test("labels are medium weight at 14px, never bold", () => {
    const classes = labelClassName.split(" ")
    expect(classes).toContain("font-medium")
    expect(classes).toContain("text-sm")
    expect(classes.some((c) => /font-(semibold|bold)/.test(c))).toBe(false)
  })

  // Agents copy examples: each label must point at a control on the page, and a required label must come with a
  // required control, since the asterisk is hidden from screen readers.
  for (const example of labelSpec.examples) {
    test(`${example.title}: the label points at a control, and required reaches the control`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const target = out.match(/<label[^>]* for="([^"]+)"/)?.[1]
      expect(target, "label has no htmlFor").toBeTruthy()
      const control = out.match(new RegExp(`<input[^>]* id="${target}"[^>]*>`))?.[0]
      expect(control, `no control with id ${target}`).toBeTruthy()
      if (out.includes("label-marker")) expect(control).toMatch(/ required=""/)
      if (out.includes('data-disabled=""')) expect(control).toMatch(/ disabled=""/)
    })
  }
})

// Type check only (tsc): one marker per label, and a tooltip button is always named.
export function OneMarkerPerLabel() {
  return (
    <>
      {/* @ts-expect-error tooltip requires tooltipLabel */}
      <Label tooltip="Find it under Settings.">API key</Label>
      <Label tooltip="Find it under Settings." tooltipLabel="About API keys">
        API key
      </Label>
      {/* @ts-expect-error required and optional can't be combined */}
      <Label required optional>
        Name
      </Label>
      <Label required>Name</Label>
      <Label optional>Name</Label>
    </>
  )
}
