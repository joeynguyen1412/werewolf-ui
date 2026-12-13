// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/context-menu.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  contextMenuContentClassName,
  contextMenuTriggerClassName,
} from "@/registry/werewolf/ui/context-menu"
import {
  dropdownMenuIndicatorClassName,
  dropdownMenuItemClassName,
  dropdownMenuItemDestructiveClassName,
  dropdownMenuLabelClassName,
  dropdownMenuSeparatorClassName,
  dropdownMenuShortcutClassName,
  dropdownMenuSubTriggerClassName,
} from "@/registry/werewolf/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableRow, tableRowClassName } from "@/registry/werewolf/ui/table"
import tableSpec from "../../../components/table.spec.json"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const contextMenuSpec = spec as ComponentSpec

function Example({ children = <ContextMenuItem>Rename</ContextMenuItem> }: { children?: React.ReactNode }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div aria-label="report.pdf">report.pdf</div>
      </ContextMenuTrigger>
      <ContextMenuContent>{children}</ContextMenuContent>
    </ContextMenu>
  )
}

function dispatchPointer(target: Element, type: string, values: Record<string, unknown> = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value })
  target.dispatchEvent(event)
  return event
}

describe("ContextMenu markup", () => {
  test("renders a keyboard-focusable trigger and keeps the menu closed", () => {
    const out = renderToStaticMarkup(<Example />)
    expect(out).toContain('data-slot="context-menu-trigger"')
    expect(out).toContain('aria-haspopup="menu"')
    expect(out).toContain('tabindex="0"')
    expect(out).not.toContain("Rename")
  })

  test("every example renders from the component scope", () => {
    for (const example of contextMenuSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out, example.title).toContain('data-slot="context-menu-trigger"')
      expect(out, example.title).not.toContain('role="group"')
      expect(out, example.title).not.toContain("Rename")
      expect(out, example.title).not.toContain("Delete")
    }
  })
})

