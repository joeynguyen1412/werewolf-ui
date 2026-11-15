// @vitest-environment jsdom
// Markup and token bindings, then keyboard behavior in jsdom. Checklist: WAI-ARIA APG tabs pattern, automatic activation.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/tabs.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  tabsContentClassName,
  tabsIndicatorVariants,
  tabsListVariants,
  tabsRootClassName,
  tabsTriggerVariants,
} from "@/registry/werewolf/ui/tabs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const tabsSpec = spec as ComponentSpec
type Variant = "underline" | "segmented"
type Size = "sm" | "md" | "lg" | "xl"
const variants = tabsSpec.props.variant.values as Variant[]
const sizes = tabsSpec.props.size.values as Size[]
const split = (classes: string) => classes.split(/\s+/).filter(Boolean)
const classesOf = (markup: string, slot: string) => new Set(markup.match(new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`))?.[0].match(/class="([^"]*)"/)?.[1].split(" "))

function Sections({ variant, size, activationMode }: { variant?: Variant; size?: Size; activationMode?: "automatic" | "manual" }) {
  return (
    <Tabs defaultValue="overview" activationMode={activationMode}>
      <TabsList variant={variant} size={size}>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        <TabsTrigger value="billing" disabled>
          Billing
        </TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Overview panel</TabsContent>
      <TabsContent value="activity">Activity panel</TabsContent>
      <TabsContent value="billing">Billing panel</TabsContent>
      <TabsContent value="settings">Settings panel</TabsContent>
    </Tabs>
  )
}

describe("Tabs markup", () => {
  test("a tablist of tab buttons with the spec defaults, and the selected panel", () => {
    const out = renderToStaticMarkup(<Sections />)
    expect(out).toMatch(/^<div /)
    expect(out).toContain('role="tablist"')
    expect(out).toContain(`data-variant="${tabsSpec.props.variant.default}"`)
    expect(out).toContain(`data-size="${tabsSpec.props.size.default}"`)
    expect(out.match(/role="tab"/g)).toHaveLength(4)
    expect(out).toMatch(/<button type="button" role="tab" aria-selected="true"[^>]*>Overview<\/button>/)
    expect(out).toMatch(/role="tabpanel"[^>]*>Overview panel</)
    expect(out).not.toContain("Activity panel")
  })

  test("variant and size set on the list reach every trigger", () => {
    const out = renderToStaticMarkup(<Sections variant="segmented" size="xl" />)
    const trigger = classesOf(out, "tabs-trigger")
    expect(trigger.has("rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]")).toBe(true)
    expect(trigger.has("aria-selected:after:bg-background-raised")).toBe(true)
    expect(trigger.has("text-md")).toBe(true)
    expect(trigger.has("aria-selected:after:bg-accent")).toBe(false)
  })

  test("disabled uses the native attribute", () => {
    expect(renderToStaticMarkup(<Sections />)).toMatch(/<button[^>]* disabled=""[^>]*>Billing<\/button>/)
  })

  test("an icon-only tab is square, keeps its aria-label, and drops the label padding", () => {
    const out = renderToStaticMarkup(
      <Tabs defaultValue="grid">
        <TabsList variant="segmented">
          <TabsTrigger value="grid" iconOnly aria-label="Grid">
            <svg />
          </TabsTrigger>
        </TabsList>
      </Tabs>
    )
    expect(out).toContain('aria-label="Grid"')
    expect(out).toContain('data-icon-only="true"')
    const trigger = classesOf(out, "tabs-trigger")
    expect(trigger.has("aspect-square")).toBe(true)
    expect(trigger.has("px-0")).toBe(true)
    expect(trigger.has("px-md")).toBe(false)
  })

  test("fullWidth fills the container and splits it equally, segmented track included", () => {
    const out = renderToStaticMarkup(
      <Tabs defaultValue="day">
        <TabsList variant="segmented" fullWidth>
          <TabsTrigger value="day">Day</TabsTrigger>
          <TabsTrigger value="week">Week</TabsTrigger>
        </TabsList>
      </Tabs>
    )
    expect(out).toContain('data-full-width="true"')
    const list = classesOf(out, "tabs-list")
    expect(list.has("w-full")).toBe(true)
    expect(list.has("w-fit")).toBe(false)
    expect(list.has("flex")).toBe(true)
    expect(list.has("inline-flex")).toBe(false)
    const trigger = classesOf(out, "tabs-trigger")
    expect(trigger.has("flex-1")).toBe(true)
    expect(trigger.has("min-w-0")).toBe(true)
  })

  test("without fullWidth the tabs keep their own width", () => {
    const out = renderToStaticMarkup(<Sections variant="segmented" />)
    expect(out).not.toContain("data-full-width")
    expect(classesOf(out, "tabs-list").has("w-fit")).toBe(true)
    expect(classesOf(out, "tabs-trigger").has("flex-1")).toBe(false)
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const out = renderToStaticMarkup(
      <Tabs>
        <TabsList>
          <TabsTrigger value="a" className="rounded-full">
            A
          </TabsTrigger>
        </TabsList>
      </Tabs>
    )
    const trigger = classesOf(out, "tabs-trigger")
    expect(trigger.has("rounded-full")).toBe(true)
    expect(trigger.has("rounded-element")).toBe(false)
  })

  test("a visible focus ring on tabs and panels, never faded in through transition-colors", () => {
    for (const classes of [split(tabsTriggerVariants()), split(tabsContentClassName)]) {
      expect(classes).toContain("focus-visible:focus-ring")
      expect(classes).not.toContain("transition-colors")
      expect(classes).not.toContain("outline-none")
    }
  })

  test("hit area never smaller than size-target-min, on every size", () => {
    for (const size of sizes) {
      const classes = new Set(split(tabsTriggerVariants({ size })))
      for (const c of ["relative", "before:absolute", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]) {
        expect(classes.has(c), `${size}: ${c}`).toBe(true)
      }
    }
  })

  test("icon size follows DESIGN.md 9.1: 16px in sm, md and lg, 20px in xl", () => {
    const icon = (size: Size) => split(tabsTriggerVariants({ size })).filter((c) => c.startsWith("[&_svg:not"))
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    expect(icon("sm")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("md")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("lg")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-md"])
    expect(icon("xl")).toEqual(["[&_svg:not([class*='size-'])]:size-icon-lg"])
  })

  test("triggers keep Button's text steps with one step less padding", () => {
    const pick = (size: Size, re: RegExp) => split(tabsTriggerVariants({ size })).filter((c) => re.test(c))
    expect(sizes.map((size) => pick(size, /^text-(?:xs|sm|md|lg|xl)$/))).toEqual([["text-sm"], ["text-sm"], ["text-sm"], ["text-md"]])
    expect(sizes.map((size) => pick(size, /^px-/))).toEqual([["px-sm"], ["px-sm"], ["px-md"], ["px-lg"]])
    expect(sizes.map((size) => split(tabsListVariants({ size })).filter((c) => c.startsWith("h-element-")))).toEqual([["h-element-sm"], ["h-element-md"], ["h-element-lg"], ["h-element-xl"]])
  })

  test("only underline draws the bar, only segmented raises the selected tab, until the indicator takes over", () => {
    const underline = split(tabsTriggerVariants({ variant: "underline" }))
    const segmented = split(tabsTriggerVariants({ variant: "segmented" }))
    expect(underline.filter((c) => /^aria-selected:(after:)?bg-/.test(c))).toEqual(["aria-selected:after:bg-accent"])
    expect(segmented.filter((c) => /^aria-selected:(after:)?bg-/.test(c))).toEqual(["aria-selected:after:bg-background-raised"])
    for (const classes of [underline, segmented]) expect(classes).toContain("in-data-indicator:after:hidden")
    expect(split(tabsIndicatorVariants({ variant: "underline" }))).toContain("bg-accent")
    expect(split(tabsIndicatorVariants({ variant: "segmented" }))).toEqual(expect.arrayContaining(["bg-background-raised", "bevel-raised", "shadow-low"]))
    expect(segmented).toContain("aria-selected:after:bevel-raised")
    expect(split(tabsListVariants({ variant: "segmented" }))).toContain("shadow-inset")
    expect(split(tabsListVariants({ variant: "underline" }))).not.toContain("shadow-inset")
  })

  test("the indicator slides only when the user allows motion; panels fade in, and not under reduced motion", () => {
    expect(split(tabsIndicatorVariants())).toEqual(expect.arrayContaining(["motion-safe:transition-[translate,width,height]", "duration-medium", "ease-standard"]))
    expect(split(tabsContentClassName)).toEqual(expect.arrayContaining(["starting:opacity-0", "duration-fast", "motion-reduce:transition-none"]))
  })

  test("press feedback scales the tab only when the user allows motion", () => {
    const classes = split(tabsTriggerVariants())
    expect(classes).toContain("motion-safe:active:scale-pressed")
    expect(classes).not.toContain("active:scale-pressed")
    expect(classes).toContain("transition-control")
  })
})

// Type check only (tsc): an icon-only tab without a name does not compile.
export function IconOnlyNeedsALabel() {
  return (
    <>
      {/* @ts-expect-error iconOnly requires aria-label */}
      <TabsTrigger value="grid" iconOnly>
        <svg />
      </TabsTrigger>
      <TabsTrigger value="grid" iconOnly aria-label="Grid">
        <svg />
      </TabsTrigger>
    </>
  )
}

// Which class string carries each part's bindings.
const PART_CLASSES: Record<string, (variant: Variant, size: Size) => string> = {
  root: () => tabsRootClassName,
  list: (variant, size) => tabsListVariants({ variant, size }),
  trigger: (variant, size) => tabsTriggerVariants({ variant, size }),
  icon: (variant, size) => tabsTriggerVariants({ variant, size }),
  mark: (variant, size) => tabsTriggerVariants({ variant, size }),
  indicator: (variant) => tabsIndicatorVariants({ variant }),
  hitArea: (variant, size) => tabsTriggerVariants({ variant, size }),
  content: () => tabsContentClassName,
}

const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/
const UNBOUND_ON_PURPOSE: Record<string, string> = {
  "after:h-0.5": "no token sets the thickness of a selection bar; 2px from the numeric size scale",
  "h-0.5": "the indicator's bar, the same 2px as the mark",
  "rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]": "segmented corner: radius-element less the track's padding and border, concentric at every preset; no token holds it",
  "after:rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]": "the first-paint segment, the same concentric corner",
  "data-pending:duration-medium": "pending is a prop, not a spec state; the dim keeps duration-medium while the panel fades in faster",
  "data-[orientation=vertical]:h-auto": "a vertical list or bar grows with its tabs instead of one row's height",
  "data-[orientation=vertical]:after:h-auto": "the vertical selection bar runs the tab's height",
  "data-[orientation=vertical]:border-b-0": "the underline list moves its rule from the bottom edge to the end edge",
  "data-[orientation=vertical]:border-e": "the underline list's rule on the end edge, the same border as the bottom one",
  "data-[orientation=vertical]:pb-0": "no room under the list for a bottom bar when it is vertical",
  "data-[orientation=vertical]:h-element-sm": "a stacked tab keeps the row height of its size",
  "data-[orientation=vertical]:h-element-md": "a stacked tab keeps the row height of its size",
  "data-[orientation=vertical]:h-element-lg": "a stacked tab keeps the row height of its size",
  "data-[orientation=vertical]:h-element-xl": "a stacked tab keeps the row height of its size",
}

describe("Tabs matches components/tabs.spec.json", () => {
  for (const variant of variants) {
    for (const size of sizes) {
      test(`variant=${variant} size=${size} applies every bound token on its part`, () => {
        const missing = bindingsFor(tabsSpec, { variant, size })
          .filter((b) => !split(PART_CLASSES[b.part](variant, size)).includes(b.className))
          .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
        expect(missing).toEqual([])
      })

      test(`variant=${variant} size=${size} has no token class the spec doesn't bind`, () => {
        const bound = new Set(bindingsFor(tabsSpec, { variant, size }).map((b) => b.className))
        const all = new Set(Object.values(PART_CLASSES).flatMap((f) => split(f(variant, size))))
        const extra = [...all].filter((c) => TOKEN_UTILITY.test(c) && !bound.has(c) && !(c in UNBOUND_ON_PURPOSE))
        expect(extra, "add a binding to tabs.spec.json or list it in UNBOUND_ON_PURPOSE with a reason").toEqual([])
      })
    }
  }

  test("every allowed exception is still in the component", () => {
    const all = new Set(variants.flatMap((variant) => sizes.flatMap((size) => Object.values(PART_CLASSES).flatMap((f) => split(f(variant, size))))))
    for (const c of Object.keys(UNBOUND_ON_PURPOSE)) expect(all.has(c), c).toBe(true)
  })
})

