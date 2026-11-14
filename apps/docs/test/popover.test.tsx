// @vitest-environment jsdom
// Markup and token bindings, then opening and closing in jsdom.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import { expectEscapeRestoresFocus } from "./helpers/keyboard"
import spec from "../../../components/popover.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button } from "@/registry/werewolf/ui/button"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger, popoverContentClassName } from "@/registry/werewolf/ui/popover"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const popoverSpec = spec as ComponentSpec
// The primitive moves focus back to the trigger on the next task.
const tick = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

function Share(props: Partial<React.ComponentProps<typeof Popover>>) {
  return (
    <Popover {...props}>
      <PopoverTrigger asChild>
        <Button variant="secondary">Share</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Share this project">
        <input aria-label="Link" defaultValue="https://example.com/p/42" />
        <PopoverClose asChild>
          <Button>Done</Button>
        </PopoverClose>
      </PopoverContent>
    </Popover>
  )
}

describe("Popover on the server", () => {
  test("renders only the trigger while closed, wired to a dialog", () => {
    const out = renderToStaticMarkup(<Share />)
    expect(out).toMatch(/^<button /)
    expect(out).toContain('aria-haspopup="dialog"')
    expect(out).toContain('aria-expanded="false"')
    expect(out).not.toContain("Done")
  })
})

describe("Popover in the browser", () => {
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
  const panel = () => document.querySelector('[data-slot="popover-content"]')

  test("the trigger opens a named dialog on the raised surface, below it by default", async () => {
    await act(async () => root.render(<Share />))
    await act(async () => trigger().click())
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    expect(panel()!.getAttribute("role")).toBe("dialog")
    expect(panel()!.getAttribute("aria-label")).toBe("Share this project")
    expect(panel()!.getAttribute("data-side")).toBe("bottom")
    for (const c of popoverContentClassName.split(" ")) expect(panel()!.classList.contains(c), c).toBe(true)
  })

  test("Escape closes it and returns focus to the trigger", async () => {
    await act(async () => root.render(<Share />))
    await act(async () => trigger().click())
    await act(async () => {
      panel()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    await tick()
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })

  test("shared keyboard behaviors: Escape closes the layer and focus returns to the trigger", async () => {
    await act(async () => root.render(<Share />))
    await expectEscapeRestoresFocus(trigger(), () => trigger().click(), () => panel())
  })

  test("PopoverClose closes it", async () => {
    const changes: boolean[] = []
    await act(async () => root.render(<Share onOpenChange={(o) => changes.push(o)} />))
    await act(async () => trigger().click())
    const done = [...document.querySelectorAll("button")].find((b) => b.textContent === "Done")!
    await act(async () => done.click())
    expect(panel()).toBeNull()
    expect(changes).toEqual([true, false])
  })
})

describe("Popover matches components/popover.spec.json", () => {
  test("every bound token is a class on the panel", () => {
    const classes = new Set(popoverContentClassName.split(" "))
    const missing = bindingsFor(popoverSpec, {})
      .filter((b) => !classes.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("the defaults in the spec are the component's", () => {
    expect(popoverSpec.props.side.default).toBe("bottom")
    expect(popoverSpec.props.align.default).toBe("center")
    expect(popoverSpec.props.sideOffset.default).toBe(4)
    expect(popoverSpec.props.modal.default).toBe(false)
  })

  test("every example opens from a named button", () => {
    for (const example of popoverSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const button = out.match(/^<button\b[^>]*>(.*)<\/button>$/)
      expect(button, `${example.title}: the trigger is not a button`).toBeTruthy()
      const named = /aria-label="[^"]+"/.test(button![0]) || button![1].replace(/<[^>]+>/g, "").trim().length > 0
      expect(named, example.title).toBe(true)
    }
  })
})
