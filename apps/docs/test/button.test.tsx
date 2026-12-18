// @vitest-environment jsdom
import { describe, expect, test, vi } from "vitest"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/button.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button, buttonVariants } from "@/registry/werewolf/ui/button"

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const dom = (node: React.ReactElement) => {
  const host = document.createElement("div")
  host.innerHTML = html(node)
  return host.firstElementChild as HTMLElement
}
const slot = (root: Element, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)!
// The accessible name from content: the text of everything not under aria-hidden.
const nameOf = (el: Element): string =>
  [...el.childNodes]
    .map((n) => (n.nodeType === 3 ? n.textContent : n instanceof Element && n.getAttribute("aria-hidden") !== "true" ? nameOf(n) : ""))
    .join("")
const buttonSpec = spec as ComponentSpec
const variants = buttonSpec.props.variant.values as ("solid" | "secondary" | "soft" | "ghost" | "link" | "destructive" | "destructive-soft" | "glossy" | "destructive-glossy" | "glass")[]
type Size = "sm" | "md" | "lg" | "xl"
const sizes = buttonSpec.props.size.values as Size[]

describe("Button", () => {
  test("renders a type=button element with the spec defaults", () => {
    const out = html(<Button>Save</Button>)
    expect(out).toMatch(/^<button /)
    expect(out).toContain('type="button"')
    expect(out).toContain('data-slot="button"')
    expect(out).toContain(`data-variant="${buttonSpec.props.variant.default}"`)
    expect(out).toContain(`data-size="${buttonSpec.props.size.default}"`)
    expect(out).toContain(">Save</button>")
  })

  test("keeps an explicit type", () => {
    expect(html(<Button type="submit">Send</Button>)).toContain('type="submit"')
  })

  test("disabled uses the native attribute", () => {
    expect(html(<Button disabled>Save</Button>)).toMatch(/ disabled=""/)
  })

  test("asChild renders the child with button styles and no type", () => {
    const out = html(
      <Button asChild variant="secondary">
        <a href="/docs">Docs</a>
      </Button>
    )
    expect(out).toMatch(/^<a /)
    expect(out).toContain('href="/docs"')
    expect(out).not.toContain("type=")
    expect(classesOf(out).has("surface-seat")).toBe(true)
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Button className="rounded-full">Save</Button>))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-element")).toBe(false)
  })

  test("a focus ring that is actually visible", () => {
    // One utility sets style, width, offset and color. outline-none (style: none) must not sneak back in.
    const classes = classesOf(html(<Button>Save</Button>))
    expect(classes.has("focus-visible:focus-ring")).toBe(true)
    expect(classes.has("outline-none")).toBe(false)
    // transition-colors also animates outline-color, so the ring would fade in from the text color.
    expect(classes.has("transition-colors")).toBe(false)
  })

  test("hit area never smaller than size-target-min, on every size", () => {
    for (const size of sizes) {
      const classes = new Set(buttonVariants({ size }).split(/\s+/))
      for (const c of ["relative", "before:absolute", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]) {
        expect(classes.has(c), `${size}: ${c}`).toBe(true)
      }
    }
  })

  test("sizes are the four element steps, md by default", () => {
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    expect(buttonSpec.props.size.default).toBe("md")
    for (const size of sizes) expect(buttonVariants({ size }).split(/\s+/), size).toContain(`h-element-${size}`)
  })

  test("icon size follows DESIGN.md 9.1: 16px in sm, md and lg, 20px in xl", () => {
    const icon = (size: Size) => buttonVariants({ size }).split(/\s+/).filter((c) => c.startsWith("[&_svg:not"))
    expect(icon("sm")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("md")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("lg")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("xl")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-lg"])
  })

  test("text is 14px in sm, md and lg, 16px in xl; padding grows from lg", () => {
    const pick = (size: Size, re: RegExp) => buttonVariants({ size }).split(/\s+/).filter((c) => re.test(c))
    expect(sizes.map((size) => pick(size, /^text-(?:xs|sm|md|lg|xl)$/))).toEqual([["text-sm"], ["text-sm"], ["text-sm"], ["text-md"]])
    expect(sizes.map((size) => pick(size, /^px-/))).toEqual([["px-md"], ["px-md"], ["px-lg"], ["px-xl"]])
    expect(sizes.map((size) => pick(size, /^gap-/))).toEqual([["gap-xs"], ["gap-sm"], ["gap-sm"], ["gap-sm"]])
  })

  test("ghost has no fill or border, secondary text that rises to primary on hover, and the neutral overlays", () => {
    const classes = new Set(buttonVariants({ variant: "ghost" }).split(/\s+/))
    expect(classes.has("bg-transparent")).toBe(true)
    expect(classes.has("border-transparent")).toBe(true)
    expect(classes.has("text-text-secondary")).toBe(true)
    expect(classes.has("[&_svg]:text-icon-secondary")).toBe(true)
    expect(classes.has("pointer-fine:hover:text-text-primary")).toBe(true)
    expect(classes.has("pointer-fine:hover:[&_svg]:text-icon-primary")).toBe(true)
    expect(classes.has("pointer-fine:hover:overlay-hover")).toBe(true)
    expect(classes.has("active:overlay-pressed")).toBe(true)
    expect([...classes].some((c) => /overlay-(hover|pressed)-on-/.test(c))).toBe(false)
  })

  test("an icon-only button is square, keeps its aria-label, and drops the label padding", () => {
    for (const size of sizes) {
      const out = html(
        <Button variant="ghost" size={size} iconOnly aria-label="More actions">
          <svg />
        </Button>
      )
      expect(out).toContain('aria-label="More actions"')
      expect(out).toContain('data-icon-only="true"')
      const classes = classesOf(out)
      expect(classes.has("aspect-square"), size).toBe(true)
      expect(classes.has("px-0"), size).toBe(true)
      expect([...classes].filter((c) => /^px-(?!0$)/.test(c)), size).toEqual([])
      expect(classes.has(`h-element-${size}`), size).toBe(true)
    }
    expect(html(<Button>Save</Button>)).not.toContain("data-icon-only")
  })

  test("press feedback: overlay always, scale only without reduced motion, and the scale is animated", () => {
    const classes = classesOf(html(<Button>Save</Button>))
    expect(classes.has("motion-safe:active:scale-pressed")).toBe(true)
    expect(classes.has("active:scale-pressed")).toBe(false)
    expect(classes.has("active:overlay-pressed-on-accent")).toBe(true)
    // transition-control animates the colors, the shadow, the scale and the hover and pressed overlays.
    expect(classes.has("transition-control")).toBe(true)
  })

  test("glossy variants: the solid's fill and on-colors under its own gloss, a med shadow that drops to low when pressed", () => {
    for (const [variant, solid] of [["glossy", "accent"], ["destructive-glossy", "danger"]] as const) {
      const classes = new Set(buttonVariants({ variant }).split(/\s+/))
      for (const c of [`bg-${solid}`, `gloss-on-${solid}`, "shadow-med", "active:shadow-low", `pointer-fine:hover:overlay-hover-on-${solid}`, `active:overlay-pressed-on-${solid}`]) {
        expect(classes.has(c), `${variant}: ${c}`).toBe(true)
      }
      const other = solid === "accent" ? "danger" : "accent"
      expect([...classes].filter((c) => c.includes(`-on-${other}`)), variant).toEqual([])
    }
    expect(classesOf(html(<Button variant="glossy">Save</Button>)).has("gloss-on-accent")).toBe(true)
  })

  test("disabled is flat on every variant: no gloss, no shadow, no inner edges", () => {
    const classes = new Set(buttonVariants({ variant: "glossy" }).split(/\s+/))
    for (const state of ["disabled", "aria-disabled:not-aria-busy"]) {
      for (const c of ["bg-none", "shadow-none", "inset-shadow-none"]) expect(classes.has(`${state}:${c}`), `${state}:${c}`).toBe(true)
    }
  })
})

