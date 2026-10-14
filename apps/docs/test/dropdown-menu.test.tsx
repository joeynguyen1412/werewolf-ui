// @vitest-environment jsdom
// Markup and token bindings, then the keyboard in jsdom. Checklist: WAI-ARIA APG menu button pattern.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"
import { IconTrash } from "@tabler/icons-react"

import spec from "../../../components/dropdown-menu.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  dropdownMenuContentClassName,
  dropdownMenuIndicatorClassName,
  dropdownMenuItemClassName,
  dropdownMenuItemDestructiveClassName,
  dropdownMenuLabelClassName,
  dropdownMenuSeparatorClassName,
  dropdownMenuShortcutClassName,
} from "@/registry/werewolf/ui/dropdown-menu"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const menuSpec = spec as ComponentSpec
let ran: string[] = []

function Actions() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">Options</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>Project</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => ran.push("rename")}>Rename</DropdownMenuItem>
        <DropdownMenuItem disabled>Move</DropdownMenuItem>
        <DropdownMenuItem shortcut="⌘D" onSelect={() => ran.push("duplicate")}>
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive leadingIcon={<IconTrash size={16} />}>
          Delete project
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

describe("DropdownMenu on the server", () => {
  test("renders only the trigger while closed, wired to a menu", () => {
    const out = renderToStaticMarkup(<Actions />)
    expect(out).toMatch(/^<button /)
    expect(out).toContain('aria-haspopup="menu"')
    expect(out).toContain('aria-expanded="false"')
    expect(out).not.toContain("Rename")
  })
})

describe("DropdownMenu in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    // jsdom has no layout; the floating content only needs these to exist.
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    Element.prototype.scrollIntoView ??= () => {}
  })

  beforeEach(() => {
    ran = []
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const trigger = () => container.querySelector("button")!
  const menu = () => document.querySelector('[role="menu"]')
  const items = () => [...document.querySelectorAll('[role="menuitem"]')] as HTMLElement[]
  // The primitive moves focus on the next task after a key press.
  const key = async (target: Element, k: string) => {
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }))
    })
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  }

  test("Enter on the trigger opens the menu and focuses the first item", async () => {
    await act(async () => root.render(<Actions />))
    await key(trigger(), "Enter")
    expect(menu()).not.toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    expect(document.activeElement).toBe(items()[0])
  })

  test("the arrow keys skip a disabled item; Enter runs the item and closes the menu", async () => {
    await act(async () => root.render(<Actions />))
    await key(trigger(), "Enter")
    await key(items()[0], "ArrowDown")
    expect(document.activeElement?.textContent).toBe("Duplicate⌘D")
    await key(document.activeElement!, "Enter")
    expect(ran).toEqual(["duplicate"])
    expect(menu()).toBeNull()
  })

  test("Escape closes it and returns focus to the trigger", async () => {
    await act(async () => root.render(<Actions />))
    await key(trigger(), "Enter")
    await key(items()[0], "Escape")
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })

  test("items carry their look: disabled, shortcut at the end, destructive with its icon first", async () => {
    await act(async () => root.render(<Actions />))
    await key(trigger(), "Enter")
    const [, move, duplicate, remove] = items()
    expect(move.getAttribute("aria-disabled")).toBe("true")
    expect(move.hasAttribute("data-disabled")).toBe(true)
    expect(duplicate.lastElementChild!.getAttribute("data-slot")).toBe("dropdown-menu-shortcut")
    expect(duplicate.querySelector("kbd")?.textContent).toBe("⌘D")
    expect(duplicate.querySelector("kbd")?.getAttribute("data-size")).toBe("sm")
    expect(remove.firstElementChild!.tagName.toLowerCase()).toBe("svg")
    expect(remove.getAttribute("data-destructive")).toBe("true")
    for (const c of ["text-text-danger", "[&_svg]:text-text-danger"]) expect(remove.classList.contains(c), c).toBe(true)
    for (const c of ["text-text-primary", "[&_svg]:text-icon-primary"]) expect(remove.classList.contains(c), c).toBe(false)
  })

  test("checkbox and radio items say whether they are on", async () => {
    await act(async () =>
      root.render(
        <DropdownMenu defaultOpen>
          <DropdownMenuTrigger>View</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuCheckboxItem checked>Grid</DropdownMenuCheckboxItem>
            <DropdownMenuRadioGroup value="name">
              <DropdownMenuRadioItem value="edited">Last edited</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    )
    expect(document.querySelector('[role="menuitemcheckbox"]')!.getAttribute("aria-checked")).toBe("true")
    const radios = [...document.querySelectorAll('[role="menuitemradio"]')].map((r) => r.getAttribute("aria-checked"))
    expect(radios).toEqual(["false", "true"])
  })
})

describe("DropdownMenu matches components/dropdown-menu.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const item = new Set(dropdownMenuItemClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      root: item,
      icon: item,
      content: new Set(dropdownMenuContentClassName.split(" ")),
      indicator: new Set(dropdownMenuIndicatorClassName.split(" ")),
      groupLabel: new Set(dropdownMenuLabelClassName.split(" ")),
      separator: new Set(dropdownMenuSeparatorClassName.split(" ")),
      shortcut: new Set(dropdownMenuShortcutClassName.split(" ")),
      destructive: new Set(dropdownMenuItemDestructiveClassName.split(" ")),
      destructiveIcon: new Set(dropdownMenuItemDestructiveClassName.split(" ")),
    }
    const missing = bindingsFor(menuSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("destructive replaces the text and icon colors instead of stacking", () => {
    const merged = cn(dropdownMenuItemClassName, dropdownMenuItemDestructiveClassName).split(" ")
    expect(merged.filter((c) => /^(\[&_svg\]:)?text-(text|icon)-/.test(c))).toEqual(["text-text-danger", "[&_svg]:text-text-danger"])
  })

  test("every example opens from a named button", () => {
    for (const example of menuSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const button = out.match(/^<button\b[^>]*>(.*)<\/button>$/)
      expect(button, `${example.title}: the trigger is not a button`).toBeTruthy()
      expect(button![0], example.title).toContain('aria-haspopup="menu"')
      const named = /aria-label="[^"]+"/.test(button![0]) || button![1].replace(/<[^>]+>/g, "").trim().length > 0
      expect(named, example.title).toBe(true)
    }
  })
})
