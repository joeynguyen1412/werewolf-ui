// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/hover-card.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { HoverCard, HoverCardContent, HoverCardTrigger, hoverCardContentClassName } from "@/registry/werewolf/ui/hover-card"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const hoverCardSpec = spec as ComponentSpec

function Example({
  openDelay = 100,
  closeDelay = 50,
}: {
  openDelay?: number
  closeDelay?: number
}) {
  return (
    <HoverCard openDelay={openDelay} closeDelay={closeDelay}>
      <HoverCardTrigger asChild>
        <a href="/people/ada">Ada</a>
      </HoverCardTrigger>
      <HoverCardContent>
        <p>Mathematician</p>
      </HoverCardContent>
    </HoverCard>
  )
}

function dispatchPointer(target: Element, type: string, pointerType = "mouse") {
  const event = new Event(type, { bubbles: true })
  Object.defineProperty(event, "pointerType", { value: pointerType })
  target.dispatchEvent(event)
}

describe("HoverCard on the server", () => {
  test("renders the link while the supplementary card stays closed", () => {
    const out = renderToStaticMarkup(<Example />)
    expect(out).toContain('<a href="/people/ada" data-slot="hover-card-trigger">Ada</a>')
    expect(out).not.toContain("Mathematician")
    expect(out).not.toContain('role="dialog"')
  })
})

describe("HoverCard in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  beforeEach(() => {
    vi.useFakeTimers()
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.useRealTimers()
  })

  const trigger = () => container.querySelector("a")!
  const content = () => document.querySelector('[data-slot="hover-card-content"]')
  const advance = async (milliseconds: number) => {
    await act(async () => {
      vi.advanceTimersByTime(milliseconds)
      await Promise.resolve()
    })
  }

  test("mouse hover waits for openDelay", async () => {
    await act(async () => root.render(<Example />))
    dispatchPointer(trigger(), "pointerover")
    await advance(99)
    expect(content()).toBeNull()

    await advance(1)
    expect(content()?.getAttribute("role")).toBe("none")
    expect(content()?.textContent).toBe("Mathematician")
  })

  test("the card stays open while the pointer moves from the link into it", async () => {
    await act(async () => root.render(<Example />))
    dispatchPointer(trigger(), "pointerover")
    await advance(100)
    dispatchPointer(trigger(), "pointerout")
    await advance(30)
    dispatchPointer(content()!, "pointerover")
    await advance(80)
    expect(content()).not.toBeNull()

    dispatchPointer(content()!, "pointerout")
    await advance(50)
    expect(content()).toBeNull()
  })

  test("keyboard focus opens the card and Escape returns focus to its link", async () => {
    await act(async () => root.render(<Example />))
    await act(async () => trigger().focus())
    await advance(100)

    const preview = content()!
    await act(async () => preview.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))
    expect(content()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })

  test("a touch focus follows the link without opening the card", async () => {
    await act(async () => root.render(<Example />))
    dispatchPointer(trigger(), "pointerdown", "touch")
    await act(async () => trigger().focus())
    await advance(200)
    expect(content()).toBeNull()
  })

  test("controlled state reports hover changes without opening on its own", async () => {
    const onOpenChange = vi.fn()
    await act(async () =>
      root.render(
        <HoverCard open={false} onOpenChange={onOpenChange} openDelay={10}>
          <HoverCardTrigger asChild><a href="/people/ada">Ada</a></HoverCardTrigger>
          <HoverCardContent>Mathematician</HoverCardContent>
        </HoverCard>
      )
    )
    dispatchPointer(trigger(), "pointerover")
    await advance(10)

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(content()).toBeNull()
  })
})

describe("HoverCard matches components/hover-card.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const byPart: Record<string, Set<string>> = {
      content: new Set(hoverCardContentClassName.split(/\s+/)),
    }
    const missing = bindingsFor(hoverCardSpec, {})
      .filter((binding) => !byPart[binding.part]?.has(binding.className))
      .map((binding) => `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`)

    expect(missing).toEqual([])
  })

  test("every example renders from the component scope", () => {
    for (const example of hoverCardSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      expect(out, example.title).toContain('data-slot="hover-card-trigger"')
    }
  })
})
