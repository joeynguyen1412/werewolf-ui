import { describe, expect, test, vi } from "vitest"

import { Navbar, NavbarLink, NavbarLinks, NavbarMenu } from "@/registry/werewolf/angular/ui/navbar"
import { Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, SidebarSection, SidebarTrigger } from "@/registry/werewolf/angular/ui/sidebar"
import { Tree, TreeItem } from "@/registry/werewolf/angular/ui/tree"
import { $, change, key, show, wait } from "./helpers/act"

const slot = (name: string) => `[data-slot="${name}"]`
const all = <T extends HTMLElement = HTMLElement>(host: ParentNode, selector: string) => [...host.querySelectorAll<T>(selector)]
const text = (element: Element) => element.textContent!.trim()
const pointer = (target: EventTarget, name: string) => target.dispatchEvent(Object.assign(new MouseEvent(name, { bubbles: true, cancelable: true }), { pointerType: "mouse", pointerId: 1 }))

describe("Navbar", () => {
  const bar = () =>
    show(
      [Navbar, NavbarLink, NavbarLinks, NavbarMenu],
      `<nav wwNavbar label="Main"><ww-navbar-links><ng-template>
        <ww-navbar-link href="#overview">Overview</ww-navbar-link>
        <ww-navbar-menu label="Product"><ww-navbar-link href="#features">Features</ww-navbar-link><ww-navbar-link href="#pricing" [active]="pricing">Pricing</ww-navbar-link></ww-navbar-menu>
        <ww-navbar-menu label="Company"><ww-navbar-link href="#jobs">Jobs</ww-navbar-link></ww-navbar-menu>
      </ng-template></ww-navbar-links></nav>`,
      { pricing: true },
    )
  const triggers = (host: ParentNode) => all(host, slot("navbar-submenu-trigger"))
  const link = (name: string, host: ParentNode = document) => all(host, slot("navbar-link")).find((item) => text(item) === name)!

  test("a submenu in the row opens one at a time, with the focus on its first link, and shows where the current page is", async () => {
    const { host, fixture, draw } = bar()
    const [product, company] = triggers(host)
    expect([product, company].map((trigger) => trigger.getAttribute("data-current"))).toEqual(["true", null])
    change(fixture, { pricing: false })
    expect(product.getAttribute("data-current")).toBeNull()
    expect(link("Features")).toBeUndefined()
    key(product, "ArrowDown")
    draw()
    await vi.waitFor(() => expect(document.activeElement).toBe(link("Features")))
    expect(product.getAttribute("aria-expanded")).toBe("true")
    company.click()
    draw()
    await vi.waitFor(() => expect(document.activeElement).toBe(link("Jobs")))
    draw()
    expect(product.getAttribute("aria-expanded")).toBe("false")
    key(link("Jobs"), "Escape")
    draw()
    await wait(5)
    expect(company.getAttribute("aria-expanded")).toBe("false")
    expect(document.activeElement).toBe(company)
  })

  test("the menu button opens the links in a sheet, a submenu opens in place, Escape closes it first, and a link closes the sheet", async () => {
    const { host, draw } = bar()
    $(host, `${slot("navbar-menu")} button`).click()
    draw()
    const sheet = $(document, slot("navbar-menu-list"))
    const [product] = triggers(sheet)
    product.click()
    draw()
    await vi.waitFor(() => expect(document.activeElement).toBe(link("Features", sheet)))
    expect(triggers(host)[0].getAttribute("aria-expanded")).toBe("false")
    key(link("Features", sheet), "Escape")
    draw()
    expect(product.getAttribute("aria-expanded")).toBe("false")
    expect(document.activeElement).toBe(product)
    expect($(document, slot("navbar-menu-list"))).not.toBeNull()
    product.click()
    draw()
    link("Pricing", sheet).click()
    draw()
    await vi.waitFor(() => expect($(document, slot("navbar-menu-list"))).toBeNull())
  })
})

