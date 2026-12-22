// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import { compile } from "@tailwindcss/node"
import { renderToStaticMarkup } from "react-dom/server"
import { IconLock, IconSearch } from "@tabler/icons-react"

import spec from "../../../components/input.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Input, InputGroup, InputGroupButton, inputGroupButtonClassName, inputGroupVariants, inputIconClassName, inputInGroupClassName, inputTextVariants, inputVariants } from "@/registry/werewolf/ui/input"
import { buildTokens, repoRoot } from "./helpers/tokens"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const inputSpec = spec as ComponentSpec
const sizes = inputSpec.props.size.values as ("sm" | "md" | "lg" | "xl")[]

describe("Input", () => {
  test("renders an input with the spec defaults", () => {
    const out = html(<Input placeholder="Email" />)
    expect(out).toMatch(/^<input /)
    expect(out).toContain('type="text"')
    expect(out).toContain('data-slot="input"')
    expect(out).toContain(`data-size="${inputSpec.props.size.default}"`)
    expect(out).toContain('placeholder="Email"')
  })

  test("keeps an explicit type", () => {
    expect(html(<Input type="email" />)).toContain('type="email"')
  })

  test("disabled uses the native attribute", () => {
    expect(html(<Input disabled />)).toMatch(/ disabled=""/)
  })

  test("aria-invalid is passed through", () => {
    expect(html(<Input aria-invalid />)).toMatch(/aria-invalid="true"/)
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Input className="rounded-full" />))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-element")).toBe(false)
  })

  test("focus steps the edge to the focus-ring color with a soft ring and the accent glow", () => {
    const classes = classesOf(html(<Input />))
    for (const c of ["focus-visible:border-focus-ring", "focus-visible:ring-4", "focus-visible:ring-border", "focus-visible:glow-accent", "outline-hidden"]) {
      expect(classes.has(c), c).toBe(true)
    }
    expect(classes.has("outline-none")).toBe(false)
    expect(classes.has("transition-colors")).toBe(false)
  })

  test("uses text-input so touch does not zoom on iOS Safari", () => {
    expect(classesOf(html(<Input />)).has("text-input")).toBe(true)
  })

  test("readonly uses the native attribute and stays focusable", () => {
    const out = html(<Input readOnly />)
    expect(out).toMatch(/ readOnly=""/)
    expect(out).not.toContain("tabindex")
  })

  test("hover only steps the edge up to border-control (DECISIONS 2026-10-20), with no read-only restyle", () => {
    for (const size of sizes) {
      const classes = inputVariants({ size }).split(/\s+/)
      expect(classes.filter((c) => /(^|:)(hover|read-only|group-hover|peer-hover):/.test(c)), size).toEqual(["hover:border-border-control"])
    }
  })

  describe("the danger border survives hover and focus", () => {
    let css = ""
    beforeAll(async () => {
      const { tailwindCss } = await buildTokens()
      const compiler = await compile(`@import "tailwindcss";\n@import "${tailwindCss}";`, {
        base: path.join(repoRoot, "apps/docs"),
        onDependency() {},
      })
      css = compiler.build(inputVariants().split(/\s+/))
    }, 60_000)

    test("aria-invalid:border-border-danger comes after the hover and focus border rules", () => {
      const at = (c: string) => css.indexOf(`.${c.replace(/[:[\]]/g, "\\$&")}`)
      const danger = at("aria-invalid:border-border-danger")
      expect(danger).toBeGreaterThan(-1)
      for (const c of ["hover:border-border-control", "focus-visible:border-focus-ring"]) {
        expect(at(c), c).toBeGreaterThan(-1)
        expect(at(c), c).toBeLessThan(danger)
      }
    })
  })

  test("no ::before hit area: <input> is a replaced element and cannot paint one", () => {
    expect(inputVariants().split(/\s+/).some((c) => c.startsWith("before:"))).toBe(false)
  })
})

