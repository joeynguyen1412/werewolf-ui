// @vitest-environment jsdom
// Markup and token bindings, then opening and closing in jsdom.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/tooltip.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button } from "@/registry/werewolf/ui/button"
import { Tooltip, tooltipContentClassName } from "@/registry/werewolf/ui/tooltip"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const tooltipSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

function Copy(props: Partial<React.ComponentProps<typeof Tooltip>>) {
  return (
    <Tooltip content="Copy link" {...props}>
      <Button variant="secondary" aria-label="Copy link">
        Copy
      </Button>
    </Tooltip>
  )
}

describe("Tooltip on the server", () => {
  test("renders only the trigger while closed", () => {
    const out = html(<Copy />)
    expect(out).toMatch(/^<button /)
    expect(out).toContain('data-state="closed"')
    expect(out).not.toContain("Copy link</")
  })

  test("disabled renders the trigger alone, with no tooltip wiring", () => {
    const out = html(<Copy disabled />)
    expect(out).toMatch(/^<button /)
    expect(out).not.toContain("data-state")
  })
})

describe("Tooltip in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    // jsdom has no layout; the floating content only needs this to exist.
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

  const trigger = () => container.querySelector("button")!
  const tooltip = () => document.querySelector('[role="tooltip"]')

  test("focus opens it at once, and the trigger is described by its text", async () => {
    await act(async () => root.render(<Copy />))
    await act(async () => trigger().focus())
    expect(tooltip()?.textContent).toBe("Copy link")
    expect(trigger().getAttribute("aria-describedby")).toBe(tooltip()!.id)
    expect(trigger().getAttribute("aria-label")).toBe("Copy link")
  })

  test("Escape closes it and keeps focus on the trigger", async () => {
    await act(async () => root.render(<Copy />))
    await act(async () => trigger().focus())
    await act(async () => {
      trigger().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    expect(tooltip()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })

  test("the surface carries the spec classes and the side it opened on", async () => {
    await act(async () => root.render(<Copy side="bottom" defaultOpen />))
    const surface = document.querySelector('[data-slot="tooltip"]')!
    for (const c of tooltipContentClassName.split(" ")) expect(surface.classList.contains(c), c).toBe(true)
    expect(surface.getAttribute("data-side")).toBe("bottom")
  })
})

describe("Tooltip matches components/tooltip.spec.json", () => {
  test("every bound token is a class on the surface", () => {
    const classes = new Set(tooltipContentClassName.split(" "))
    const missing = bindingsFor(tooltipSpec, {})
      .filter((b) => !classes.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("the trigger is a focusable element with a name of its own in every example", () => {
    for (const example of tooltipSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const button = out.match(/^<button\b[^>]*>(.*)<\/button>$/)
      expect(button, `${example.title}: the trigger is not a button`).toBeTruthy()
      const named = /aria-label="[^"]+"/.test(button![0]) || button![1].replace(/<[^>]+>/g, "").trim().length > 0
      expect(named, `${example.title}: the trigger has no name without the tooltip`).toBe(true)
    }
  })
})