describe("Tabs keyboard (APG tabs, automatic activation)", () => {
  let container: HTMLDivElement
  let root: Root

  const mount = async (node: React.ReactElement) => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => root.render(node))
  }

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const tab = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((t) => t.textContent === name)!
  const panel = () => document.querySelector('[role="tabpanel"]:not([hidden])')
  const press = async (key: string) => {
    const target = (document.activeElement ?? document.body) as HTMLElement
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
      // Focus moves in a timeout after arrow keys.
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
  const focus = async (name: string) => act(async () => tab(name).focus())

  describe("automatic", () => {
    beforeEach(() => mount(<Sections />))

    test("each panel is labelled by its tab, and the tab controls it", () => {
      const overview = tab("Overview")
      expect(overview.getAttribute("aria-controls")).toBe(panel()?.id)
      expect(panel()?.getAttribute("aria-labelledby")).toBe(overview.id)
      expect(panel()?.getAttribute("tabindex")).toBe("0")
    })

    test("Tab into the list lands on the selected tab, which then is the only tab in the tab order", async () => {
      // The list is the one tab stop until a tab has had focus; keyboard focus on it moves on to the selected tab.
      const list = document.querySelector<HTMLElement>('[role="tablist"]')!
      expect(list.getAttribute("tabindex")).toBe("0")
      await act(async () => list.focus())
      expect(document.activeElement).toBe(tab("Overview"))
      const inOrder = [...document.querySelectorAll('[role="tab"]')].filter((t) => t.getAttribute("tabindex") === "0")
      expect(inOrder.map((t) => t.textContent)).toEqual(["Overview"])
    })

    test("ArrowRight moves focus to the next tab and selects it", async () => {
      await focus("Overview")
      await press("ArrowRight")
      expect(document.activeElement).toBe(tab("Activity"))
      expect(tab("Activity").getAttribute("aria-selected")).toBe("true")
      expect(tab("Overview").getAttribute("aria-selected")).toBe("false")
      expect(panel()?.textContent).toBe("Activity panel")
    })

    test("arrow keys skip a disabled tab", async () => {
      await focus("Activity")
      await press("ArrowRight")
      expect(document.activeElement).toBe(tab("Settings"))
      expect(panel()?.textContent).toBe("Settings panel")
    })

    test("ArrowLeft on the first tab wraps to the last", async () => {
      await focus("Overview")
      await press("ArrowLeft")
      expect(document.activeElement).toBe(tab("Settings"))
      expect(panel()?.textContent).toBe("Settings panel")
    })

    test("End and Home move to the last and first tab", async () => {
      await focus("Overview")
      await press("End")
      expect(document.activeElement).toBe(tab("Settings"))
      await press("Home")
      expect(document.activeElement).toBe(tab("Overview"))
      expect(panel()?.textContent).toBe("Overview panel")
    })
  })

  describe("manual", () => {
    beforeEach(() => mount(<Sections activationMode="manual" />))

    test("arrow keys only move focus; Enter selects", async () => {
      await focus("Overview")
      await press("ArrowRight")
      expect(document.activeElement).toBe(tab("Activity"))
      expect(panel()?.textContent).toBe("Overview panel")
      await press("Enter")
      expect(tab("Activity").getAttribute("aria-selected")).toBe("true")
      expect(panel()?.textContent).toBe("Activity panel")
    })
  })
})

