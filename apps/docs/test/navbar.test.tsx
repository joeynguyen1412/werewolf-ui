// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/navbar.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Navbar, NavbarActions, NavbarBrand, NavbarLink, NavbarLinks, NavbarMenu, navbarIndicatorClassName } from "@/registry/werewolf/ui/navbar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const navbarSpec = spec as ComponentSpec
const tick = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

let navContentWidth = 0
const navbarObservers: { onResize: ResizeObserverCallback; observer: ResizeObserver }[] = []

class NavbarResizeEntry implements ResizeObserverEntry {
  readonly borderBoxSize: ResizeObserverSize[] = []
  readonly contentBoxSize: ResizeObserverSize[] = []
  readonly devicePixelContentBoxSize: ResizeObserverSize[] = []

  constructor(
    readonly target: Element,
    readonly contentRect: DOMRectReadOnly,
  ) {}
}

function reportNavContentWidth(width: number) {
  navContentWidth = width
  const contentRect = new DOMRect(0, 0, width, 0)
  const entry = new NavbarResizeEntry(document.documentElement, contentRect)
  for (const watch of navbarObservers) watch.onResize([entry], watch.observer)
}

class NavbarResizeObserver implements ResizeObserver {
  constructor(private readonly onResize: ResizeObserverCallback) {}

  observe(target: Element) {
    if (!(target instanceof HTMLElement) || target.dataset.slot !== "navbar") return
    navbarObservers.push({ onResize: this.onResize, observer: this })
    reportNavContentWidth(navContentWidth)
  }

  unobserve() {}

  disconnect() {
    const index = navbarObservers.findIndex((watch) => watch.observer === this)
    if (index >= 0) navbarObservers.splice(index, 1)
  }
}

class NavbarMediaQueryList extends EventTarget implements MediaQueryList {
  readonly matches = false
  onchange: MediaQueryList["onchange"] = null

  constructor(readonly media: string) {
    super()
  }

  addListener() {}
  removeListener() {}
}

beforeAll(() => {
  document.documentElement.style.fontSize = "16px"
  globalThis.ResizeObserver = NavbarResizeObserver
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.releasePointerCapture ??= () => {}
  window.matchMedia ??= (query: string) => new NavbarMediaQueryList(query)
})

function bar(props: Partial<React.ComponentProps<typeof Navbar>> = {}, onNavigate?: () => void) {
  return (
    <Navbar label="Main" {...props}>
      <NavbarBrand href="#home">Acme</NavbarBrand>
      <NavbarLinks>
        <NavbarLink href="#overview" active>
          <svg aria-hidden="true" />
          Overview
        </NavbarLink>
        <NavbarLink
          href="#reports"
          onClick={(event) => {
            event.preventDefault()
            onNavigate?.()
          }}
        >
          Reports
        </NavbarLink>
      </NavbarLinks>
      <NavbarActions>
        <button type="button">Sign in</button>
      </NavbarActions>
    </Navbar>
  )
}

function menus() {
  return (
    <Navbar label="Main">
      <NavbarBrand href="#home">Acme</NavbarBrand>
      <NavbarLinks>
        <NavbarLink href="#overview">Overview</NavbarLink>
        <NavbarMenu label="Product">
          <NavbarLink href="#features">Features</NavbarLink>
          <NavbarLink href="#pricing" active>
            Pricing
          </NavbarLink>
          <NavbarLink href="#notes">Notes from the last review</NavbarLink>
        </NavbarMenu>
        <NavbarLink href="#reports">Reports</NavbarLink>
      </NavbarLinks>
    </Navbar>
  )
}

const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}

const rowTrigger = (root: ParentNode = document) =>
  root.querySelector<HTMLButtonElement>('[data-slot="navbar-list"] [data-slot="navbar-submenu-trigger"]')

const submenu = (root: ParentNode = document) => root.querySelector<HTMLElement>('[data-slot="navbar-submenu"]')