describe("Button matches components/button.spec.json", () => {
  for (const variant of variants) {
    for (const size of sizes) {
      test(`variant=${variant} size=${size} applies every bound token`, () => {
        const classes = new Set(buttonVariants({ variant, size }).split(/\s+/))
        const missing = bindingsFor(buttonSpec, { variant, size })
          .filter((b) => !(classes.has(b.className) || (b.className.startsWith("hover:") && classes.has(`pointer-fine:${b.className}`))))
          .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
        expect(missing).toEqual([])
      })
    }
  }

  test("no variant leaks another variant's fill", () => {
    for (const variant of variants) {
      const classes = buttonVariants({ variant }).split(/\s+/)
      const fills = classes.filter((c) => /^(?:bg-(?!none)|surface-seat$|material-chrome$)/.test(c))
      expect(fills, variant).toHaveLength(1)
    }
  })
})

describe("Button shape", () => {
  test("circle makes an icon-only button a true circle, without the smoothed corner", () => {
    const root = dom(<Button iconOnly aria-label="Back" shape="circle"><svg /></Button>)
    expect(root.dataset.shape).toBe("circle")
    expect(root.classList.contains("rounded-full")).toBe(true)
    expect(root.classList.contains("rounded-element")).toBe(false)
  })

  test("a labelled circle is an error and keeps its corner", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      // @ts-expect-error a circle needs iconOnly
      const root = dom(<Button shape="circle">Save</Button>)
      expect(error).toHaveBeenCalledWith(expect.stringContaining('shape "circle" needs iconOnly'))
      expect(root.dataset.shape).toBeUndefined()
      expect(root.classList.contains("rounded-full")).toBe(false)
    } finally {
      error.mockRestore()
    }
  })
})

