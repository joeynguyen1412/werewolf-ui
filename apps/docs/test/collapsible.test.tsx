// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/collapsible.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  collapsibleBodyClassName,
  collapsibleClassName,
  collapsibleContentClassName,
  collapsibleTriggerClassName,
  type CollapsibleProps,
} from "@/registry/werewolf/ui/collapsible"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const collapsibleSpec = spec as ComponentSpec

function Disclosure(props: Partial<CollapsibleProps> & { contentId?: string; forceMount?: boolean }) {
  const { contentId, forceMount, ...rootProps } = props
  return (
    <Collapsible {...rootProps}>
      <CollapsibleTrigger>Show advanced options</CollapsibleTrigger>
      <CollapsibleContent id={contentId} forceMount={forceMount}>
        Webhook retries run three times.
      </CollapsibleContent>
    </Collapsible>
  )
}

describe("Collapsible markup", () => {
  test("trigger is a plain button without a heading wrapper, with aria-expanded and aria-controls", () => {
    const out = renderToStaticMarkup(<Disclosure defaultOpen />)
    expect(out).not.toMatch(/<h[1-6]/)
    expect(out).toContain('data-slot="collapsible"')
    expect(out).toContain('data-state="open"')
    expect(out).toMatch(/<button[^>]*type="button"[^>]*data-slot="collapsible-trigger"/)
    expect(out).toContain('aria-expanded="true"')
    const controls = out.match(/aria-controls="([^"]+)"/)?.[1]
    expect(controls).toBeTruthy()
    expect(out).toMatch(new RegExp(`<div[^>]*id="${controls}"[^>]*data-slot="collapsible-content"`))
  })

  test("closed by default and omits content from markup", () => {
    const out = renderToStaticMarkup(<Disclosure />)
    expect(out).toContain('aria-expanded="false"')
    expect(out).toContain('data-state="closed"')
    expect(out).not.toContain('data-slot="collapsible-content"')
    expect(out).not.toContain("Webhook retries run three times.")
  })

  test("forceMount keeps content in the DOM with hidden when closed", () => {
    const out = renderToStaticMarkup(<Disclosure forceMount />)
    expect(out).toContain('data-slot="collapsible-content"')
    expect(out).toMatch(/hidden=""/)
  })
})

describe("Collapsible in the browser", () => {
  let container: HTMLDivElement
  let root: Root
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    window.matchMedia = originalMatchMedia
    vi.restoreAllMocks()
  })

  const rootEl = () => container.querySelector<HTMLElement>('[data-slot="collapsible"]')!
  const triggerEl = () => container.querySelector<HTMLButtonElement>('[data-slot="collapsible-trigger"]')!
  const contentEl = () => container.querySelector<HTMLElement>('[data-slot="collapsible-content"]')

  test("toggles open and closed when uncontrolled and syncs aria-expanded and aria-controls", async () => {
    await act(async () => root.render(<Disclosure />))
    expect(triggerEl().getAttribute("aria-expanded")).toBe("false")
    expect(contentEl()).toBeNull()

    await act(async () => triggerEl().click())
    expect(rootEl().getAttribute("data-state")).toBe("open")
    expect(triggerEl().getAttribute("aria-expanded")).toBe("true")
    expect(triggerEl().getAttribute("data-state")).toBe("open")
    expect(contentEl()).not.toBeNull()
    expect(triggerEl().getAttribute("aria-controls")).toBe(contentEl()!.id)

    await act(async () => triggerEl().click())
    expect(rootEl().getAttribute("data-state")).toBe("closed")
    expect(triggerEl().getAttribute("aria-expanded")).toBe("false")
    expect(contentEl()).toBeNull()
  })

  test("custom content id updates trigger aria-controls", async () => {
    await act(async () => root.render(<Disclosure defaultOpen contentId="advanced-panel" />))
    expect(contentEl()!.id).toBe("advanced-panel")
    expect(triggerEl().getAttribute("aria-controls")).toBe("advanced-panel")
  })

  test("supports controlled open and onOpenChange", async () => {
    const onOpenChange = vi.fn()
    await act(async () => root.render(<Disclosure open={false} onOpenChange={onOpenChange} />))
    await act(async () => triggerEl().click())
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(contentEl()).toBeNull()

    await act(async () => root.render(<Disclosure open={true} onOpenChange={onOpenChange} />))
    expect(contentEl()).not.toBeNull()
    await act(async () => triggerEl().click())
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(contentEl()).not.toBeNull()
  })

  test("disabled prevents toggling and marks root and trigger", async () => {
    const onOpenChange = vi.fn()
    await act(async () => root.render(<Disclosure disabled onOpenChange={onOpenChange} />))
    expect(triggerEl().disabled).toBe(true)
    expect(rootEl().getAttribute("data-disabled")).toBe("true")
    expect(triggerEl().getAttribute("data-disabled")).toBe("true")
    await act(async () => triggerEl().click())
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(contentEl()).toBeNull()
  })

  test("keeps closing content mounted until exit animation finishes, unless reduced motion is set", async () => {
    const getComputedStyleSpy = vi.spyOn(window, "getComputedStyle").mockImplementation(
      () => ({ animationName: "werewolf-exit-collapse" }) as CSSStyleDeclaration
    )
    await act(async () => root.render(<Disclosure defaultOpen />))
    expect(contentEl()).not.toBeNull()

    await act(async () => triggerEl().click())
    const closing = contentEl()
    expect(closing).not.toBeNull()
    expect(closing!.getAttribute("data-state")).toBe("closed")

    await act(async () => {
      closing!.dispatchEvent(new Event("animationend", { bubbles: true }))
    })
    expect(contentEl()).toBeNull()

    window.matchMedia = ((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    getComputedStyleSpy.mockImplementation(() => ({ animationName: "werewolf-exit-fade" }) as CSSStyleDeclaration)

    await act(async () => triggerEl().click())
    expect(contentEl()).not.toBeNull()
    await act(async () => triggerEl().click())
    expect(contentEl()).toBeNull()
  })
})