const key = async (target: Element, name: string) => {
  await act(async () => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: name,
        bubbles: true,
        cancelable: true,
      }),
    )
  })
}

describe("Navbar", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    navContentWidth = 0
    navbarObservers.splice(0, navbarObservers.length)
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  test("is a named navigation landmark with a list of links and the current page marked", () => {
    const out = dom(bar())
    const nav = out.querySelector("nav")!
    expect(nav.getAttribute("aria-label")).toBe("Main")
    const links = out.querySelectorAll('ul[data-slot="navbar-list"] > li > a')
    expect([...links].map((link) => link.textContent)).toEqual(["Overview", "Reports"])
    expect(links[0].getAttribute("aria-current")).toBe("page")
    expect(links[0].hasAttribute("data-current")).toBe(true)
    expect(links[1].hasAttribute("aria-current")).toBe(false)
    expect(out.querySelector('[data-slot="navbar-brand"]')?.getAttribute("href")).toBe("#home")
  })

  test("the current link takes no hover color or overlay, so moving along the row never flickers over its fill", () => {
    const classes = dom(bar()).querySelector('ul[data-slot="navbar-list"] > li > a')!.className.split(" ")
    expect(classes).toEqual(expect.arrayContaining(["not-data-current:hover:overlay-hover", "not-data-current:hover:text-text-primary", "active:overlay-pressed"]))
    expect(classes).not.toContain("hover:overlay-hover")
    expect(classes).not.toContain("hover:text-text-primary")
  })

  test("one fill slides to the current link, and marks a submenu trigger whose page is current", async () => {
    // jsdom has no layout: every link and submenu trigger in the row is 96px by 32px, side by side.
    const LAYOUT = ["offsetLeft", "offsetTop", "offsetWidth", "offsetHeight", "offsetParent"] as const
    const original = LAYOUT.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
    const ROW = '[data-slot="navbar-list"] > li > [data-slot="navbar-link"], [data-slot="navbar-list"] > li > [data-slot="navbar-submenu-trigger"]'
    const isRow = (el: HTMLElement) => el.matches(ROW)
    const indexOf = (el: HTMLElement) => [...document.querySelectorAll(ROW)].indexOf(el)
    const layout: Record<(typeof LAYOUT)[number], (el: HTMLElement) => unknown> = {
      offsetLeft: (el) => (isRow(el) ? indexOf(el) * 100 : 0),
      offsetTop: (el) => (isRow(el) ? 0 : 0),
      offsetWidth: (el) => (isRow(el) ? 96 : 0),
      offsetHeight: (el) => (isRow(el) ? 32 : 0),
      offsetParent: (el) => el.closest("ul"),
    }
    for (const name of LAYOUT)
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get(this: HTMLElement) { return layout[name](this) } })
    const Row = ({ current }: { current: string }) => (
      <Navbar label="Main">
        <NavbarLinks>
          <NavbarLink href="#overview" active={current === "overview"}>Overview</NavbarLink>
          <NavbarLink href="#reports" active={current === "reports"}>Reports</NavbarLink>
          <NavbarMenu label="Product">
            <NavbarLink href="#pricing" active={current === "pricing"}>Pricing</NavbarLink>
          </NavbarMenu>
        </NavbarLinks>
      </Navbar>
    )
    try {
      await act(async () => root.render(<Row current="overview" />))
      const list = container.querySelector('[data-slot="navbar-list"]')!
      const fill = () => list.querySelector<HTMLElement>('[data-slot="navbar-indicator"]')
      expect(list.hasAttribute("data-indicator")).toBe(true)
      expect(fill()!.getAttribute("aria-hidden")).toBe("true")
      expect(fill()!.style.translate).toBe("0px 0px")
      expect(fill()!.style.width).toBe("96px")
      expect(fill()!.style.transition).toBe("none")
      const first = fill()
      await act(async () => root.render(<Row current="reports" />))
      expect(fill()).toBe(first)
      expect(fill()!.style.translate).toBe("100px 0px")
      expect(fill()!.style.transition).toBe("")
      await act(async () => root.render(<Row current="pricing" />))
      expect(fill()!.style.translate).toBe("200px 0px")
    } finally {
      for (const [name, descriptor] of original) if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
    }
  })

  test("the bar collapses from its own width", () => {
    const out = dom(bar())
    const nav = out.querySelector("nav")!
    expect(nav.className).toContain("@container")
    expect(nav.className).not.toContain("max-md:")
    const list = out.querySelector('[data-slot="navbar-list"]')!
    expect(list.className).toContain("@max-sm:hidden")
    expect(list.className).toContain("shrink-0")
    expect(list.className).not.toContain("min-w-0")
    const menu = out.querySelector('[data-slot="navbar-menu"]')!
    expect(menu.className).toContain("flex")
    expect(menu.className).toContain("@sm:hidden")
    expect(menu.className).not.toContain("md:hidden")
    for (const item of out.querySelectorAll('[data-slot="navbar-list"] > li')) {
      expect(item.classList.contains("shrink-0")).toBe(true)
    }
  })

  test("the menu button is named and the menu is closed at first", () => {
    const out = dom(bar({ menuLabel: "Trình đơn" }))
    const button = out.querySelector('[data-slot="navbar-menu"] button')!
    expect(button.getAttribute("aria-label")).toBe("Trình đơn")
    expect(button.getAttribute("aria-expanded")).toBe("false")
    expect(out.querySelector('[data-slot="navbar-menu-list"]')).toBeNull()
  })

  test("the menu lists the same links and closes when one is followed", async () => {
    let navigated = 0
    await act(async () => root.render(bar({}, () => (navigated += 1))))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="navbar-menu"] button')!.click())
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain("Menu")
    const menuLinks = dialog.querySelectorAll('[data-slot="navbar-menu-list"] a')
    expect([...menuLinks].map((link) => link.textContent)).toEqual(["Overview", "Reports"])
    expect(menuLinks[0].getAttribute("aria-current")).toBe("page")
    await act(async () => (menuLinks[1] as HTMLAnchorElement).click())
    expect(navigated).toBe(1)
    expect(document.querySelector('[data-slot="navbar-menu-list"]')).toBeNull()
  })

  test("asChild renders the link look on a router link", () => {
    const out = dom(
      <Navbar label="Main">
        <NavbarLinks>
          <NavbarLink asChild active>
            <a href="/docs" data-router="">
              Docs
            </a>
          </NavbarLink>
        </NavbarLinks>
      </Navbar>,
    )
    const link = out.querySelector("[data-router]")!
    expect(link.getAttribute("data-slot")).toBe("navbar-link")
    expect(link.getAttribute("aria-current")).toBe("page")
  })

  test("sticky turns the bar into a sticky glass bar that keeps its line", () => {
    const nav = dom(bar({ sticky: true })).querySelector("nav")!
    for (const name of ["sticky", "top-0", "z-sticky", "material-thin", "border-b"])
      expect(nav.classList.contains(name), name).toBe(true)
  })

  test("a submenu button is closed at first and is not the current page", async () => {
    await act(async () => root.render(menus()))
    const trigger = rowTrigger(container)!
    expect(trigger.tagName).toBe("BUTTON")
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(trigger.hasAttribute("aria-current")).toBe(false)
    expect(trigger.hasAttribute("data-current")).toBe(true)
    expect(submenu()).toBeNull()
  })

  test("opening a submenu shows its links, and a long label wraps", async () => {
    await act(async () => root.render(menus()))
    await act(async () => rowTrigger(container)!.click())
    const panel = submenu()!
    expect(panel.getAttribute("role")).not.toBe("menu")
    const links = panel.querySelectorAll('[data-slot="navbar-link"]')
    expect([...links].map((link) => link.textContent)).toEqual(["Features", "Pricing", "Notes from the last review"])
    expect(links[1].getAttribute("aria-current")).toBe("page")
    expect(rowTrigger(container)!.hasAttribute("aria-current")).toBe(false)
    expect(rowTrigger(container)!.hasAttribute("data-current")).toBe(true)
    expect(links[2].classList.contains("whitespace-normal")).toBe(true)
  })

  test("following a submenu link closes the panel", async () => {
    await act(async () => root.render(menus()))
    await act(async () => rowTrigger(container)!.click())
    await act(async () => (submenu()!.querySelector("a") as HTMLAnchorElement).click())
    expect(submenu()).toBeNull()
  })

  test("only one submenu stays open", async () => {
    await act(async () =>
      root.render(
        <Navbar label="Main">
          <NavbarLinks>
            <NavbarMenu label="Product">
              <NavbarLink href="#features">Features</NavbarLink>
            </NavbarMenu>
            <NavbarMenu label="Company">
              <NavbarLink href="#about">About</NavbarLink>
            </NavbarMenu>
          </NavbarLinks>
        </Navbar>,
      ),
    )
    const triggers = container.querySelectorAll<HTMLButtonElement>(
      '[data-slot="navbar-list"] [data-slot="navbar-submenu-trigger"]',
    )
    await act(async () => triggers[0].click())
    expect(submenu()?.textContent).toContain("Features")
    await act(async () => triggers[1].click())
    await tick()
    const panels = document.querySelectorAll('[data-slot="navbar-submenu"]')
    expect(panels).toHaveLength(1)
    expect(panels[0].textContent).toContain("About")
    expect(panels[0].textContent).not.toContain("Features")
    expect(document.activeElement).toBe(panels[0].querySelector("a"))
    expect(document.activeElement).not.toBe(triggers[0])
  })

  test("defaultOpen shows the row panel without moving focus", async () => {
    const before = document.activeElement
    await act(async () =>
      root.render(
        <Navbar label="Main">
          <NavbarLinks>
            <NavbarMenu label="Product" defaultOpen>
              <NavbarLink href="#features">Features</NavbarLink>
            </NavbarMenu>
          </NavbarLinks>
        </Navbar>,
      ),
    )
    expect(submenu()?.textContent).toContain("Features")
    expect(document.activeElement).toBe(before)
  })

  test("two defaultOpen menus leave the last one open", async () => {
    await act(async () =>
      root.render(
        <Navbar label="Main">
          <NavbarLinks>
            <NavbarMenu label="Product" defaultOpen>
              <NavbarLink href="#features">Features</NavbarLink>
            </NavbarMenu>
            <NavbarMenu label="Company" defaultOpen>
              <NavbarLink href="#about">About</NavbarLink>
            </NavbarMenu>
          </NavbarLinks>
        </Navbar>,
      ),
    )
    const panels = document.querySelectorAll('[data-slot="navbar-submenu"]')
    expect(panels).toHaveLength(1)
    expect(panels[0].textContent).toContain("About")
  })

  test("defaultOpen stays closed while the bar is narrower than sm", async () => {
    navContentWidth = 320
    await act(async () =>
      root.render(
        <Navbar label="Main">
          <NavbarLinks>
            <NavbarMenu label="Product" defaultOpen>
              <NavbarLink href="#features">Features</NavbarLink>
            </NavbarMenu>
          </NavbarLinks>
        </Navbar>,
      ),
    )
    expect(submenu()).toBeNull()
  })

  test("defaultOpen still opens when the bar is exactly sm", async () => {
    navContentWidth = 640
    await act(async () =>
      root.render(
        <Navbar label="Main">
          <NavbarLinks>
            <NavbarMenu label="Product" defaultOpen>
              <NavbarLink href="#features">Features</NavbarLink>
            </NavbarMenu>
          </NavbarLinks>
        </Navbar>,
      ),
    )
    expect(submenu()?.textContent).toContain("Features")
  })

  test("a row submenu closes when the bar becomes narrower than sm", async () => {
    navContentWidth = 800
    await act(async () => root.render(menus()))
    await act(async () => rowTrigger(container)!.click())
    expect(submenu()?.textContent).toContain("Features")
    await act(async () => reportNavContentWidth(320))
    expect(submenu()).toBeNull()
  })

  test("widening the bar does not reopen a submenu defaultOpen skipped", async () => {
    navContentWidth = 320
    await act(async () =>
      root.render(
        <Navbar label="Main">
          <NavbarLinks>
            <NavbarMenu label="Product" defaultOpen>
              <NavbarLink href="#features">Features</NavbarLink>
            </NavbarMenu>
          </NavbarLinks>
        </Navbar>,
      ),
    )
    expect(submenu()).toBeNull()
    await act(async () => reportNavContentWidth(800))
    expect(submenu()).toBeNull()
  })

  test("the slide-in submenu still opens when the bar is narrow", async () => {
    navContentWidth = 320
    await act(async () => root.render(menus()))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="navbar-menu"] button')!.click())
    const dialog = document.querySelector('[role="dialog"]')!
    const trigger = dialog.querySelector<HTMLButtonElement>('[data-slot="navbar-submenu-trigger"]')!
    await act(async () => trigger.click())
    expect(dialog.querySelector('[data-slot="navbar-submenu"]')?.textContent).toContain("Features")
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1)
  })

  test("ArrowDown and ArrowUp open the submenu and focus the first link", async () => {
    await act(async () => root.render(menus()))
    await key(rowTrigger(container)!, "ArrowDown")
    const first = submenu()?.querySelector("a")
    expect(document.activeElement).toBe(first)
    await act(async () => rowTrigger(container)!.click())
    expect(submenu()).toBeNull()
    await tick()
    await key(rowTrigger(container)!, "ArrowUp")
    expect(document.activeElement).toBe(submenu()?.querySelector("a"))
  })

  test("Escape closes the submenu and returns focus to its button", async () => {
    await act(async () => root.render(menus()))
    const trigger = rowTrigger(container)!
    await act(async () => trigger.click())
    const panel = document.querySelector('[data-slot="popover-content"]')!
    await key(panel, "Escape")
    await tick()
    expect(submenu()).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  test("the slide-in menu uses a disclosure, and a link closes the sheet", async () => {
    await act(async () => root.render(menus()))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="navbar-menu"] button')!.click())
    const dialogs = () => document.querySelectorAll('[role="dialog"]')
    expect(dialogs()).toHaveLength(1)
    const dialog = dialogs()[0]
    const trigger = dialog.querySelector<HTMLButtonElement>('[data-slot="navbar-submenu-trigger"]')!
    expect(dialog.querySelector('[data-slot="navbar-submenu"]')).toBeNull()
    await act(async () => trigger.click())
    expect(dialogs()).toHaveLength(1)
    const panel = dialog.querySelector('[data-slot="navbar-submenu"]')!
    expect(panel.textContent).toContain("Features")
    expect(panel.textContent).toContain("Pricing")
    await act(async () => (panel.querySelector("a") as HTMLAnchorElement).click())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  test("the slide-in submenu grows and shrinks instead of appearing in one frame, and its links leave the tab order as it closes", async () => {
    await act(async () => root.render(menus()))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="navbar-menu"] button')!.click())
    const dialog = document.querySelector('[role="dialog"]')!
    const trigger = dialog.querySelector<HTMLButtonElement>('[data-slot="navbar-submenu-trigger"]')!
    expect(trigger.querySelector("svg")!.getAttribute("class")).toContain("motion-safe:duration-medium")
    await act(async () => trigger.click())
    const collapse = dialog.querySelector<HTMLElement>('[data-slot="navbar-submenu-collapse"]')!
    expect(collapse.dataset.state).toBe("open")
    expect(collapse.hasAttribute("inert")).toBe(false)
    expect(collapse.querySelector('[data-slot="navbar-submenu"]')).not.toBeNull()
    expect(collapse.className.split(" ")).toEqual(expect.arrayContaining(["overflow-hidden", "starting:opacity-0", "motion-safe:starting:h-0", "data-[state=closed]:animate-exit-collapse"]))
    // jsdom runs no animations, so the panel leaves as soon as it closes.
    await act(async () => trigger.click())
    expect(dialog.querySelector('[data-slot="navbar-submenu-collapse"]')).toBeNull()
  })

  test("a second disclosure in the slide-in menu closes the first", async () => {
    await act(async () =>
      root.render(
        <Navbar label="Main">
          <NavbarLinks>
            <NavbarMenu label="Product">
              <NavbarLink href="#features">Features</NavbarLink>
            </NavbarMenu>
            <NavbarMenu label="Company">
              <NavbarLink href="#about">About</NavbarLink>
            </NavbarMenu>
          </NavbarLinks>
        </Navbar>,
      ),
    )
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="navbar-menu"] button')!.click())
    const dialog = document.querySelector('[role="dialog"]')!
    const triggers = dialog.querySelectorAll<HTMLButtonElement>('[data-slot="navbar-submenu-trigger"]')
    await act(async () => triggers[0].click())
    await act(async () => triggers[1].click())
    const panels = dialog.querySelectorAll('[data-slot="navbar-submenu"]')
    expect(panels).toHaveLength(1)
    expect(panels[0].textContent).toContain("About")
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1)
  })

  test("Escape in the slide-in submenu closes only the disclosure", async () => {
    await act(async () => root.render(menus()))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="navbar-menu"] button')!.click())
    const dialog = document.querySelector('[role="dialog"]')!
    const trigger = dialog.querySelector<HTMLButtonElement>('[data-slot="navbar-submenu-trigger"]')!
    await act(async () => trigger.click())
    await key(dialog.querySelector('[data-slot="navbar-submenu"]')!, "Escape")
    expect(document.querySelector('[role="dialog"]')).toBe(dialog)
    expect(dialog.querySelector('[data-slot="navbar-submenu"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(bar())
    const slots: Record<string, string> = {
      root: '[data-slot="navbar"]',
      brand: '[data-slot="navbar-brand"]',
      list: '[data-slot="navbar-list"]',
      link: '[data-slot="navbar-link"]',
      icon: '[data-slot="navbar-link"]',
      actions: '[data-slot="navbar-actions"]',
    }
    for (const binding of bindingsFor(navbarSpec, {})) {
      // The sliding fill exists only once the list has measured, which static markup never does.
      if (binding.part === "indicator") {
        expect(navbarIndicatorClassName.split(" "), `indicator.${binding.property}`).toContain(binding.className)
        continue
      }
      const element = out.querySelector(slots[binding.part])
      expect(
        element?.classList.contains(binding.className),
        `${binding.part}.${binding.property} = ${binding.className}`,
      ).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(
        <>
          {renderJsx(parseJsx(example.code), {
            components: scopeComponents,
            values: exampleHandlers,
          })}
        </>,
      )
      expect(out).toContain('data-slot="navbar"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview prints the submenu links once and the actions when on", () => {
    const defaults = defaultValues(controlsFor(navbarSpec))
    const code = previewCode(previewTree(navbarSpec, defaults))
    expect(code.match(/<NavbarLink /g)).toHaveLength(4)
    expect(code).toContain("<NavbarMenu")
    expect(code).toContain("<NavbarActions>")
    expect(previewCode(previewTree(navbarSpec, { ...defaults, actions: false }))).not.toContain("NavbarActions")
    const withoutMenu = previewCode(previewTree(navbarSpec, { ...defaults, submenu: false }))
    expect(withoutMenu).not.toContain("NavbarMenu")
    expect(withoutMenu.match(/<NavbarLink /g)).toHaveLength(2)
  })
})
