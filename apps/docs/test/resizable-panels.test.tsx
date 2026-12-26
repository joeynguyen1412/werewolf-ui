// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { expectKeySteps } from "./helpers/keyboard"
import spec from "../../../components/resizable-panels.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  initialSizes,
  resizePair,
} from "@/registry/werewolf/ui/resizable-panels"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const resizableSpec = spec as ComponentSpec

function group(props: Partial<React.ComponentProps<typeof ResizablePanelGroup>> = {}, withHandle = false) {
  return (
    <ResizablePanelGroup {...props}>
      <ResizablePanel defaultSize={30} minSize={20} maxSize={60}>
        List
      </ResizablePanel>
      <ResizableHandle label="Resize list" withHandle={withHandle} />
      <ResizablePanel minSize={25}>Detail</ResizablePanel>
    </ResizablePanelGroup>
  )
}

describe("size helpers", () => {
  test("initialSizes shares what is left among panels without a size", () => {
    expect(initialSizes([30, undefined])).toEqual([30, 70])
    expect(initialSizes([undefined, undefined, 50])).toEqual([25, 25, 50])
    expect(initialSizes([60, 60]).reduce((a, b) => a + b)).toBeCloseTo(100)
  })
  test("resizePair keeps both panels within their limits", () => {
    const panels = [{ id: "a", minSize: 20, maxSize: 60 }, { id: "b", minSize: 25, maxSize: 90 }]
    expect(resizePair([30, 70], 0, 50, panels)).toEqual([50, 50])
    expect(resizePair([30, 70], 0, 90, panels)).toEqual([60, 40])
    expect(resizePair([30, 70], 0, 5, panels)).toEqual([20, 80])
  })
})

describe("ResizablePanels", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const separator = () => container.querySelector<HTMLElement>('[role="separator"]')!
  const panels = () => [...container.querySelectorAll<HTMLElement>('[data-slot="resizable-panel"]')]
  const key = (k: string) =>
    act(async () => {
      separator().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
    })

  test("a panel added or removed later shares the group again, and keeps what a handle sets after that", async () => {
    const view = (names: string[]) => (
      <ResizablePanelGroup>
        {names.flatMap((name, index) => [
          index > 0 && <ResizableHandle key={`${name}-handle`} label={`Resize before ${name}`} />,
          <ResizablePanel key={name}>{name}</ResizablePanel>,
        ])}
      </ResizablePanelGroup>
    )
    const grow = () => panels().map((panel) => Math.round(Number(panel.style.flexGrow)))
    await act(async () => root.render(view(["a", "b"])))
    await key("ArrowRight")
    expect(grow()).toEqual([55, 45])
    await act(async () => root.render(view(["a", "b", "c"])))
    expect(grow()).toEqual([33, 33, 33])
    await key("ArrowRight")
    expect(grow()).toEqual([38, 28, 33])
    await act(async () => root.render(view(["a", "b"])))
    expect(grow()).toEqual([50, 50])
  })

  test("the handle is a named, focusable separator that controls the panel before it", async () => {
    await act(async () => root.render(group()))
    const handle = separator()
    expect(handle.getAttribute("aria-label")).toBe("Resize list")
    expect(handle.tabIndex).toBe(0)
    expect(handle.getAttribute("aria-orientation")).toBe("vertical")
    expect(handle.getAttribute("aria-controls")).toBe(panels()[0].id)
    expect(handle.getAttribute("aria-valuenow")).toBe("30")
    expect(handle.getAttribute("aria-valuemin")).toBe("20")
    expect(handle.getAttribute("aria-valuemax")).toBe("60")
    expect(panels().map((panel) => panel.style.flexGrow)).toEqual(["30", "70"])
  })

  test("arrow keys, Home and End resize within the limits and report the layout", async () => {
    const layouts: number[][] = []
    await act(async () => root.render(group({ onLayout: (sizes) => layouts.push(sizes) })))
    await key("ArrowRight")
    expect(separator().getAttribute("aria-valuenow")).toBe("35")
    await key("ArrowLeft")
    await key("ArrowLeft")
    expect(separator().getAttribute("aria-valuenow")).toBe("25")
    await key("End")
    expect(separator().getAttribute("aria-valuenow")).toBe("60")
    await key("Home")
    expect(separator().getAttribute("aria-valuenow")).toBe("20")
    expect(layouts.at(-1)).toEqual([20, 80])
    expect(panels().map((panel) => panel.style.flexGrow)).toEqual(["20", "80"])
  })

  test("shared keyboard behaviors: arrows step by keyboardStep, Home and End stop at the limits", async () => {
    await act(async () => root.render(group({ keyboardStep: 10 })))
    await expectKeySteps(separator(), () => separator().getAttribute("aria-valuenow")!, [
      { key: "ArrowRight", expected: "40" },
      { key: "ArrowLeft", expected: "30" },
      { key: "Home", expected: "20" },
      { key: "ArrowLeft", expected: "20" },
      { key: "End", expected: "60" },
      { key: "ArrowRight", expected: "60" },
    ])
  })

  test("a vertical group takes the up and down arrows and a horizontal separator", async () => {
    await act(async () => root.render(group({ orientation: "vertical", keyboardStep: 10 })))
    expect(separator().getAttribute("aria-orientation")).toBe("horizontal")
    await key("ArrowRight")
    expect(separator().getAttribute("aria-valuenow")).toBe("30")
    await key("ArrowDown")
    expect(separator().getAttribute("aria-valuenow")).toBe("40")
  })

  test("a pointer drag resizes by the share of the group it moves", async () => {
    const layouts: number[][] = []
    await act(async () => root.render(group({ onLayout: (sizes) => layouts.push(sizes) })))
    const groupElement = container.querySelector<HTMLElement>('[data-slot="resizable-panel-group"]')!
    groupElement.getBoundingClientRect = () => ({ top: 0, left: 0, right: 400, bottom: 200, width: 400, height: 200, x: 0, y: 0, toJSON() {} })
    const pointer = (type: string, clientX: number) =>
      act(async () => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0 })
        Object.defineProperty(event, "pointerId", { value: 1 })
        separator().dispatchEvent(event)
      })
    await pointer("pointerdown", 120)
    expect(separator().getAttribute("data-dragging")).toBe("true")
    await pointer("pointermove", 160)
    expect(separator().getAttribute("aria-valuenow")).toBe("40")
    await pointer("pointerup", 160)
    expect(separator().hasAttribute("data-dragging")).toBe(false)
    expect(layouts).toEqual([[40, 60]])
  })

  test("withHandle shows a decorative grip", () => {
    const out = document.createElement("div")
    out.innerHTML = renderToStaticMarkup(group({}, true))
    expect(out.querySelector('[data-slot="resizable-grip"]')?.getAttribute("aria-hidden")).toBe("true")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const slots: Record<string, string> = {
      root: "resizable-panel-group",
      panel: "resizable-panel",
      handle: "resizable-handle",
      hitArea: "resizable-handle",
      grip: "resizable-grip",
      icon: "resizable-grip",
    }
    for (const orientation of ["horizontal", "vertical"] as const) {
      const out = document.createElement("div")
      out.innerHTML = renderToStaticMarkup(group({ orientation }, true))
      for (const binding of bindingsFor(resizableSpec, { orientation })) {
        const element = out.querySelector(`[data-slot="${slots[binding.part]}"]`)
        expect(element?.classList.contains(binding.className), `${orientation} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
      }
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('role="separator"')
      expect(out).not.toContain("undefined")
    })
  }
})