// Type check only (tsc): an icon-only button without a name does not compile.
export function IconOnlyNeedsALabel() {
  return (
    <>
      {/* @ts-expect-error iconOnly requires aria-label */}
      <Button iconOnly>
        <svg />
      </Button>
      <Button iconOnly aria-label="Close">
        <svg />
      </Button>
    </>
  )
}

describe("Button P2 props", () => {
  test("soft uses the muted accent fill and its on-muted text", () => {
    const classes = new Set(buttonVariants({ variant: "soft" }).split(/\s+/))
    for (const c of ["bg-accent-muted", "text-text-on-muted"]) expect(classes.has(c), c).toBe(true)
  })

  test("link is underlined accent text with no control height", () => {
    const classes = new Set(buttonVariants({ variant: "link", size: "md" }).split(/\s+/))
    for (const c of ["text-text-accent", "underline", "h-auto", "px-0"]) expect(classes.has(c), c).toBe(true)
  })

  test("fullWidth fills the container", () => {
    expect(classesOf(html(<Button fullWidth>Go</Button>)).has("w-full")).toBe(true)
  })

  test("leadingIcon and trailingIcon sit around the label", () => {
    const out = html(<Button leadingIcon={<i data-x="lead" />} trailingIcon={<i data-x="trail" />}>Next</Button>)
    expect(out.indexOf("lead")).toBeLessThan(out.indexOf("Next"))
    expect(out.indexOf("Next")).toBeLessThan(out.indexOf("trail"))
  })

  test("loading swaps the leading icon for a spinner, and loadingText is the visible text and the name", () => {
    const root = dom(<Button loading loadingText="Saving" leadingIcon={<i data-x="lead" />}>Save</Button>)
    expect(root.getAttribute("aria-busy")).toBe("true")
    expect(root.getAttribute("aria-disabled")).toBe("true")
    expect(root.hasAttribute("disabled")).toBe(false)
    // The idle label (with its icon) stays mounted for the cross-fade, hidden from sight and from the name.
    const idle = slot(root, "button-label")
    expect(idle.getAttribute("aria-hidden")).toBe("true")
    expect(idle.className.split(" ")).toEqual(expect.arrayContaining(["w-0", "opacity-0"]))
    expect(idle.querySelector('[data-x="lead"]')).not.toBeNull()
    const busy = slot(root, "button-loading-label")
    expect(busy.hasAttribute("aria-hidden")).toBe(false)
    expect(busy.className).not.toContain("opacity-0")
    expect(busy.querySelector('[data-slot="button-spinner"]')).not.toBeNull()
    expect(nameOf(root)).toBe("Saving")
    expect(root.outerHTML).not.toContain("sr-only")
    expect(root.outerHTML).not.toContain('role="status"')
  })

  test("loadingText cross-fades the two labels in place, and the width runs on the same clock", () => {
    const props = { loadingText: "Saving", leadingIcon: <i data-x="lead" />, trailingIcon: <i data-x="trail" /> }
    const idle = dom(<Button {...props}>Save</Button>)
    const busy = dom(<Button {...props} loading>Save</Button>)
    for (const root of [idle, busy]) {
      // Both labels are mounted in every state, so either change can fade.
      const cell = slot(root, "button-labels")
      expect([...cell.children].map((c) => c.getAttribute("data-slot"))).toEqual(["button-label", "button-loading-measure", "button-loading-label"])
      expect(cell.className.split(" ")).toEqual(expect.arrayContaining(["relative", "overflow-x-clip", "[interpolate-size:allow-keywords]"]))
      const cls = (name: string) => slot(root, name).className.split(" ")
      // The idle label fades and gives up its width together; under reduced motion only the fade runs.
      expect(cls("button-label")).toEqual(expect.arrayContaining(["min-w-0", "transition-[width,opacity]", "duration-fast", "ease-standard", "motion-reduce:transition-opacity"]))
      // The measure gives the loading label its width on the same clock, in one step under reduced motion.
      expect(cls("button-loading-measure")).toEqual(expect.arrayContaining(["invisible", "min-w-0", "transition-[width]", "duration-fast", "ease-standard", "motion-reduce:transition-none"]))
      expect(slot(root, "button-loading-measure").getAttribute("aria-hidden")).toBe("true")
      expect(slot(root, "button-loading-measure").textContent).toBe("Saving")
      // The loading label is drawn from the cell's start, on the same spot as the idle label, and fades.
      expect(cls("button-loading-label")).toEqual(expect.arrayContaining(["absolute", "start-0", "transition-opacity", "duration-fast", "ease-standard"]))
      for (const name of ["button-label", "button-loading-measure", "button-loading-label"]) expect(cls(name)).not.toContain("transition-all")
      // Children are never copied: the idle label appears once.
      expect(root.querySelectorAll('[data-x="lead"]')).toHaveLength(1)
      // The trailing icon sits after the cell, so it rides on the width change.
      expect(cell.nextElementSibling?.getAttribute("data-x")).toBe("trail")
    }
    // Idle: the label shows with its name, the loading label is hidden, takes no width and its spinner holds still.
    expect(slot(idle, "button-label").hasAttribute("aria-hidden")).toBe(false)
    expect(slot(idle, "button-label").className).not.toContain("opacity-0")
    expect(slot(idle, "button-loading-label").getAttribute("aria-hidden")).toBe("true")
    expect(slot(idle, "button-loading-label").className).toContain("opacity-0")
    expect(slot(idle, "button-loading-measure").className.split(" ")).toContain("w-0")
    expect(nameOf(idle)).toBe("Save")
    expect(slot(idle, "button-spinner").getAttribute("class")).toContain("[animation-play-state:paused]")
    expect(slot(busy, "button-loading-measure").className.split(" ")).not.toContain("w-0")
    const spinning = slot(busy, "button-spinner").getAttribute("class")!
    expect(spinning).toContain("motion-safe:animate-spin")
    expect(spinning).not.toContain("paused")
  })

  test("the cross-fade's gap and spinner space follow the root for each size", () => {
    const spinnerBox = { sm: "size-icon-md", md: "size-icon-md", lg: "size-icon-md", xl: "size-icon-lg" } as const
    for (const size of sizes) {
      const root = dom(<Button size={size} loadingText="Saving" leadingIcon={<i />}>Save</Button>)
      const gap = buttonVariants({ size }).split(/\s+/).find((c) => c.startsWith("gap-"))!
      expect(slot(root, "button-label").firstElementChild!.className.split(" "), size).toContain(gap)
      expect(slot(root, "button-loading-label").className.split(" "), size).toContain(gap)
      const measure = slot(root, "button-loading-measure").firstElementChild!
      expect(measure.className.split(" "), size).toContain(gap)
      expect(measure.firstElementChild!.className.split(" "), size).toContain(spinnerBox[size])
      expect(slot(root, "button-spinner").getAttribute("width"), size).toBe(size === "xl" ? "20" : "16")
    }
  })

  test("icon-only and asChild buttons keep the single label path", () => {
    expect(html(<Button iconOnly aria-label="Save" loadingText="Saving"><i /></Button>)).not.toContain("button-labels")
    expect(html(<Button asChild loadingText="Saving"><a href="/x">Docs</a></Button>)).not.toContain("button-labels")
    expect(html(<Button>Save</Button>)).not.toContain("button-labels")
  })

  test("loading does not look disabled: aria-disabled styles skip aria-busy, real disabled keeps them", () => {
    const cls = classesOf(html(<Button loading>Pay</Button>))
    expect(cls.has("cursor-progress")).toBe(true)
    expect(cls.has("pointer-events-none")).toBe(false)
    expect([...cls].filter((c) => c.startsWith("aria-disabled:") && !c.startsWith("aria-disabled:not-aria-busy:"))).toEqual([])
    expect(cls.has("disabled:bg-background-disabled")).toBe(true)
    expect(cls.has("aria-disabled:not-aria-busy:bg-background-disabled")).toBe(true)
  })

  test("loading without an icon keeps the label (transparent, still named) under the spinner, so the width holds", () => {
    const out = html(<Button loading>Refresh</Button>)
    expect(out).toContain('data-slot="button-loading"')
    expect(out).toContain("text-transparent")
    expect(out).not.toContain("invisible")
    expect(out).toContain("Refresh")
  })

  test("loading is server safe: no click handler, never a submit, IconLoader2 spinner", () => {
    const calls: string[] = []
    const el = Button({ loading: true, type: "submit", onClick: () => calls.push("x"), children: "Pay" }) as React.ReactElement<Record<string, unknown>>
    expect(el.props.onClick).toBeUndefined()
    expect(el.props.type).toBe("button")
    const idle = Button({ onClick: () => calls.push("x"), children: "Pay" }) as React.ReactElement<Record<string, unknown>>
    expect(typeof idle.props.onClick).toBe("function")
    expect(html(<Button loading>Pay</Button>)).toContain("tabler-icon-loader-2")
  })

  test("asChild ignores loading and warns in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const out = html(<Button asChild loading leadingIcon={<i data-x="lead" />}><a href="/x">Docs</a></Button>)
    expect(out).toMatch(/^<a /)
    expect(out).not.toContain('data-slot="button-spinner"')
    expect(out).not.toContain('aria-busy="')
    expect(out).toContain("lead")
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  test("asChild keeps the child as root with icons inside", () => {
    const out = html(<Button asChild leadingIcon={<i data-x="lead" />}><a href="/x">Docs</a></Button>)
    expect(out).toMatch(/^<a /)
    expect(out).toContain("lead")
  })
})
