// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test } from "vitest"

import spec from "../../../components/list.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { List, ListItem } from "@/registry/werewolf/ui/list"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const listSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const roots: { root: Root; container: HTMLDivElement }[] = []

function mount(node: React.ReactNode) {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  act(() => root.render(node))
  return container
}

afterEach(() => {
  for (const { root, container } of roots.splice(0)) {
    act(() => root.unmount())
    container.remove()
  }
})

describe("List", () => {
  test("renders a named ul with an li for every row", () => {
    const out = html(
      <List label="Customers">
        <ListItem title="Acme Inc" />
        <ListItem title="Globex" />
      </List>
    )
    expect(out).toMatch(/^<ul[^>]*aria-label="Customers"/)
    expect(out.match(/<li[ >]/g)).toHaveLength(2)
  })

  test("grouped puts one Separator between rows; cards puts a Card box on every row", () => {
    const rows = [<ListItem key="a" title="A" />, <ListItem key="b" title="B" />, <ListItem key="c" title="C" />]
    const grouped = html(<List label="x">{rows}</List>)
    expect(grouped.match(/data-slot="separator"/g)).toHaveLength(2)
    expect(grouped).toContain("bg-background-surface")
    const cards = html(<List variant="cards" label="x">{rows}</List>)
    expect(cards).not.toContain('data-slot="separator"')
    expect(cards).toContain("gap-sm")
    expect(cards.match(/rounded-container/g)).toHaveLength(3)
  })

  test("inside a Sheet or Dialog the box takes a light border and keeps its shadow", () => {
    for (const variant of ["grouped", "cards"] as const) {
      const out = html(
        <List variant={variant} label="x">
          <ListItem title="A" />
        </List>
      )
      for (const layer of ["sheet-content", "dialog-content", "alert-dialog-content"]) {
        expect(out).toContain(`in-data-[slot=${layer}]:border-border`)
        expect(out).not.toContain(`in-data-[slot=${layer}]:shadow-none`)
      }
      expect(out).toContain("shadow-panel")
    }
  })

  test("a swipe row and its actions draw the focus ring inside, where the clip cannot cut it", () => {
    const out = html(
      <List label="x">
        <ListItem title="A" onPress={() => {}} trailingActions={[{ label: "Delete", onPress: () => {} }]} />
      </List>
    )
    const inward = "in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)"
    expect(out.split(inward)).toHaveLength(3)
    expect(out).toContain("relative rounded-[inherit] bg-background-surface")
  })

  test("a grouped row draws the focus ring inside and rounded, where the next row cannot paint over it", () => {
    const out = html(
      <List label="x">
        <ListItem title="A" onPress={() => {}} />
      </List>
    )
    expect(out).toContain("in-data-[variant=grouped]:focus-visible:-outline-offset-(--outline-width-focus-ring)")
    expect(out).toContain("in-data-[variant=grouped]:focus-visible:rounded-[calc(var(--radius-container)-1px)]")
  })

  test("href renders a link, onPress a button, neither a plain row", () => {
    const out = html(
      <List label="x">
        <ListItem title="Link" href="#a" />
        <ListItem title="Button" onPress={() => {}} />
        <ListItem title="Plain" />
      </List>
    )
    expect(out).toMatch(/<a[^>]*href="#a"/)
    expect(out.match(/<button/g)).toHaveLength(1)
    expect(out.match(/<a /g)).toHaveLength(1)
  })

  test("onPress fires and a disabled row does not press", () => {
    let pressed = 0
    const container = mount(
      <List label="x">
        <ListItem title="Go" onPress={() => pressed++} />
        <ListItem title="Off" disabled onPress={() => pressed++} />
      </List>
    )
    const buttons = container.querySelectorAll("button")
    act(() => buttons[0].click())
    expect(pressed).toBe(1)
    expect(buttons[1].disabled).toBe(true)
  })

  test("a disabled link row has no href and says it is disabled", () => {
    const out = html(
      <List label="x">
        <ListItem title="Off" href="#a" disabled />
      </List>
    )
    expect(out).not.toContain("href=")
    expect(out).toContain('aria-disabled="true"')
  })

  test("selectionMode renders a checkbox per item named by its title", () => {
    const container = mount(
      <List selectionMode label="Customers">
        <ListItem title="Acme Inc" />
        <ListItem title="Globex" selected />
      </List>
    )
    const boxes = container.querySelectorAll('[role="checkbox"]')
    expect(boxes).toHaveLength(2)
    const names = [...boxes].map((box) => document.getElementById(box.getAttribute("aria-labelledby")!)?.textContent)
    expect(names).toEqual(["Acme Inc", "Globex"])
    expect(boxes[0].getAttribute("aria-checked")).toBe("false")
    expect(boxes[1].getAttribute("aria-checked")).toBe("true")
  })

  test("a press on the row or the checkbox toggles once", () => {
    const changes: boolean[] = []
    const container = mount(
      <List selectionMode label="x">
        <ListItem title="Acme" onSelectedChange={(value) => changes.push(value)} />
      </List>
    )
    act(() => container.querySelector<HTMLElement>('[data-slot="list-item"]')!.click())
    act(() => container.querySelector<HTMLElement>('[role="checkbox"]')!.click())
    expect(changes).toEqual([true, true])
  })

  test("outside selection mode selected marks the current row", () => {
    const out = html(
      <List label="x">
        <ListItem title="Here" href="#a" selected />
      </List>
    )
    expect(out).toContain('aria-current="true"')
    expect(out).toContain('data-selected=""')
  })

  test("chevron shows only when asked, supporting and trailing render in order", () => {
    const out = html(
      <List label="x">
        <ListItem title="T" supporting="S" trailing="R" chevron />
        <ListItem title="No chevron" />
      </List>
    )
    expect(out.match(/tabler-icon-chevron-right/g)).toHaveLength(1)
    expect(out.indexOf(">T<")).toBeLessThan(out.indexOf(">S<"))
    expect(out.indexOf(">S<")).toBeLessThan(out.indexOf(">R<"))
  })

  test("swipe actions are supported on web, iOS, and Android and render action triggers", () => {
    for (const name of ["leadingActions", "trailingActions"]) {
      expect(listSpec.props[name].platforms).toEqual(["web", "ios", "android"])
    }
    let deleted = 0
    const container = mount(
      <List label="x">
        <ListItem title="Acme" trailingActions={[{ label: "Delete", tone: "danger", onPress: () => deleted++ }]} />
      </List>
    )
    const actionBtn = container.querySelector<HTMLButtonElement>('[data-slot="list-trailing-actions"] button')
    const fg = container.querySelector<HTMLDivElement>('[data-slot="list-swipe-foreground"]')!
    expect(actionBtn).not.toBeNull()
    expect(actionBtn?.textContent).toBe("Delete")

    // Keyboard focus reveals the hidden trailing action and blur collapses it.
    act(() => actionBtn!.focus())
    expect(fg.style.transform).toContain("translate3d(-")
    act(() => actionBtn!.blur())
    expect(fg.style.transform).toBe("")

    // Dragging right on a trailing-only row does not capture the pointer (preserves left-edge swipe-back).
    let captured = false
    fg.setPointerCapture = () => {
      captured = true
    }
    const ptr = (type: string, clientX: number) =>
      new Event(type, { bubbles: true }) as unknown as PointerEvent
    const down = Object.assign(ptr("pointerdown", 10), { pointerId: 1, button: 0, isPrimary: true, clientX: 10, clientY: 20 })
    const move = Object.assign(ptr("pointermove", 50), { pointerId: 1, button: 0, isPrimary: true, clientX: 50, clientY: 20 })
    act(() => {
      fg.dispatchEvent(down)
      fg.dispatchEvent(move)
    })
    expect(captured).toBe(false)
    expect(fg.style.transform).toBe("")

    act(() => actionBtn!.click())
    expect(deleted).toBe(1)
  })

  test("a row has a minimum height from the touch target and never a fixed one", () => {
    const out = html(
      <List label="x">
        <ListItem title="T" />
      </List>
    )
    expect(out).toContain("min-h-(--size-target-min)")
    expect(out).not.toMatch(/ h-(element|\d)/)
  })

  test("every token binding of the spec appears as a class", () => {
    const source = (variant: string, selectionMode = false) =>
      html(
        <List label="x" variant={variant as "grouped" | "cards"} selectionMode={selectionMode}>
          <ListItem title="T" supporting="S" trailing="R" leading="L" chevron href="#a" selected disabled />
          <ListItem title="T2" href="#b" />
        </List>
      )
    const interactive = html(
      <List label="x">
        <ListItem title="T" href="#b" />
      </List>
    )
    const all = `${source("grouped")} ${source("cards")} ${interactive}`
    // Compiled class lists of the module are searched as text, like the other component tests.
    const classes = new Set(all.match(/class="([^"]*)"/g)?.flatMap((m) => m.slice(7, -1).split(/\s+/)))
    const alias = (binding: { className: string; part: string; state?: string }) => {
      if (binding.part === "chevron") return binding.className.replace("[&_svg]:", "")
      return binding.className
    }
    for (const variant of ["grouped", "cards"]) {
      const missing = bindingsFor(listSpec, { variant })
        // The chevron is a Tabler icon sized by its size attribute (16px, DESIGN.md 9.1).
        .filter((binding) => !(binding.part === "chevron" && /^(width|height)$/.test(binding.property)))
        .map(alias)
        .filter((name) => !classes.has(name) && !all.includes(name))
      expect(missing).toEqual([])
    }
  })
})
