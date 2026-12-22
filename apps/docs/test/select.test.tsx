// @vitest-environment jsdom
// Markup and token bindings, then keyboard behavior in jsdom. Checklist: WAI-ARIA APG select-only combobox pattern.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/select.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  selectContentClassName,
  selectIndicatorClassName,
  selectItemClassName,
  selectLabelClassName,
  selectLeadingIconSizes,
  selectScrollButtonClassName,
  selectSeparatorClassName,
  selectTriggerVariants,
} from "@/registry/werewolf/ui/select"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const selectSpec = spec as ComponentSpec
const sizes = selectSpec.props.size.values as ("sm" | "md" | "lg" | "xl")[]
const split = (classes: string) => classes.split(/\s+/).filter(Boolean)

function Roles({ onValueChange, size }: { onValueChange?: (v: string) => void; size?: (typeof sizes)[number] }) {
  return (
    <Select onValueChange={onValueChange}>
      <SelectTrigger id="role" size={size}>
        <SelectValue placeholder="Choose a role" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="viewer">Viewer</SelectItem>
        <SelectItem value="editor">Editor</SelectItem>
        <SelectItem value="admin">Admin</SelectItem>
      </SelectContent>
    </Select>
  )
}

describe("Select markup", () => {
  test("the trigger is a combobox button with the default size and the placeholder", () => {
    const out = renderToStaticMarkup(<Roles />)
    expect(out).toMatch(/^<button /)
    expect(out).toContain('role="combobox"')
    expect(out).toContain('type="button"')
    expect(out).toContain('data-slot="select-trigger"')
    expect(out).toContain(`data-size="${selectSpec.props.size.default}"`)
    expect(out).toContain("Choose a role")
    expect(out).toContain('data-placeholder=""')
  })

  test("the caret is 16px in sm, md and lg and 20px in xl (DESIGN.md 9.1)", () => {
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    for (const size of sizes) {
      const out = renderToStaticMarkup(<Roles size={size} />)
      expect(out, size).toMatch(new RegExp(`<svg[^>]*width="${size === "xl" ? 20 : 16}"`))
    }
  })

  test("disabled uses the native attribute on the trigger", () => {
    const out = renderToStaticMarkup(
      <Select disabled defaultValue="owner">
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="owner">Owner</SelectItem>
        </SelectContent>
      </Select>
    )
    expect(out).toMatch(/ disabled=""/)
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const out = renderToStaticMarkup(
      <Select>
        <SelectTrigger className="rounded-full">
          <SelectValue />
        </SelectTrigger>
      </Select>
    )
    const classes = new Set(out.match(/class="([^"]*)"/)?.[1].split(" "))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-element")).toBe(false)
  })

  test("a visible focus ring, never faded in through transition-colors", () => {
    const classes = split(selectTriggerVariants())
    expect(classes).toContain("focus-visible:border-focus-ring")
    expect(classes).toContain("focus-visible:ring-border")
    expect(classes).not.toContain("transition-colors")
    expect(classes).not.toContain("outline-none")
  })
})

// Which class string carries each part's bindings.
const PART_CLASSES: Record<string, (size: (typeof sizes)[number]) => string> = {
  trigger: (size) => selectTriggerVariants({ size }),
  icon: (size) => selectTriggerVariants({ size }),
  leadingIcon: (size) => `${selectTriggerVariants({ size })} ${selectLeadingIconSizes[size]}`,
  hitArea: (size) => selectTriggerVariants({ size }),
  content: () => selectContentClassName,
  item: () => selectItemClassName,
  indicator: () => selectIndicatorClassName,
  scrollButton: () => selectScrollButtonClassName,
  groupLabel: () => selectLabelClassName,
  separator: () => selectSeparatorClassName,
}

const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/
const UNBOUND_ON_PURPOSE: Record<string, string> = {
  "disabled:border-dashed": "a dashed edge marks a disabled field; border style has no token",
  "disabled:bg-transparent": "a disabled field drops its fill; transparent is not a token",
  "disabled:shadow-none": "a disabled field lies flat; none is not a shadow token",
  "motion-safe:starting:scale-95": "numeric scale step of the open animation, not a token; scale-pressed is the press feedback token",
}

describe("Select matches components/select.spec.json", () => {
  for (const size of sizes) {
    test(`size=${size} applies every bound token on its part`, () => {
      const missing = bindingsFor(selectSpec, { size })
        .filter((b) => !split(PART_CLASSES[b.part](size)).includes(b.className))
        .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
      expect(missing).toEqual([])
    })

    test(`size=${size} has no token class the spec doesn't bind`, () => {
      const bound = new Set(bindingsFor(selectSpec, { size }).map((b) => b.className))
      const all = new Set(Object.values(PART_CLASSES).flatMap((f) => split(f(size))))
      const extra = [...all].filter((c) => TOKEN_UTILITY.test(c) && !bound.has(c) && !(c in UNBOUND_ON_PURPOSE))
      expect(extra, "add a binding to select.spec.json or list it in UNBOUND_ON_PURPOSE with a reason").toEqual([])
    })
  }

  test("every allowed exception is still in the component", () => {
    const all = new Set(
      sizes
        .flatMap((size) => split(selectTriggerVariants({ size })))
        .concat(
          split(selectContentClassName),
          split(selectItemClassName),
          split(selectIndicatorClassName),
          split(selectLabelClassName),
          split(selectSeparatorClassName),
          split(selectScrollButtonClassName),
        ),
    )
    for (const c of Object.keys(UNBOUND_ON_PURPOSE)) expect(all.has(c), c).toBe(true)
  })
})