describe("Input with icons", () => {
  const search = <IconSearch size={16} />
  const groupClasses = (markup: string) => new Set(markup.match(/<div[^>]*data-slot="input-group"[^>]*class="([^"]*)"/)?.[1].split(" "))

  test("without an icon there is no group", () => {
    expect(html(<Input />)).not.toContain("input-group")
  })

  test("a leading icon wraps the input in a group, icon first and hidden from screen readers", () => {
    const out = html(<Input id="q" placeholder="Search" leadingIcon={search} />)
    expect(out).toMatch(/^<div data-slot="input-group" data-size="md"/)
    expect(out).toMatch(/<span data-slot="input-icon" data-position="leading" aria-hidden="true"[^>]*><svg[^]*<\/span><input /)
    expect(out).toMatch(/<input data-slot="input" data-size="md" type="text"[^>]* id="q"[^>]* placeholder="Search"/)
  })

  test("a trailing icon comes after the input", () => {
    const out = html(<Input readOnly trailingIcon={<IconLock size={16} />} />)
    expect(out).toMatch(/<input [^>]*\/><span data-slot="input-icon" data-position="trailing" aria-hidden="true"/)
  })

  test("className styles the field box, the group; every other prop goes to the input", () => {
    const out = html(<Input leadingIcon={search} className="rounded-full" disabled aria-invalid name="q" />)
    const group = groupClasses(out)
    expect(group.has("rounded-full")).toBe(true)
    expect(group.has("rounded-element")).toBe(false)
    expect(out).toMatch(/<input [^>]*disabled=""/)
    expect(out).toMatch(/<input [^>]*aria-invalid="true"/)
    expect(out).toMatch(/<input [^>]*name="q"/)
    expect(out).not.toMatch(/<div[^>]*(disabled|aria-invalid|name)=/)
  })

  test("the input inside draws no box: no fill, border, radius, padding or ring of its own", () => {
    const inner = inputInGroupClassName.split(/\s+/)
    expect(inner.filter((c) => /^(?:[^\s:]+:)*(?:bg-(?!transparent)|border|rounded|px-|py-|h-element|focus-ring)/.test(c))).toEqual([])
    expect(inner).toContain("bg-transparent")
    expect(inner).toContain("text-input")
    expect(inner).toContain("placeholder:text-text-secondary")
  })

  test("the group shows the input's states: focus ring, disabled look, danger border", () => {
    const group = inputGroupVariants().split(/\s+/)
    for (const c of ["has-focus-visible:border-focus-ring", "has-focus-visible:ring-border", "has-disabled:border-dashed", "has-disabled:[&_svg]:text-icon-disabled", "has-aria-invalid:border-border-danger"]) {
      expect(group, c).toContain(c)
    }
    expect(group).not.toContain("transition-colors")
  })

  test("icon size follows DESIGN.md 9.1: 16px in sm, md and lg, 20px in xl", () => {
    const icon = (size: (typeof sizes)[number]) => inputGroupVariants({ size }).split(/\s+/).filter((c) => c.startsWith("[&_svg:not"))
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    expect(icon("sm")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("md")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("lg")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("xl")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-lg"])
  })

  test("no ::before hit area on the group either: it is a text field, its target is the whole box", () => {
    expect(inputGroupVariants().split(/\s+/).some((c) => c.startsWith("before:"))).toBe(false)
    expect(inputIconClassName.split(/\s+/)).toContain("shrink-0")
  })

  test("a press on the icon focuses the input; a disabled input stays unfocused", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    // jsdom has no PointerEvent; React reads the event type, so a MouseEvent named pointerdown stands in.
    const press = (target: Element) =>
      act(() => {
        target.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }))
      })
    try {
      await act(async () => root.render(<Input id="q" leadingIcon={search} />))
      await press(container.querySelector('[data-slot="input-icon"]')!)
      expect(document.activeElement?.id).toBe("q")

      ;(document.activeElement as HTMLElement).blur()
      await act(async () => root.render(<Input id="q" disabled leadingIcon={search} />))
      await press(container.querySelector('[data-slot="input-icon"]')!)
      expect(document.activeElement?.id).not.toBe("q")
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })
})

// Classes that look like token utilities but have no spec binding, each with the reason. Anything else that sets a
// token-backed property must come from the spec, so the spec and the component can't drift in either direction.
const UNBOUND_ON_PURPOSE: Record<string, string> = {
  "disabled:border-dashed": "a dashed edge marks a disabled field; border style has no token",
  "has-disabled:border-dashed": "same as disabled:border-dashed, on the group",
  "disabled:bg-transparent": "a disabled field drops its fill; transparent is not a token",
  "has-disabled:bg-transparent": "same as disabled:bg-transparent, on the group",
  "disabled:shadow-none": "a disabled field lies flat; none is not a shadow token",
  "has-disabled:shadow-none": "same as disabled:shadow-none, on the group",
  "bg-transparent": "the input inside a group shows the group's fill; transparent is not a token",
  "h-full": "the input inside a group fills the group's height, which comes from size-element-*",
  "p-0": "the group owns the padding; zero has no spacing token",
}
const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/

// Which class string carries each part's bindings. The input inside a group only keeps text classes, so it is checked
// in the reverse direction (no unbound token class) but carries no part of its own.
type Size = (typeof sizes)[number]
const PART_CLASSES: Record<string, (size: Size) => string> = {
  root: (size) => inputVariants({ size }),
  placeholder: (size) => inputVariants({ size }),
  group: (size) => inputGroupVariants({ size }),
  groupIcon: (size) => inputGroupVariants({ size }),
  groupButton: () => inputGroupButtonClassName,
  addon: (size) => `${inputTextVariants({ position: "leading", size })} ${inputTextVariants({ position: "trailing", size })}`,
}

