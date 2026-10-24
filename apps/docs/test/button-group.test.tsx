// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/button-group.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button } from "@/registry/werewolf/ui/button"
import { ButtonGroup, ButtonGroupSeparator, buttonGroupSeparatorClassName, buttonGroupVariants } from "@/registry/werewolf/ui/button-group"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const groupSpec = spec as ComponentSpec

const classesOf = (html: string, slot: string) =>
  new Set(html.match(new RegExp(`data-slot="${slot}"[^>]*class="([^"]*)"`))?.[1].replaceAll("&amp;", "&").replaceAll("&gt;", ">").split(/\s+/) ?? [])

describe("ButtonGroup markup", () => {
  test("is a named group", () => {
    const labelled = renderToStaticMarkup(<ButtonGroup aria-label="Clipboard"><Button>Copy</Button></ButtonGroup>)
    expect(labelled).toContain('role="group"')
    expect(labelled).toContain('aria-label="Clipboard"')
    expect(labelled).toContain('data-slot="button-group"')
    const byHeading = renderToStaticMarkup(<ButtonGroup aria-labelledby="clipboard-heading"><Button>Copy</Button></ButtonGroup>)
    expect(byHeading).toContain('aria-labelledby="clipboard-heading"')
  })

  test("gives its Buttons the roomy lg size and secondary variant by default", () => {
    const out = renderToStaticMarkup(<ButtonGroup aria-label="Clipboard"><Button>Copy</Button><Button>Paste</Button></ButtonGroup>)
    expect(out.match(/data-slot="button" data-variant="secondary" data-size="lg"/g)).toHaveLength(2)
    expect(out).toContain('data-size="lg"')
    expect(out).toContain("h-element-lg")
  })

  test("group size and variant are defaults: a Button that sets its own keeps it", () => {
    const out = renderToStaticMarkup(
      <ButtonGroup aria-label="Publish" size="xl" variant="solid">
        <Button>Publish</Button>
        <Button size="sm" variant="ghost">Later</Button>
      </ButtonGroup>
    )
    expect(out).toMatch(/data-slot="button" data-variant="solid" data-size="xl"/)
    expect(out).toMatch(/data-slot="button" data-variant="ghost" data-size="sm"/)
  })

  test("leaves non-Button children alone", () => {
    const out = renderToStaticMarkup(
      <ButtonGroup aria-label="Actions" size="sm">
        <span data-testid="wrapper"><Button>Wrapped</Button></span>
        {null}
        {false}
        text
      </ButtonGroup>
    )
    // The wrapped Button keeps the Button default (md); the span gets no size attribute.
    expect(out).toMatch(/<span data-testid="wrapper"><button[^>]*data-size="md"/)
    expect(out).not.toMatch(/<span[^>]*size=/)
    expect(out).toContain("text")
  })

  test("attached joins the Buttons: inner corners square, borders collapse, focused Button rises", () => {
    const row = buttonGroupVariants({ orientation: "horizontal", attached: true })
    for (const c of ["isolate", "[&>*:focus-visible]:z-sticky", "[&>*:not(:first-child)]:rounded-s-none", "[&>*:not(:last-child)]:rounded-e-none", "[&>*:not(:last-child)]:border-e-0"]) {
      expect(row).toContain(c)
    }
    const column = buttonGroupVariants({ orientation: "vertical", attached: true })
    for (const c of ["flex-col", "[&>*:not(:first-child)]:rounded-t-none", "[&>*:not(:last-child)]:rounded-b-none", "[&>*:not(:last-child)]:border-b-0"]) {
      expect(column).toContain(c)
    }
    expect(column).not.toContain("rounded-s-none")
  })

  test("not attached keeps every corner and spaces the Buttons with spacing-sm", () => {
    const out = renderToStaticMarkup(<ButtonGroup aria-label="Pages" attached={false}><Button>Previous</Button><Button>Next</Button></ButtonGroup>)
    const root = classesOf(out, "button-group")
    expect(root.has("gap-sm")).toBe(true)
    expect([...root].some((c) => c.includes("rounded"))).toBe(false)
    expect(out).not.toContain("data-attached")
  })

  test("orientation and fullWidth reach the root", () => {
    const out = renderToStaticMarkup(<ButtonGroup aria-label="Zoom" orientation="vertical" fullWidth><Button>In</Button></ButtonGroup>)
    expect(out).toContain('data-orientation="vertical"')
    const root = classesOf(out, "button-group")
    expect(root.has("w-full")).toBe(true)
    expect(root.has("w-fit")).toBe(false)
    const row = classesOf(renderToStaticMarkup(<ButtonGroup aria-label="Share" fullWidth><Button>Copy</Button></ButtonGroup>), "button-group")
    expect(row.has("[&>[data-slot=button]]:flex-1")).toBe(true)
  })

  test("the separator is decorative and follows the group orientation", () => {
    const out = renderToStaticMarkup(<ButtonGroup aria-label="Publish" variant="solid"><Button>Publish</Button><ButtonGroupSeparator /><Button iconOnly aria-label="More">+</Button></ButtonGroup>)
    expect(out).toMatch(/data-slot="button-group-separator" role="none" aria-hidden="true"/)
    const separator = classesOf(out, "button-group-separator")
    expect(separator.has("border-s")).toBe(true)
    expect(separator.has("group-data-[orientation=vertical]/buttongroup:border-t")).toBe(true)
    expect(separator.has("group-data-[orientation=vertical]/buttongroup:border-s-0")).toBe(true)
  })

  test("styles match the spec token bindings, and no token class is left out of the spec", () => {
    // attached={false} adds gap-sm, which the attached prop describes: the spec schema binds enum props only.
    const rootClasses = new Set(buttonGroupVariants({}).split(/\s+/))
    const separatorClasses = new Set(buttonGroupSeparatorClassName.split(/\s+/))
    const bindings = bindingsFor(groupSpec, {})
    const missing = bindings.filter((b) => !(b.part === "separator" ? separatorClasses : rootClasses).has(b.className))
    expect(missing).toEqual([])
    const bound = new Set(bindings.map((b) => b.className))
    const tokenUtility = /^(?:bg-|text-|border-(?:border|s$)|font-|(?:p|px|py|gap)-(?:xs|sm|md|lg|xl)|h-element|shadow-|duration-|ease-)/
    const undocumented = [...rootClasses, ...separatorClasses].filter((c) => tokenUtility.test(c.split(":").at(-1) ?? "") && !bound.has(c))
    expect(undocumented).toEqual([])
  })
})