describe("Sidebar", () => {
  const imports = [Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, SidebarSection, SidebarTrigger]
  const content = `<nav wwSidebarContent><div wwSidebarSection label="Workspace">
    <ww-sidebar-item value="overview" (click)="clicks = clicks + 1">Overview</ww-sidebar-item>
    <ww-sidebar-item value="reports" count="3"><ng-template #leadingIcon><b>R</b></ng-template>Reports</ww-sidebar-item>
    <ww-sidebar-item value="archive" disabled (click)="clicks = clicks + 1">Archive</ww-sidebar-item>
    <ww-sidebar-group label="Projects" [(open)]="open"><ng-template #leadingIcon><b>P</b></ng-template><ww-sidebar-item value="all">All projects</ww-sidebar-item></ww-sidebar-group>
  </div></nav>`
  const app = (attrs = "", inside = "") =>
    show(imports, `<ng-container wwSidebarProvider [(value)]="value" [(collapsed)]="collapsed"><ww-sidebar-trigger (click)="hold ? $event.preventDefault() : null" /><ww-sidebar ${attrs}><ng-template>${inside}${content}</ng-template></ww-sidebar></ng-container>`, {
      value: "overview" as string | undefined,
      collapsed: false,
      open: true,
      hold: false,
      clicks: 0,
    })
  const item = (value: string) => $<HTMLButtonElement>(document, `[data-value="${value}"]`)
  const toggle = (host: HTMLElement) => $(host, '[aria-label="Toggle sidebar"]')

  test("an item selects its value, a disabled one does nothing, and the trigger collapses the column", async () => {
    const { host, state, fixture, draw } = app()
    item("reports").click()
    item("archive").click()
    draw()
    expect([state.value, state.clicks]).toEqual(["reports", 0])
    expect(item("reports").getAttribute("aria-current")).toBe("page")
    expect(item("overview").getAttribute("aria-current")).toBeNull()
    change(fixture, { hold: true })
    toggle(host).click()
    expect(state.collapsed).toBe(false)
    change(fixture, { hold: false })
    toggle(host).click()
    draw()
    expect(state.collapsed).toBe(true)
    expect($(host, slot("sidebar")).hasAttribute("data-collapsed")).toBe(true)
    // On the rail the label is for screen readers, and the group's items are put away.
    expect(text($(item("reports"), ".sr-only"))).toBe("Reports (3)")
    expect($(host, slot("sidebar-group-trigger")).getAttribute("aria-expanded")).toBe("false")
    change(fixture, { value: undefined })
    expect($(host, '[aria-current="page"]')).toBeNull()
  })

  test("on the rail an item's name shows as its Tooltip", async () => {
    const { host, draw } = app()
    toggle(host).click()
    draw()
    item("reports").dispatchEvent(new FocusEvent("focus"))
    pointer(item("reports"), "pointermove")
    await vi.waitFor(() => {
      draw()
      expect(text($(document, '[role="tooltip"]'))).toBe("Reports (3)")
    }, 2000)
  })

  test("a group opens and closes, and from the rail opens the sidebar", () => {
    const { host, state, draw } = app()
    const trigger = $(host, slot("sidebar-group-trigger"))
    expect(item("all")).not.toBeNull()
    trigger.click()
    draw()
    expect([state.open, item("all")]).toEqual([false, null])
    toggle(host).click()
    draw()
    trigger.click()
    draw()
    expect([state.open, state.collapsed]).toEqual([true, false])
    expect(item("all")).not.toBeNull()
  })

  test("on the rail of a panel sidebar the group opens beside it, and picking an item closes it", async () => {
    const { host, state, draw } = app('variant="panel"', '<ww-sidebar-brand name="Acme" />')
    $(host, '[aria-label="Collapse sidebar"]').click()
    draw()
    $(host, slot("sidebar-group-trigger")).click()
    draw()
    await vi.waitFor(() => expect(document.activeElement).toBe(item("all")))
    expect(item("all").closest(slot("sidebar-submenu"))).not.toBeNull()
    expect(text($(item("all"), slot("sidebar-item-label")))).toBe("All projects")
    item("all").click()
    draw()
    await vi.waitFor(() => expect($(document, slot("sidebar-submenu"))).toBeNull())
    expect([state.value, state.collapsed]).toEqual(["all", true])
  })

  test("on a small screen the trigger opens the same content in a Sheet, an item closes it, and focus goes back", async () => {
    const query = { matches: false, addEventListener: () => {}, removeEventListener: () => {} }
    vi.stubGlobal("matchMedia", () => query)
    try {
      const { host, state, draw } = app()
      draw()
      const button = toggle(host)
      expect(button.getAttribute("aria-expanded")).toBe("false")
      button.click()
      draw()
      const sheet = $(document, slot("sheet-content"))
      expect([button.getAttribute("aria-expanded"), state.collapsed]).toEqual(["true", false])
      $(sheet, '[data-value="reports"]').click()
      draw()
      await vi.waitFor(() => expect($(document, slot("sheet-content"))).toBeNull())
      expect(state.value).toBe("reports")
      await vi.waitFor(() => expect(document.activeElement).toBe(button))
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("Tree", () => {
  const row = (value: string) => $(document, `[role="treeitem"][data-value="${value}"]`)
  const files = `<ww-tree-item value="src" label="src"><ww-tree-item value="src/app.ts" label="app.ts" /><ww-tree-item value="src/lib" label="lib"><ww-tree-item value="src/lib/utils.ts" label="utils.ts" /></ww-tree-item></ww-tree-item>
    <ww-tree-item value="package.json" label="package.json" disabled />
    @if (more) {<ww-tree-item value="readme"><ng-template #label><i>Readme</i></ng-template></ww-tree-item>}`

  test("arrow keys open, close and move; Space and a click select; Enter runs the action; letters find an item", async () => {
    const { state, fixture, draw } = show([Tree, TreeItem], `<ww-tree aria-label="Files" [(value)]="selected" [(expanded)]="expanded" (action)="opened.push($event)">${files}</ww-tree>`, {
      selected: [] as readonly string[],
      expanded: [] as readonly string[],
      opened: [] as string[],
      more: false,
    })
    const press = (value: string, name: string, init?: KeyboardEventInit) => (key(row(value), name, init), draw())
    expect(row("src").tabIndex).toBe(0)
    press("src", "ArrowRight")
    expect(state.expanded).toEqual(["src"])
    press("src", "ArrowRight")
    expect(document.activeElement).toBe(row("src/app.ts"))
    press("src/app.ts", "ArrowDown")
    press("src/lib", " ")
    expect(state.selected).toEqual(["src/lib"])
    expect(row("src/lib").getAttribute("aria-selected")).toBe("true")
    press("src/lib", "ArrowLeft")
    expect(document.activeElement).toBe(row("src"))
    // The disabled package.json is skipped.
    press("src", "End")
    expect(document.activeElement).toBe(row("src/lib"))
    row("src/app.ts").click()
    draw()
    expect(state.selected).toEqual(["src/app.ts"])
    press("src/app.ts", "Enter")
    expect(state.opened).toEqual(["src/app.ts"])
    press("src/app.ts", "l")
    expect(document.activeElement).toBe(row("src/lib"))
    change(fixture, { more: true })
    // A letter typed later starts a new word.
    await wait(510)
    press("src/lib", "r")
    expect(document.activeElement).toBe(row("readme"))
    $(row("src"), slot("tree-toggle")).click()
    draw()
    expect([state.expanded, state.selected]).toEqual([[], ["src/app.ts"]])
    expect(row("src/app.ts")).toBeNull()
    expect(all(document, '[role="treeitem"]').map((item) => [item.dataset["value"], item.getAttribute("aria-posinset"), item.getAttribute("aria-setsize")])).toEqual([["src", "1", "3"], ["package.json", "2", "3"], ["readme", "3", "3"]])
  })

  test("several: Shift takes a range, Ctrl+A all of them", () => {
    const { state, draw } = show([Tree, TreeItem], '<ww-tree selectionMode="multiple" [(value)]="value">@for (name of names; track name) {<ww-tree-item [value]="name" [label]="name" />}</ww-tree>', { value: undefined as readonly string[] | undefined, names: ["a", "b", "c", "d"] })
    row("b").click()
    draw()
    row("d").dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }))
    draw()
    expect(state.value).toEqual(["b", "c", "d"])
    key(row("d"), "a", { ctrlKey: true })
    expect(state.value).toEqual(["a", "b", "c", "d"])
  })

  test("check boxes check everything under a branch", () => {
    const { state, draw } = show(
      [Tree, TreeItem],
      '<ww-tree checkboxes [expanded]="[\'billing\']" [(value)]="value"><ww-tree-item value="billing" label="Billing"><ww-tree-item value="view" label="View" /><ww-tree-item value="pay" label="Pay" /></ww-tree-item></ww-tree>',
      { value: [] as readonly string[] },
    )
    row("view").click()
    draw()
    expect(row("billing").getAttribute("aria-checked")).toBe("mixed")
    row("billing").click()
    draw()
    expect(state.value).toEqual(["billing", "view", "pay"])
    expect(row("billing").getAttribute("aria-checked")).toBe("true")
  })

  test("an item added in front comes first", () => {
    const { fixture } = show([Tree, TreeItem], '<ww-tree>@for (name of names; track name) {<ww-tree-item [value]="name" [label]="name" />}</ww-tree>', { names: ["b"] })
    change(fixture, { names: ["a", "b"] })
    expect(all(document, '[role="treeitem"]').map(text)).toEqual(["a", "b"])
  })
})