describe("Input matches components/input.spec.json", () => {
  for (const size of sizes) {
    test(`size=${size} has no token class the spec doesn't bind`, () => {
      const bound = new Set(bindingsFor(inputSpec, { size }).map((b) => b.className))
      const all = new Set([...Object.entries(PART_CLASSES).filter(([part]) => part !== "groupButton").flatMap(([, f]) => f(size).split(/\s+/)), ...inputInGroupClassName.split(/\s+/)])
      const extra = [...all].filter((c) => TOKEN_UTILITY.test(c) && !bound.has(c) && !(c in UNBOUND_ON_PURPOSE))
      expect(extra, "add a binding to input.spec.json or list it in UNBOUND_ON_PURPOSE with a reason").toEqual([])
    })
  }

  test("the reverse check would catch a drifted class", () => {
    for (const c of ["hover:border-border-strong", "bg-background-surface", "read-only:hover:bg-background-sunken", "rounded-full", "border"]) {
      expect(TOKEN_UTILITY.test(c), c).toBe(true)
    }
    for (const c of ["flex", "w-full", "min-w-0", "outline-hidden", "transition-[color,background-color,border-color]"]) {
      expect(TOKEN_UTILITY.test(c), c).toBe(false)
    }
  })

  test("every allowed exception is still in the component", () => {
    const all = new Set([...sizes.flatMap((size) => Object.values(PART_CLASSES).flatMap((f) => f(size).split(/\s+/))), ...inputInGroupClassName.split(/\s+/)])
    for (const c of Object.keys(UNBOUND_ON_PURPOSE)) expect(all.has(c), c).toBe(true)
  })

  for (const size of sizes) {
    test(`size=${size} applies every bound token on its part`, () => {
      // A disabled addon greys by prop (inputTextDisabledClassName), not by a class variant; "a disabled field greys
      // its text segment too" checks it.
      const missing = bindingsFor(inputSpec, { size })
        .filter((b) => !(b.state === "disabled" && b.part === "addon"))
        .filter((b) => !PART_CLASSES[b.part](size).split(/\s+/).includes(b.className))
        .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
      expect(missing).toEqual([])
    })
  }
})

describe("InputGroupButton height", () => {
  test("is size-inline-md, bound in the spec, with no numeric step", () => {
    const classes = new Set(inputGroupButtonClassName.split(/\s+/))
    const rows = bindingsFor(inputSpec, { size: "md" }).filter((b) => b.part === "groupButton")
    expect(rows.map((b) => b.className).sort()).toEqual(["h-inline-md", "min-w-inline-md"])
    for (const r of rows) expect(classes.has(r.className), r.className).toBe(true)
    expect([...classes].filter((c) => /^(h|min-w)-\d/.test(c))).toEqual([])
  })
})

describe("Input with fixed text", () => {
  const groupOf = (markup: string) => new Set(markup.match(/<div[^>]*data-slot="input-group"[^>]*class="([^"]*)"/)?.[1].split(" "))

  test("leadingText comes first, as a segment the input is described by", () => {
    const out = html(<Input id="url" leadingText="https://" aria-describedby="hint" />)
    const text = out.match(/<span data-slot="input-text" data-position="leading" id="([^"]+)" class="[^"]*">https:\/\/<\/span><input /)
    expect(text).not.toBeNull()
    expect(out).toMatch(new RegExp(`<input [^>]*aria-describedby="hint ${text![1]}"`))
  })

  test("trailingText comes last, after a trailing icon", () => {
    const out = html(<Input trailingIcon={<IconLock size={16} />} trailingText="kg" />)
    expect(out).toMatch(/data-position="trailing" aria-hidden="true"[^>]*><svg[^]*<\/span><span data-slot="input-text" data-position="trailing"[^>]*>kg<\/span><\/div>$/)
  })

  test("the group drops its padding on the side of the text and clips the segment to its corners", () => {
    const leading = groupOf(html(<Input leadingText="$" />))
    expect(leading).toContain("ps-0")
    expect(leading).toContain("overflow-hidden")
    expect(leading).not.toContain("pe-0")
    const trailing = groupOf(html(<Input trailingText="kg" />))
    expect(trailing).toContain("pe-0")
    expect(trailing).not.toContain("ps-0")
  })

  test("the segment is sunken, secondary text, with a line on the side that faces the value", () => {
    const lead = inputTextVariants({ position: "leading" }).split(" ")
    const trail = inputTextVariants({ position: "trailing" }).split(" ")
    for (const c of ["bg-background-sunken", "text-text-secondary", "border-border", "self-stretch"]) {
      expect(lead, c).toContain(c)
    }
    expect(lead).toContain("border-e")
    expect(trail).toContain("border-s")
  })

  test("a disabled field greys its text segment too", () => {
    const out = html(<Input leadingText="https://" disabled />)
    expect(out).toMatch(/data-slot="input-text"[^>]*class="[^"]*text-text-disabled/)
  })

  test("a number field keeps its arrows and drops the spin-button border", () => {
    const out = html(<Input type="number" trailingText="kg" defaultValue="12" />)
    expect(out).toContain('type="number"')
    expect(out).toContain("&amp;::-webkit-inner-spin-button]:border-0")
    expect(out).toContain("&amp;::-webkit-outer-spin-button]:border-0")
    expect(out).toContain("&amp;::-webkit-inner-spin-button]:opacity-100")
  })

  test("without fixed text or an icon, the input stands alone and keeps a passed description", () => {
    const out = html(<Input aria-describedby="hint" />)
    expect(out).toMatch(/^<input [^>]*aria-describedby="hint"/)
  })
})