describe("ContextMenu in the browser", () => {
  let container: HTMLDivElement
  let root: Root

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

  const trigger = () => container.querySelector('[data-slot="context-menu-trigger"]')!
  const content = () => document.querySelector('[data-slot="context-menu-content"]')

  test("right click opens at the pointer and prevents the browser menu", async () => {
    await act(async () => root.render(<Example />))
    let event!: Event
    await act(async () => {
      event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 72, clientY: 118 })
      trigger().dispatchEvent(event)
    })

    expect(event.defaultPrevented).toBe(true)
    expect(content()?.textContent).toBe("Rename")
    expect(document.querySelector('[data-slot="context-menu-anchor"]')?.getAttribute("style")).toContain("left: 72px")
  })

  test.each(["F10", "ContextMenu"])("%s opens from the focused trigger", async (key) => {
    await act(async () => root.render(<Example />))
    await act(async () => {
      const event = new KeyboardEvent("keydown", { key, shiftKey: key === "F10", bubbles: true, cancelable: true })
      trigger().dispatchEvent(event)
    })
    expect(content()?.textContent).toBe("Rename")
  })

  test("does not replace a native context menu on a link or text field", async () => {
    const onOpenChange = vi.fn()
    await act(async () =>
      root.render(
        <ContextMenu onOpenChange={onOpenChange}>
          <ContextMenuTrigger asChild><div><a href="/report">report</a><input aria-label="Search" /></div></ContextMenuTrigger>
          <ContextMenuContent><ContextMenuItem>Rename</ContextMenuItem></ContextMenuContent>
        </ContextMenu>
      )
    )
    const linkEvent = dispatchPointer(container.querySelector("a")!, "contextmenu", { clientX: 4, clientY: 5 })
    const inputEvent = dispatchPointer(container.querySelector("input")!, "contextmenu", { clientX: 6, clientY: 7 })

    expect(linkEvent.defaultPrevented).toBe(false)
    expect(inputEvent.defaultPrevented).toBe(false)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(content()).toBeNull()
  })

  test("touch long press opens at the touch point after the configured delay", async () => {
    await act(async () => root.render(<Example />))
    dispatchPointer(trigger(), "pointerdown", { pointerType: "touch", clientX: 44, clientY: 80, pointerId: 1 })
    await act(async () => vi.advanceTimersByTime(499))
    expect(content()).toBeNull()
    await act(async () => vi.advanceTimersByTime(1))
    expect(content()?.textContent).toBe("Rename")
    expect(document.querySelector('[data-slot="context-menu-anchor"]')?.getAttribute("style")).toContain("top: 80px")
  })

  test("suppresses the native contextmenu that follows a successful touch long press", async () => {
    const onOpenChange = vi.fn()
    await act(async () =>
      root.render(
        <ContextMenu onOpenChange={onOpenChange}>
          <ContextMenuTrigger asChild><div aria-label="report.pdf">report.pdf</div></ContextMenuTrigger>
          <ContextMenuContent><ContextMenuItem>Rename</ContextMenuItem></ContextMenuContent>
        </ContextMenu>
      )
    )
    dispatchPointer(trigger(), "pointerdown", { pointerType: "touch", clientX: 40, clientY: 60, pointerId: 1 })
    await act(async () => vi.advanceTimersByTime(500))
    const nativeEvent = dispatchPointer(trigger(), "contextmenu", { clientX: 40, clientY: 60 })

    expect(nativeEvent.defaultPrevented).toBe(true)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(content()?.textContent).toBe("Rename")
  })

  test("movement and pointer release cancel a pending long press", async () => {
    await act(async () => root.render(<Example />))
    dispatchPointer(trigger(), "pointerdown", { pointerType: "touch", clientX: 10, clientY: 10, pointerId: 1 })
    dispatchPointer(trigger(), "pointermove", { pointerType: "touch", clientX: 20, clientY: 10, pointerId: 1 })
    await act(async () => vi.advanceTimersByTime(600))
    expect(content()).toBeNull()

    dispatchPointer(trigger(), "pointerdown", { pointerType: "touch", clientX: 10, clientY: 10, pointerId: 1 })
    dispatchPointer(trigger(), "pointerup", { pointerType: "touch", clientX: 10, clientY: 10, pointerId: 1 })
    await act(async () => vi.advanceTimersByTime(600))
    expect(content()).toBeNull()
  })

  test("an open menu hides the rest of the page and locks scroll, then restores both", async () => {
    const html = document.documentElement
    const body = document.body
    const inner = vi.spyOn(window, "innerWidth", "get").mockReturnValue(1024)
    const previous = Object.getOwnPropertyDescriptor(html, "clientWidth")
    Object.defineProperty(html, "clientWidth", { configurable: true, get: () => 1008 })
    try {
      await act(async () => root.render(<Example />))
      expect(container.hasAttribute("inert") || container.getAttribute("aria-hidden") === "true").toBe(false)
      expect(html.style.overflow).toBe("")
      expect(body.style.overflow).toBe("")
      await act(async () => {
        trigger().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60 }))
      })
      expect(content()?.textContent).toBe("Rename")
      expect(container.hasAttribute("inert") || container.getAttribute("aria-hidden") === "true").toBe(true)
      expect(html.style.overflow).toBe("hidden")
      expect(body.style.overflow).toBe("")
      expect(body.style.paddingRight).toBe("16px")
      await act(async () => {
        content()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
      })
      expect(content()).toBeNull()
      expect(container.hasAttribute("inert")).toBe(false)
      expect(container.getAttribute("aria-hidden")).toBe(null)
      expect(html.style.overflow).toBe("")
      expect(body.style.overflow).toBe("")
      expect(body.style.paddingRight).toBe("")
    } finally {
      inner.mockRestore()
      if (previous) Object.defineProperty(html, "clientWidth", previous)
      else Reflect.deleteProperty(html, "clientWidth")
      body.style.overflow = ""
      body.style.paddingRight = ""
      html.style.overflow = ""
    }
  })
})