describe("TabsContent pending", () => {
  test("keeps the panel, dims it, marks it busy and says pendingLabel in a polite status next to it", () => {
    const out = renderToStaticMarkup(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a" pending pendingLabel="Loading B">
          Panel A
        </TabsContent>
      </Tabs>
    )
    expect(out).toContain('<span data-slot="tabs-pending-status" role="status" aria-live="polite" class="sr-only">Loading B</span>')
    expect(out).toMatch(/data-slot="tabs-content" data-pending="true" aria-busy="true"[^>]*>Panel A</)
    expect(tabsContentClassName.split(" ")).toEqual(expect.arrayContaining(["data-pending:opacity-pending", "data-pending:duration-medium", "motion-reduce:transition-none"]))
  })

  test("not pending: no busy mark, and the status is there but empty", () => {
    const out = renderToStaticMarkup(
      <Tabs defaultValue="a">
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>
    )
    expect(out).toContain('role="status" aria-live="polite" class="sr-only"></span>')
    expect(out).not.toContain("aria-busy")
  })
})

describe("Tabs indicator", () => {
  // jsdom has no layout. Give every tab an 80px by 24px box, side by side 4px from the top of the list, so the list
  // can measure the selected one.
  const LAYOUT = ["offsetLeft", "offsetTop", "offsetWidth", "offsetHeight", "offsetParent"] as const
  const original = LAYOUT.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
  const isTab = (el: HTMLElement) => el.getAttribute("role") === "tab"
  const indexOf = (el: HTMLElement) => [...(el.parentElement?.querySelectorAll(":scope > [role=tab]") ?? [])].indexOf(el)
  const layout: Record<(typeof LAYOUT)[number], (el: HTMLElement) => unknown> = {
    offsetLeft: (el) => (isTab(el) ? indexOf(el) * 80 : 0),
    offsetTop: (el) => (isTab(el) ? 4 : 0),
    offsetWidth: (el) => (isTab(el) ? 80 : 0),
    offsetHeight: (el) => (isTab(el) ? 24 : 0),
    offsetParent: (el) => el.parentElement,
  }

  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    for (const name of LAYOUT) {
      Object.defineProperty(HTMLElement.prototype, name, {
        configurable: true,
        get(this: HTMLElement) {
          return layout[name](this)
        },
      })
    }
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    for (const [name, descriptor] of original) if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
  })

  const mount = async (node: React.ReactElement) => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => root.render(node))
  }
  const indicator = () => document.querySelector<HTMLElement>('[data-slot="tabs-indicator"]')
  const tab = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((t) => t.textContent === name)!

  test("once measured, the list draws one indicator under the selected tab and the tabs stop drawing their own", async () => {
    await mount(<Sections />)
    expect(document.querySelector('[role="tablist"]')!.hasAttribute("data-indicator")).toBe(true)
    expect(document.querySelectorAll('[data-slot="tabs-indicator"]')).toHaveLength(1)
    expect(indicator()!.getAttribute("aria-hidden")).toBe("true")
    expect(indicator()!.style.translate).toBe("0px 0px")
    expect(indicator()!.style.width).toBe("80px")
    expect(indicator()!.style.transition).toBe("")
    // The underline bar keeps its own thickness; only the segment takes the tab's height.
    expect(indicator()!.style.height).toBe("")
  })

  test("it moves to the tab the user picks", async () => {
    await mount(<Sections />)
    await act(async () => tab("Activity").focus())
    await act(async () => {
      tab("Activity").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(tab("Activity").getAttribute("aria-selected")).toBe("true")
    expect(indicator()!.style.translate).toBe("80px 0px")
    expect(indicator()!.style.transition).toBe("")
  })

  test("the segment takes the tab's full box", async () => {
    await mount(<Sections variant="segmented" />)
    expect(indicator()!.style.translate).toBe("0px 4px")
    expect(indicator()!.style.width).toBe("80px")
    expect(indicator()!.style.height).toBe("24px")
  })

  test("with no layout to measure, there is no indicator and the selected tab keeps its own mark", async () => {
    for (const name of LAYOUT) if (name !== "offsetParent") Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get: () => 0 })
    await mount(<Sections />)
    expect(indicator()).toBeNull()
    expect(document.querySelector('[role="tablist"]')!.hasAttribute("data-indicator")).toBe(false)
  })
})