describe("ButtonGroup interaction", () => {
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

  test("every Button keeps its own tab stop, click handler and disabled state", () => {
    const pressed: string[] = []
    act(() =>
      root.render(
        <ButtonGroup aria-label="Clipboard">
          <Button onClick={() => pressed.push("copy")}>Copy</Button>
          <Button onClick={() => pressed.push("paste")} disabled>Paste</Button>
          <Button onClick={() => pressed.push("cut")}>Cut</Button>
        </ButtonGroup>
      )
    )
    const buttons = [...container.querySelectorAll("button")]
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, 0, 0])
    expect(buttons.every((b) => b.type === "button")).toBe(true)
    act(() => buttons.forEach((b) => b.click()))
    expect(pressed).toEqual(["copy", "cut"])
    expect(buttons[1].disabled).toBe(true)
  })

  test("a loading Button inside the group still ignores presses", () => {
    const pressed: string[] = []
    act(() =>
      root.render(
        <ButtonGroup aria-label="Save">
          <Button loading onClick={() => pressed.push("save")}>Save</Button>
        </ButtonGroup>
      )
    )
    const button = container.querySelector("button")!
    expect(button.getAttribute("aria-busy")).toBe("true")
    act(() => button.click())
    expect(pressed).toEqual([])
  })
})