describe("ContextMenu matches components/context-menu.spec.json", () => {
  test("every bound token is present on its part", () => {
    const byPart: Record<string, Set<string>> = {
      content: new Set(contextMenuContentClassName.split(/\s+/)),
      trigger: new Set(contextMenuTriggerClassName.split(/\s+/)),
      root: new Set(`${dropdownMenuItemClassName} ${dropdownMenuItemDestructiveClassName}`.split(/\s+/)),
      icon: new Set(dropdownMenuItemClassName.split(/\s+/)),
      destructive: new Set(dropdownMenuItemDestructiveClassName.split(/\s+/)),
      destructiveIcon: new Set(dropdownMenuItemDestructiveClassName.split(/\s+/)),
      indicator: new Set(dropdownMenuIndicatorClassName.split(/\s+/)),
      groupLabel: new Set(dropdownMenuLabelClassName.split(/\s+/)),
      separator: new Set(dropdownMenuSeparatorClassName.split(/\s+/)),
      shortcut: new Set(dropdownMenuShortcutClassName.split(/\s+/)),
      subTrigger: new Set(dropdownMenuSubTriggerClassName.split(/\s+/)),
      subIcon: new Set(dropdownMenuSubTriggerClassName.split(/\s+/)),
    }
    const missing = bindingsFor(contextMenuSpec, {})
      .filter((binding) => !byPart[binding.part]?.has(binding.className))
      .map((binding) => `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`)

    expect(missing).toEqual([])
  })
})

describe("ContextMenu on a table row", () => {
  function FileTable() {
    return (
      <Table aria-label="Files">
        <TableBody>
          <ContextMenu>
            <ContextMenuTrigger asChild aria-label="Actions for report.pdf">
              <TableRow>
                <TableCell>report.pdf</TableCell>
              </TableRow>
            </ContextMenuTrigger>
            <ContextMenuContent aria-label="Actions for report.pdf">
              <ContextMenuItem>Rename</ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        </TableBody>
      </Table>
    )
  }

  test("the server markup puts only rows in the body, so the HTML parser leaves the table as written", () => {
    const out = renderToStaticMarkup(<FileTable />)
    const body = out.slice(out.indexOf("<tbody"), out.indexOf("</tbody>"))
    expect(body).not.toContain("<span")
    expect(body).toContain('<tr data-slot="context-menu-trigger"')
    expect(body).toContain('aria-expanded="false"')
  })

  test("the Table example with row actions renders rows only, each one a trigger", () => {
    const example = (tableSpec as ComponentSpec).examples.find((entry) => entry.title === "Row actions on right click")!
    const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
    const body = out.slice(out.indexOf("<tbody"), out.indexOf("</tbody>"))
    expect(body).not.toContain("<span")
    expect(body.match(/data-slot="context-menu-trigger"/g)).toHaveLength(3)
    expect(out).not.toContain("Rename")
  })

  describe("in the browser", () => {
    let container: HTMLDivElement
    let root: Root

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

    const row = () => container.querySelector("tr")!
    const content = () => document.querySelector('[data-slot="context-menu-content"]')

    test("the anchor lives in document.body, never inside the table", async () => {
      await act(async () => root.render(<FileTable />))
      const anchor = document.querySelector('[data-slot="context-menu-anchor"]')
      expect(anchor?.parentElement).toBe(document.body)
      expect(container.querySelector("tbody")!.children).toHaveLength(1)
      expect(row().getAttribute("aria-haspopup")).toBeNull()
      expect(row().getAttribute("tabindex")).toBe("0")
    })

    test("a right click on the row opens its menu and marks the row while open", async () => {
      await act(async () => root.render(<FileTable />))
      let event!: Event
      await act(async () => {
        event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60 })
        row().querySelector("td")!.dispatchEvent(event)
      })
      expect(event.defaultPrevented).toBe(true)
      expect(content()?.textContent).toBe("Rename")
      expect(row().getAttribute("aria-expanded")).toBe("true")
      expect(tableRowClassName).toContain("aria-expanded:overlay-hover")
    })

    test("a long press on the row opens its menu", async () => {
      await act(async () => root.render(<FileTable />))
      await act(async () => {
        dispatchPointer(row(), "pointerdown", { pointerType: "touch", button: 0, clientX: 30, clientY: 30, pointerId: 1 })
        vi.advanceTimersByTime(500)
      })
      expect(content()?.textContent).toBe("Rename")
    })
  })
})