describe("Collapsible classes and spec bindings", () => {
  test("trigger has focus ring, transition-control, and compact hit-area extension", () => {
    const trigger = new Set(collapsibleTriggerClassName.split(" "))
    for (const cls of [
      "focus-visible:focus-ring",
      "transition-control",
      "duration-fast",
      "ease-standard",
      "before:absolute",
      "before:min-h-(--size-target-min)",
      "before:min-w-(--size-target-min)",
    ]) {
      expect(trigger.has(cls), cls).toBe(true)
    }
    expect(trigger.has("transition-colors")).toBe(false)
    expect(trigger.has("transition-all")).toBe(false)
  })

  test("content uses smooth open and exit-collapse classes with padding on the inner body", () => {
    const content = collapsibleContentClassName.split(" ")
    expect(content).toEqual(
      expect.arrayContaining([
        "overflow-hidden",
        "[interpolate-size:allow-keywords]",
        "duration-medium",
        "ease-enter",
        "not-data-initial:starting:opacity-0",
        "motion-safe:not-data-initial:starting:h-0",
        "data-[state=closed]:animate-exit-collapse",
      ])
    )
    expect(content.filter((c) => /^p[tbxy]?-/.test(c))).toEqual([])
    expect(collapsibleBodyClassName).toBe("py-sm")
    expect(collapsibleClassName).toBe("flex w-full flex-col")
  })

  test("bidirectional spec-to-class token bindings match", () => {
    const trigger = new Set(collapsibleTriggerClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      root: new Set(collapsibleClassName.split(" ")),
      trigger,
      icon: trigger,
      hitArea: trigger,
      content: new Set(collapsibleContentClassName.split(" ")),
      body: new Set(collapsibleBodyClassName.split(" ")),
    }

    const bindings = bindingsFor(collapsibleSpec, {})
    const missing = bindings
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected ${b.className})`)
    expect(missing).toEqual([])

    const boundClasses = {
      trigger: new Set(bindings.filter((b) => ["trigger", "icon", "hitArea"].includes(b.part)).map((b) => b.className)),
      content: new Set(bindings.filter((b) => b.part === "content").map((b) => b.className)),
      body: new Set(bindings.filter((b) => b.part === "body").map((b) => b.className)),
    }
    const tokenClassRe =
      /^(?:(?:hover|active|focus-visible|disabled|motion-safe):)*(?:bg-|text-|border-|rounded-|font-|px-|py-|pb-|gap-|min-h-|min-w-|duration-|ease-|overlay-|scale-|focus-ring|before:min-)/
    const structuralAllow = new Set(["text-start", "disabled:[&_svg]:text-icon-disabled", "[&_svg]:text-icon-secondary"])

    for (const [part, classes] of [
      ["trigger", collapsibleTriggerClassName],
      ["content", collapsibleContentClassName],
      ["body", collapsibleBodyClassName],
    ] as const) {
      const unbound = classes
        .split(" ")
        .filter((c) => tokenClassRe.test(c) && !structuralAllow.has(c) && !boundClasses[part].has(c))
      expect(unbound, `unbound token classes on ${part}`).toEqual([])
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="collapsible"')
      expect(out).not.toContain("undefined")
    })
  }
})