describe("Input P2 props", () => {
  const mount = (node: React.ReactElement) => {
    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    act(() => root.render(node))
    return { host, unmount: () => act(() => root.unmount()) }
  }

  test("invalid sets aria-invalid on the input", () => {
    expect(html(<Input invalid />)).toContain('aria-invalid="true"')
    expect(html(<Input />)).not.toContain("aria-invalid=")
  })

  test("clearable offers a named clear button only with a value, and clearing empties, calls onClear and refocuses", () => {
    expect(html(<Input clearable />)).toMatch(/data-slot="input-clear-slot" inert/)
    let cleared = 0
    const { host, unmount } = mount(<Input clearable clearLabel="Clear search" defaultValue="wolf" onClear={() => cleared++} />)
    const button = host.querySelector<HTMLButtonElement>('[data-slot="input-clear"]')!
    expect(button.getAttribute("aria-label")).toBe("Clear search")
    expect(button.type).toBe("button")
    act(() => button.click())
    const input = host.querySelector("input")!
    expect(input.value).toBe("")
    expect(cleared).toBe(1)
    expect(document.activeElement).toBe(input)
    expect(button.closest("[inert]")).not.toBeNull()
    unmount()
  })

  test("Escape clears a clearable search field", () => {
    const { host, unmount } = mount(<Input type="search" clearable defaultValue="wolf" />)
    const input = host.querySelector("input")!
    act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    expect(input.value).toBe("")
    unmount()
  })

  test("showPasswordToggle is a pressed-state toggle that switches the type", () => {
    const { host, unmount } = mount(<Input type="password" showPasswordToggle />)
    const toggle = host.querySelector<HTMLButtonElement>('[data-slot="input-password-toggle"]')!
    expect(toggle.getAttribute("aria-label")).toBe("Show password")
    expect(toggle.getAttribute("aria-pressed")).toBe("false")
    const shownEye = () => [...toggle.querySelectorAll("svg")].filter((svg) => !svg.classList.contains("opacity-0")).map((svg) => svg.getAttribute("class"))
    expect(shownEye()).toEqual([expect.stringMatching(/tabler-icon-eye( |$)/)])
    act(() => toggle.click())
    expect(host.querySelector("input")!.type).toBe("text")
    expect(toggle.getAttribute("aria-pressed")).toBe("true")
    // Both eyes stay mounted and cross-fade: the mark changes in place.
    expect(toggle.querySelectorAll("svg")).toHaveLength(2)
    expect(shownEye()).toEqual([expect.stringContaining("tabler-icon-eye-off")])
    unmount()
    expect(html(<Input type="text" showPasswordToggle />)).not.toContain("input-password-toggle")
  })

  test("loading adds a named status spinner and aria-busy", () => {
    const out = html(<Input loading loadingLabel="Checking" />)
    expect(out).toContain('aria-busy="true"')
    expect(out).toContain('role="status"')
    expect(out).toContain("Checking")
  })

  test("InputGroup draws one box: the Input inside renders no box of its own", () => {
    const out = html(
      <InputGroup size="lg">
        <Input aria-label="Link" />
        <InputGroupButton iconOnly aria-label="Copy">x</InputGroupButton>
      </InputGroup>
    )
    expect(out.match(/data-slot="input-group"/g)).toHaveLength(1)
    expect(out).toContain('data-slot="input-group-button"')
    expect(out).toContain('type="button"')
    expect(out).toMatch(/<input[^>]*data-size="lg"/)
  })
})