describe("Tabs P2 props", () => {
  test("the vertical bar sits on the logical end edge, with no physical left or right", () => {
    const src = readFileSync(join(process.cwd(), "../../registry/werewolf/ui/tabs.tsx"), "utf8")
    const line = src.split("\n").find((l: string) => l.startsWith("const tabsIndicatorVerticalClassName"))!
    expect(line).toContain("-end-px")
    expect(line).not.toMatch(/right-|left-|rtl:/)
  })

  const vertical = (variant: Variant) =>
    renderToStaticMarkup(
      <Tabs defaultValue="a" orientation="vertical">
        <TabsList aria-label="Settings" variant={variant}>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>
    )

  test("orientation vertical marks the list for assistive tech and lays the root out in a row", () => {
    const markup = vertical("underline")
    expect(markup).toContain('aria-orientation="vertical"')
    expect(split(tabsRootClassName)).toContain("data-[orientation=vertical]:flex-row")
    expect(classesOf(markup, "tabs-list").has("data-[orientation=vertical]:flex-col")).toBe(true)
  })

  test("vertical underline moves the baseline and the fallback mark to the end edge", () => {
    const list = split(tabsListVariants({ variant: "underline" }))
    expect(list).toContain("data-[orientation=vertical]:border-e")
    expect(list).toContain("data-[orientation=vertical]:border-b-0")
    const trigger = split(tabsTriggerVariants({ variant: "underline" }))
    expect(trigger).toContain("data-[orientation=vertical]:after:-end-xs")
    expect(trigger).toContain("data-[orientation=vertical]:after:w-0.5")
  })

  test("vertical tabs keep the size's element height", () => {
    for (const size of sizes) {
      expect(split(tabsTriggerVariants({ size }))).toContain(`data-[orientation=vertical]:h-element-${size}`)
    }
  })

  test("activationMode and orientation are documented on Tabs", () => {
    const props = tabsSpec.props
    expect(props.orientation.values).toEqual(["horizontal", "vertical"])
    expect(props.activationMode.values).toEqual(["automatic", "manual"])
  })
})
