// @vitest-environment jsdom
// Markup and token bindings, then the keyboard in jsdom. Checklist: WAI-ARIA APG menu button pattern.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
import { IconTrash } from "@tabler/icons-react"

import { expectEscapeRestoresFocus } from "./helpers/keyboard"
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  SUBMENU_REST_DELAY,
  dropdownMenuContentClassName,
  dropdownMenuIndicatorClassName,
  dropdownMenuItemClassName,
  dropdownMenuItemDestructiveClassName,
  dropdownMenuLabelClassName,
  dropdownMenuSeparatorClassName,
  dropdownMenuShortcutClassName,
  dropdownMenuSubTriggerClassName,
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

  test("open state through usePopup: uncontrolled, defaultOpen and controlled each report one change per open or close", async () => {
    const onOpenChange = vi.fn()
    const Menu = (props: { open?: boolean; defaultOpen?: boolean }) => (
      <DropdownMenu {...props} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">Options</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
    // Uncontrolled: Enter opens, Escape closes, one call each.
    await act(async () => root.render(<Menu />))
    await key(trigger(), "Enter")
    expect(menu()).not.toBeNull()
    await key(items()[0], "Escape")
    expect(menu()).toBeNull()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    await act(async () => root.unmount())
    root = createRoot(container)

    // defaultOpen starts open and still closes on its own.
    onOpenChange.mockClear()
    await act(async () => root.render(<Menu defaultOpen />))
    expect(menu()).not.toBeNull()
    await key(items()[0], "Escape")
    expect(menu()).toBeNull()
    expect(onOpenChange.mock.calls).toEqual([[false]])
    await act(async () => root.unmount())
    root = createRoot(container)

    // Controlled closed: the trigger asks to open, and the menu stays closed until the owner says so.
    onOpenChange.mockClear()
    await act(async () => root.render(<Menu open={false} />))
    await key(trigger(), "Enter")
    expect(onOpenChange.mock.calls).toEqual([[true]])
    expect(menu()).toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("false")
    await act(async () => root.render(<Menu open />))
    expect(menu()).not.toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
  })

  test("Escape closes it and returns focus to the trigger", async () => {
    await act(async () => root.render(<Actions />))
    await key(trigger(), "Enter")
    await key(items()[0], "Escape")
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })

  test("shared keyboard behaviors: Escape closes the layer and focus returns to the trigger", async () => {
    await act(async () => root.render(<Actions />))
    await expectEscapeRestoresFocus(trigger(), () => key(trigger(), "Enter"), () => menu())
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

function Files() {
  return (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger>File</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Open recent</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>brand-guide.fig</DropdownMenuItem>
            <DropdownMenuItem>archive.fig</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>Drafts</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem>Duplicate</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

describe("DropdownMenu submenus", () => {
  let container: HTMLDivElement
  let root: Root
  let underPointer: Element | null = null
  const elementFromPoint = document.elementFromPoint

  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    Element.prototype.scrollIntoView ??= () => {}
  })

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    underPointer = null
    document.elementFromPoint = () => underPointer
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.elementFromPoint = elementFromPoint
  })

  const byText = (role: string, text: string) =>
    [...document.querySelectorAll(`[role="${role}"]`)].find((item) => item.textContent === text) as HTMLElement
  const subContent = () => document.querySelector('[data-slot="dropdown-menu-sub-content"]') as HTMLElement | null
  // jsdom has no PointerEvent: a plain event with the pointer fields the menu reads.
  const pointer = async (target: Element, type: string, x: number, y: number, extra: Record<string, unknown> = {}) => {
    await act(async () => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, ...extra })
      Object.defineProperty(event, "pointerType", { value: "mouse" })
      target.dispatchEvent(event)
    })
  }
  const wait = (ms: number) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)))

  // Opens "Open recent", places its submenu at x 200 to 360, y 0 to 240, then leaves the item at (180, 16) toward
  // "Duplicate" below it.
  const openRecentAndLeave = async () => {
    await act(async () => root.render(<Files />))
    const openRecent = byText("menuitem", "Open recent")
    await act(async () => openRecent.click())
    expect(subContent()).not.toBeNull()
    subContent()!.getBoundingClientRect = () => ({ left: 200, right: 360, top: 0, bottom: 240, x: 200, y: 0, width: 160, height: 240, toJSON() {} })
    // React reads a leave from pointerout with the element the pointer went to.
    await pointer(openRecent, "pointerout", 180, 16, { relatedTarget: byText("menuitem", "Duplicate") })
    return openRecent
  }

  test("the item that opens a submenu has a chevron and says it opens a menu", async () => {
    await act(async () => root.render(<Files />))
    const openRecent = byText("menuitem", "Open recent")
    expect(openRecent.getAttribute("aria-haspopup")).toBe("menu")
    expect(openRecent.getAttribute("aria-expanded")).toBe("false")
    expect(openRecent.lastElementChild!.getAttribute("data-slot")).toBe("dropdown-menu-sub-icon")
    await act(async () => openRecent.click())
    expect(openRecent.getAttribute("aria-expanded")).toBe("true")
    expect(openRecent.getAttribute("data-state")).toBe("open")
    expect(subContent()!.getAttribute("role")).toBe("menu")
  })

  test("ArrowRight opens a submenu and ArrowLeft closes it, back on its item", async () => {
    await act(async () => root.render(<Files />))
    const openRecent = byText("menuitem", "Open recent")
    await act(async () => openRecent.focus())
    await act(async () => {
      openRecent.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))
    })
    await wait(0)
    expect(subContent()).not.toBeNull()
    await act(async () => {
      subContent()!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }))
    })
    await wait(0)
    expect(subContent()).toBeNull()
    expect(document.activeElement).toBe(openRecent)
  })

  test("inside the safe triangle, the items the pointer crosses don't take over", async () => {
    const openRecent = await openRecentAndLeave()
    // (190, 60) lies inside the triangle from (176, 16) to the submenu's corners (200, 0) and (200, 240).
    await pointer(byText("menuitem", "Duplicate"), "pointermove", 190, 60)
    await pointer(byText("menuitem", "Move to"), "pointermove", 192, 40)
    expect(document.activeElement).toBe(openRecent)
    expect(subContent()?.textContent).toBe("brand-guide.figarchive.fig")
  })

  test("a pointer that rests inside the triangle switches to the item under it", async () => {
    const openRecent = await openRecentAndLeave()
    const duplicate = byText("menuitem", "Duplicate")
    await pointer(duplicate, "pointermove", 190, 60)
    expect(document.activeElement).toBe(openRecent)
    underPointer = duplicate
    await wait(SUBMENU_REST_DELAY + 50)
    expect(document.activeElement).toBe(duplicate)
    expect(subContent()).toBeNull()
  })

  test("outside the triangle the menu follows the pointer at once", async () => {
    await openRecentAndLeave()
    const duplicate = byText("menuitem", "Duplicate")
    // Straight down from the item, away from the submenu.
    await pointer(duplicate, "pointermove", 100, 80)
    expect(document.activeElement).toBe(duplicate)
    expect(subContent()).toBeNull()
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
      subTrigger: new Set(dropdownMenuSubTriggerClassName.split(" ")),
      subIcon: new Set(dropdownMenuSubTriggerClassName.split(" ")),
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

describe("DropdownMenu without a menu primitive", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ran = []
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.restoreAllMocks()
  })

  const trigger = () => container.querySelector("button")!
  const menu = () => document.querySelector<HTMLElement>('[role="menu"]')
  const key = async (target: Element, k: string) => {
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
    })
  }

  test("ArrowUp on the trigger opens the menu on its last item; Home, End and typeahead move focus", async () => {
    await act(async () => root.render(<Actions />))
    await key(trigger(), "ArrowUp")
    expect(document.activeElement?.textContent).toBe("Delete project")
    await key(document.activeElement!, "Home")
    expect(document.activeElement?.textContent).toBe("Rename")
    await key(document.activeElement!, "End")
    expect(document.activeElement?.textContent).toBe("Delete project")
    await key(document.activeElement!, "d")
    expect(document.activeElement?.textContent).toBe("Duplicate⌘D")
  })

  test("a press outside closes a modal menu and focus goes back to the trigger; the page ignores the pointer meanwhile", async () => {
    await act(async () => root.render(<Actions />))
    await key(trigger(), "Enter")
    expect(document.body.style.pointerEvents).toBe("none")
    await act(async () => void document.documentElement.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })))
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(trigger())
    expect(document.body.style.pointerEvents).toBe("")
  })

  test("a non-modal menu closes when focus moves outside it, and leaves focus there", async () => {
    await act(async () =>
      root.render(
        <>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger>Options</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Rename</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input aria-label="Name" />
        </>
      )
    )
    await key(trigger(), "Enter")
    expect(document.body.style.pointerEvents).toBe("")
    const input = container.querySelector("input")!
    await act(async () => input.focus())
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(input)
  })

  test("the menu flips above a trigger near the bottom and shifts to stay inside the screen", async () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(192)
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(200)
    await act(async () => root.render(<Actions />))
    vi.spyOn(trigger(), "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ x: 1000, y: 740, width: 80, height: 20 }))
    await key(trigger(), "Enter")
    const content = menu()!
    expect(content.getAttribute("data-side")).toBe("top")
    expect(content.style.position).toBe("fixed")
    // 740 - 4 (sideOffset) - 200, and 1024 - 8 (collisionPadding) - 192.
    expect(content.style.top).toBe("536px")
    expect(content.style.left).toBe("824px")
  })

  test("the trigger points at the open menu, which is named by it", async () => {
    await act(async () => root.render(<Actions />))
    expect(trigger().hasAttribute("aria-controls")).toBe(false)
    await key(trigger(), "Enter")
    expect(trigger().getAttribute("aria-controls")).toBe(menu()!.id)
    expect(menu()!.getAttribute("aria-labelledby")).toBe(trigger().id)
  })

  const hiddenFromTree = (element: Element | null) =>
    !!element && (element.hasAttribute("inert") || element.getAttribute("aria-hidden") === "true")

  test("a modal menu hides the rest of the page from assistive tech, then restores it, and Escape still returns focus", async () => {
    const already = document.createElement("div")
    already.setAttribute("data-already", "")
    already.setAttribute("aria-hidden", "true")
    document.body.append(already)
    try {
      await act(async () => root.render(<Actions />))
      await key(trigger(), "Enter")
      expect(hiddenFromTree(container)).toBe(true)
      expect(hiddenFromTree(menu())).toBe(false)
      expect(already.getAttribute("aria-hidden")).toBe("true")
      expect(already.hasAttribute("inert")).toBe(false)
      await key(document.activeElement!, "Escape")
      expect(menu()).toBeNull()
      expect(hiddenFromTree(container)).toBe(false)
      expect(already.getAttribute("aria-hidden")).toBe("true")
      expect(document.activeElement).toBe(trigger())
    } finally {
      already.remove()
    }
  })

  test("a modal menu locks page scroll on html without changing body overflow and compensates the scrollbar, then restores styles", async () => {
    const html = document.documentElement
    const body = document.body
    body.style.overflow = "auto"
    body.style.paddingRight = "8px"
    html.style.overflow = ""
    const inner = vi.spyOn(window, "innerWidth", "get").mockReturnValue(1024)
    const previous = Object.getOwnPropertyDescriptor(html, "clientWidth")
    Object.defineProperty(html, "clientWidth", { configurable: true, get: () => 1008 })
    try {
      await act(async () => root.render(<Actions />))
      expect(html.style.overflow).toBe("")
      expect(body.style.overflow).toBe("auto")
      expect(body.style.paddingRight).toBe("8px")
      await key(trigger(), "Enter")
      expect(html.style.overflow).toBe("hidden")
      expect(body.style.overflow).toBe("auto")
      expect(body.style.paddingRight).toBe("24px")
      await key(document.activeElement!, "Escape")
      expect(html.style.overflow).toBe("")
      expect(body.style.overflow).toBe("auto")
      expect(body.style.paddingRight).toBe("8px")
    } finally {
      inner.mockRestore()
      if (previous) Object.defineProperty(html, "clientWidth", previous)
      else Reflect.deleteProperty(html, "clientWidth")
      body.style.overflow = ""
      body.style.paddingRight = ""
      html.style.overflow = ""
    }
  })

  test("a non-modal menu neither hides the page nor locks scroll", async () => {
    const html = document.documentElement
    const body = document.body
    const inner = vi.spyOn(window, "innerWidth", "get").mockReturnValue(1024)
    const previous = Object.getOwnPropertyDescriptor(html, "clientWidth")
    Object.defineProperty(html, "clientWidth", { configurable: true, get: () => 1008 })
    try {
      await act(async () =>
        root.render(
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger>Options</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Rename</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      )
      await key(trigger(), "Enter")
      expect(menu()).not.toBeNull()
      expect(hiddenFromTree(container)).toBe(false)
      expect(body.style.overflow).toBe("")
      expect(body.style.paddingRight).toBe("")
      expect(html.style.overflow).toBe("")
    } finally {
      inner.mockRestore()
      if (previous) Object.defineProperty(html, "clientWidth", previous)
      else Reflect.deleteProperty(html, "clientWidth")
    }
  })
})