describe("Select keyboard (APG select-only combobox)", () => {
  let container: HTMLDivElement
  let root: Root
  let picked: string[]

  beforeAll(() => {
    // jsdom has no layout or pointer capture; the list only needs these to exist.
    Element.prototype.scrollIntoView ??= () => {}
    Element.prototype.hasPointerCapture ??= () => false
    Element.prototype.releasePointerCapture ??= () => {}
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(async () => {
    picked = []
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => root.render(<Roles onValueChange={(v) => picked.push(v)} />))
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const trigger = () => document.getElementById("role") as HTMLButtonElement
  const listbox = () => document.querySelector('[role="listbox"]')
  const press = async (key: string) => {
    const target = (document.activeElement ?? document.body) as HTMLElement
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
    })
    // On close the primitive sets its focus timer when the update commits, so this timer has to be set after that act.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  }
  const open = async () => {
    await act(async () => trigger().focus())
    await press("Enter")
  }

  test("groups are labelled by their heading, the arrow keys skip headings, and the separator is hidden", async () => {
    await act(async () =>
      root.render(
        <Select onValueChange={(v) => picked.push(v)}>
          <SelectTrigger id="role">
            <SelectValue placeholder="Choose access" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Workspace</SelectLabel>
              <SelectItem value="viewer">Viewer</SelectItem>
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>Billing</SelectLabel>
              <SelectItem value="billing-admin">Billing admin</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      )
    )
    await open()
    const groups = [...document.querySelectorAll('[role="group"]')]
    expect(groups).toHaveLength(2)
    expect(groups.map((g) => document.getElementById(g.getAttribute("aria-labelledby")!)?.textContent)).toEqual(["Workspace", "Billing"])
    expect(document.querySelector('[data-slot="select-separator"]')?.getAttribute("aria-hidden")).toBe("true")
    expect(document.activeElement?.textContent).toBe("Viewer")
    await press("ArrowDown")
    expect(document.activeElement?.textContent).toBe("Billing admin")
  })

  test("Enter opens the list and moves focus into it", async () => {
    expect(trigger().getAttribute("aria-expanded")).toBe("false")
    await open()
    expect(listbox()).not.toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    expect(document.activeElement?.getAttribute("role")).toBe("option")
  })

  test("ArrowDown then Enter picks the next option, closes and returns focus to the trigger", async () => {
    await open()
    expect(document.activeElement?.textContent).toBe("Viewer")
    await press("ArrowDown")
    expect(document.activeElement?.textContent).toBe("Editor")
    await press("Enter")
    expect(picked).toEqual(["editor"])
    expect(listbox()).toBeNull()
    expect(document.activeElement).toBe(trigger())
    expect(trigger().textContent).toContain("Editor")
  })

  test("Escape closes without changing the value", async () => {
    await open()
    await press("ArrowDown")
    await press("Escape")
    expect(picked).toEqual([])
    expect(listbox()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })

  test("End highlights the last option and the selected one carries the check", async () => {
    await open()
    await press("End")
    expect(document.activeElement?.textContent).toBe("Admin")
    await press("Enter")
    await open()
    const selected = document.querySelector('[role="option"][aria-selected="true"]')
    expect(selected?.textContent).toBe("Admin")
    expect(selected?.querySelector('[data-slot="select-indicator"] svg')).not.toBeNull()
  })
})

describe("SelectValue", () => {
  test("a long value stays on one line in a narrow trigger: the truncate classes reach the DOM", () => {
    const out = renderToStaticMarkup(
      <Select defaultValue="destructive-soft">
        <SelectTrigger aria-label="variant" className="max-w-[160px]">
          <SelectValue />
        </SelectTrigger>
      </Select>,
    )
    expect(out).toMatch(/<span data-slot="select-value" class="min-w-0 truncate">/)
  })
})

describe("Select P2 props", () => {
  const trigger = (props: React.ComponentProps<typeof SelectTrigger>) =>
    renderToStaticMarkup(
      <Select>
        <SelectTrigger aria-label="Language" {...props}>
          <SelectValue placeholder="Choose" />
        </SelectTrigger>
      </Select>
    )

  test("invalid sets aria-invalid, which the trigger draws with the danger border", () => {
    expect(trigger({ invalid: true })).toContain('aria-invalid="true"')
    expect(trigger({})).not.toContain("aria-invalid=")
    expect(split(selectTriggerVariants({}))).toContain("aria-invalid:border-border-danger")
  })

  test("leadingIcon renders before the value, hidden from screen readers, 16px up to lg and 20px in xl", () => {
    const markup = trigger({ leadingIcon: <svg data-testid="globe" /> })
    expect(markup).toMatch(/data-slot="select-leading-icon" aria-hidden="true"[^>]*>\s*<svg/)
    expect(markup.indexOf("select-leading-icon")).toBeLessThan(markup.indexOf("select-value"))
    expect(markup).toContain("[&amp;_svg:not([class*=&#x27;size-&#x27;])]:size-icon-md")
    expect(trigger({ size: "xl", leadingIcon: <svg /> })).toContain("[&amp;_svg:not([class*=&#x27;size-&#x27;])]:size-icon-lg")
    expect(trigger({})).not.toContain("select-leading-icon")
    expect(trigger({ size: "sm", leadingIcon: <svg /> })).toContain("gap-xs")
    expect(trigger({ size: "md", leadingIcon: <svg /> })).toMatch(/flex-1 items-center gap-sm/)
  })

  test("spec documents position, side and align on SelectContent", () => {
    const props = (spec as ComponentSpec).props
    expect(props.position.values).toEqual(["item-aligned", "popper"])
    expect(props.position.default).toBe("item-aligned")
    expect(props.side.values).toEqual(["top", "right", "bottom", "left"])
    expect(props.align.values).toEqual(["start", "center", "end"])
  })
})
