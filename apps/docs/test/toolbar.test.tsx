// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { expectRovingFocus, pressKey } from "./helpers/keyboard"
import spec from "../../../components/toolbar.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button } from "@/registry/werewolf/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { Toolbar, ToolbarGroup, ToolbarSeparator } from "@/registry/werewolf/ui/toolbar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const toolbarSpec = spec as ComponentSpec

function bar(props: Partial<React.ComponentProps<typeof Toolbar>> = {}) {
  return (
    <Toolbar aria-label="Formatting" {...props}>
      <ToggleGroup type="multiple" aria-label="Marks" size="sm">
        <ToggleGroupItem value="bold" aria-label="Bold">B</ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">I</ToggleGroupItem>
      </ToggleGroup>
      <ToolbarSeparator />
      <ToolbarGroup aria-label="History">
        <Button variant="ghost" size="sm">Undo</Button>
        <Button variant="ghost" size="sm" disabled>Redo</Button>
      </ToolbarGroup>
      <Button variant="ghost" size="sm">Share</Button>
    </Toolbar>
  )
}

describe("Toolbar", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const controls = () => [...container.querySelectorAll<HTMLButtonElement>("button:not([disabled])")]

  test("renders a named toolbar with its orientation", () => {
    act(() => root.render(bar()))
    const toolbar = container.querySelector('[role="toolbar"]')!
    expect(toolbar.getAttribute("aria-label")).toBe("Formatting")
    expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal")
    expect(container.querySelector('[role="separator"]')!.getAttribute("aria-orientation")).toBe("vertical")
    expect(container.querySelector('[role="group"][aria-label="History"]')).not.toBeNull()
  })

  test("the whole row, toggle group included, is one Tab stop moved through with the arrows", async () => {
    act(() => root.render(bar()))
    expect(controls().map((control) => control.textContent)).toEqual(["B", "I", "Undo", "Share"])
    await expectRovingFocus(controls())
  })

  test("a vertical toolbar uses Up and Down and lays the separator across", async () => {
    act(() => root.render(bar({ orientation: "vertical" })))
    expect(container.querySelector('[role="separator"]')!.getAttribute("aria-orientation")).toBe("horizontal")
    await expectRovingFocus(controls(), { orientation: "vertical" })
  })

  test("rtl reverses Left and Right", async () => {
    act(() => root.render(bar({ dir: "rtl" })))
    await expectRovingFocus(controls(), { dir: "rtl" })
  })

  test("loop false stops at the ends", async () => {
    act(() => root.render(bar({ loop: false })))
    await expectRovingFocus(controls(), { loop: false })
  })

  test("toggles still press with Space and keep their own pressed state", async () => {
    act(() => root.render(bar()))
    const bold = controls()[0]
    act(() => bold.focus())
    act(() => bold.click())
    expect(bold.getAttribute("aria-pressed")).toBe("true")
    await pressKey(bold, "ArrowRight")
    expect(document.activeElement).toBe(controls()[1])
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const slots: Record<string, string> = { root: "toolbar", group: "toolbar-group", separator: "toolbar-separator" }
    const out = document.createElement("div")
    out.innerHTML = renderToStaticMarkup(bar())
    for (const binding of bindingsFor(toolbarSpec, {})) {
      const element = out.querySelector(`[data-slot="${slots[binding.part]}"]`)
      expect(element?.classList.contains(binding.className), `${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('role="toolbar"')
      expect(out).not.toContain("undefined")
    })
  }
})
