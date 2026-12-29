// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/scroll-area.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { ScrollArea, scrollAreaViewportClassName } from "@/registry/werewolf/ui/scroll-area"

const scrollAreaSpec = spec as ComponentSpec
type Orientation = "vertical" | "horizontal" | "both"
const orientations = scrollAreaSpec.props.orientation.values as Orientation[]

describe("ScrollArea markup", () => {
  test("names the scrolling region and keeps its height on the outer box", () => {
    const out = renderToStaticMarkup(
      <ScrollArea label="Members" className="h-72">
        <p>Member</p>
      </ScrollArea>
    )

    expect(out).toContain('data-slot="scroll-area" class="relative grid min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden h-72"')
    expect(out).toContain('data-slot="scroll-area-viewport" data-orientation="vertical" data-type="auto" role="region" aria-label="Members"')
    expect(out).toContain('tabindex="0"')
    expect(out).toContain("scrollbar-width:thin")
  })

  test.each(orientations)("orientation=%s enables only the requested scroll axes", (orientation) => {
    const out = renderToStaticMarkup(<ScrollArea orientation={orientation}>Content</ScrollArea>)
    const viewport = out.match(/<div data-slot="scroll-area-viewport"[^>]*class="([^"]+)"/)?.[1] ?? ""

    if (orientation === "vertical") {
      expect(viewport).toContain("overflow-y-auto")
      expect(viewport).toContain("overflow-x-hidden")
    } else if (orientation === "horizontal") {
      expect(viewport).toContain("overflow-x-auto")
      expect(viewport).toContain("overflow-y-hidden")
    } else {
      expect(viewport).toContain("overflow-auto")
    }
  })

  test("type=always reserves scrollbar space without changing native scrolling", () => {
    const out = renderToStaticMarkup(<ScrollArea type="always">Content</ScrollArea>)
    expect(out).toContain("[scrollbar-gutter:stable]")
    expect(out).toContain("overflow-y-auto")
  })

  test("className customizes the outer box", () => {
    const out = renderToStaticMarkup(<ScrollArea className="w-1/2">Content</ScrollArea>)
    expect(out).toContain('class="relative grid min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden w-1/2"')
  })

  test("scroll-area.chaining: contains overscroll on the viewport by default", () => {
    const out = renderToStaticMarkup(<ScrollArea label="Notes">Content</ScrollArea>)
    const viewport = out.match(/<div data-slot="scroll-area-viewport"[^>]*class="([^"]+)"/)?.[1] ?? ""
    expect(viewport.split(/\s+/)).toContain("overscroll-contain")
  })
})

describe("ScrollArea in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  afterEach(async () => {
    if (root) await act(async () => root.unmount())
    container?.remove()
    vi.restoreAllMocks()
  })

  test("the viewport leaves the tab order to its focusable children", async () => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)

    await act(async () => root.render(<ScrollArea label="People"><a href="/people">Ada</a></ScrollArea>))

    expect(container.querySelector('[role="region"]')?.getAttribute("tabindex")).toBeNull()
  })

  test("the viewport keeps a tab stop for untabbable children and tracks subtree changes", async () => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)

    await act(async () => root.render(<ScrollArea label="Actions"><button tabIndex={-1}>Action</button></ScrollArea>))
    const viewport = container.querySelector('[role="region"]')
    expect(viewport?.getAttribute("tabindex")).toBe("0")

    await act(async () => {
      root.render(<ScrollArea label="Actions"><button>Action</button></ScrollArea>)
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(viewport?.getAttribute("tabindex")).toBeNull()

    await act(async () => {
      root.render(<ScrollArea label="Actions">No actions</ScrollArea>)
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(viewport?.getAttribute("tabindex")).toBe("0")
  })

  test("the viewport updates when a media query changes a child's visibility", async () => {
    let childIsHidden = false
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) => ({
      display: (element as HTMLElement).classList?.contains("responsive-child") && childIsHidden ? "none" : "block",
      visibility: "visible",
    }) as CSSStyleDeclaration)

    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => root.render(<ScrollArea label="Links"><a className="responsive-child" href="/details">Details</a></ScrollArea>))

    const viewport = container.querySelector('[role="region"]')
    expect(viewport?.getAttribute("tabindex")).toBeNull()

    await act(async () => {
      childIsHidden = true
      window.dispatchEvent(new Event("resize"))
    })
    expect(viewport?.getAttribute("tabindex")).toBe("0")
  })

  test("an empty viewport is keyboard focusable and named", async () => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)

    await act(async () => root.render(<ScrollArea label="Recent activity">No activity</ScrollArea>))

    const viewport = container.querySelector('[role="region"]')
    expect(viewport?.getAttribute("tabindex")).toBe("0")
    expect(viewport?.getAttribute("aria-label")).toBe("Recent activity")
  })
})

describe("ScrollArea matches components/scroll-area.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const byPart: Record<string, Set<string>> = {
      viewport: new Set(scrollAreaViewportClassName.split(/\s+/)),
    }
    const missing = bindingsFor(scrollAreaSpec, {})
      .filter((binding) => !byPart[binding.part]?.has(binding.className))
      .map((binding) => `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`)

    expect(missing).toEqual([])
  })
})
