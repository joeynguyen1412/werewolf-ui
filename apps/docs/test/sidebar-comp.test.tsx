// @vitest-environment jsdom
// Markup and token bindings, then collapsing and the small-screen Sheet in jsdom. Checklist: the sidebar lands on
// one navigation landmark with named groups and names every icon-only control.
import { IconHome, IconHomeFilled } from "@tabler/icons-react"
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/sidebar.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Sidebar,
  SidebarBrand,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
  sidebarClassName,
  sidebarCompactRailClassName,
  sidebarContentClassName,
  sidebarFooterClassName,
  sidebarHeaderClassName,
  sidebarInsetContentClassName,
  sidebarIndicatorClassName,
  sidebarItemActiveClassName,
  sidebarItemClassName,
  sidebarItemRailClassName,
  sidebarItemRailIconClassName,
  sidebarRailClassName,
  sidebarRailPaddingClassName,
  sidebarSectionClassName,
  sidebarSectionLabelClassName,
  sidebarSectionListClassName,
  useSidebar,
} from "@/registry/werewolf/ui/sidebar"

const sidebarSpec = spec as ComponentSpec

// A stand-in for matchMedia at one width: desktop is md and up. Returns the query so a test can change it.
function stubViewport(desktop: boolean) {
  const media = new EventTarget() as MediaQueryList
  Object.defineProperty(media, "matches", { value: desktop, writable: true })
  vi.stubGlobal("matchMedia", vi.fn(() => media))
  return media
}

function Nav(props: Partial<React.ComponentProps<typeof SidebarProvider>>) {
  return (
    <SidebarProvider {...props}>
      <SidebarTrigger />
      <Sidebar>
        <SidebarHeader>
          <p className="px-sm font-sans text-sm font-medium text-text-primary">Acme</p>
        </SidebarHeader>
        <SidebarContent>
          <SidebarSection label="Workspace">
            <SidebarItem active leadingIcon={<IconHome size={20} />} leadingIconOn={<IconHomeFilled size={20} />} href="/overview">
              Overview
            </SidebarItem>
            <SidebarItem leadingIcon={<IconHome size={20} />} href="/reports" count={3}>
              Reports
            </SidebarItem>
          </SidebarSection>
        </SidebarContent>
        <SidebarFooter>
          <SidebarItem href="/settings">Settings</SidebarItem>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  )
}

describe("Sidebar markup", () => {
  test("the desktop column is an aside with one named nav, labelled groups and list items", () => {
    const out = renderToStaticMarkup(<Nav />)
    const doc = new DOMParser().parseFromString(out, "text/html")
    const aside = doc.querySelector("aside")!
    expect(aside.getAttribute("data-slot")).toBe("sidebar")
    // One landmark for the whole content, named by SidebarContent's default label.
    const navs = doc.querySelectorAll("nav")
    expect(navs).toHaveLength(1)
    expect(navs[0].getAttribute("data-slot")).toBe("sidebar-content")
    expect(navs[0].getAttribute("aria-label")).toBe("Main")
    // The section is a group named by its visible heading.
    const group = doc.querySelector('[data-slot="sidebar-section"]')!
    expect(group.tagName).toBe("DIV")
    expect(group.getAttribute("role")).toBe("group")
    const heading = doc.getElementById(group.getAttribute("aria-labelledby")!)!
    expect(heading.getAttribute("data-slot")).toBe("sidebar-section-label")
    expect(heading.textContent).toBe("Workspace")
    // Its items are a list, one item per entry.
    const list = group.querySelector('ul[data-slot="sidebar-section-list"]')!
    expect([...list.children].map((li) => li.tagName)).toEqual(["LI", "LI"])
    expect(list.querySelectorAll('li > a[data-slot="sidebar-item"]')).toHaveLength(2)
    expect(out.match(/<a data-slot="sidebar-item"[^>]*href="/g)).toHaveLength(3)
  })

  test("the content label renames the landmark, and an unnamed section is not a group", () => {
    const out = renderToStaticMarkup(
      <SidebarProvider>
        <Sidebar>
          <SidebarContent label="Project">
            <SidebarSection>
              <SidebarItem href="/a">A</SidebarItem>
              {null}
              {false}
            </SidebarSection>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>
    )
    const doc = new DOMParser().parseFromString(out, "text/html")
    expect(doc.querySelector("nav")!.getAttribute("aria-label")).toBe("Project")
    const section = doc.querySelector('[data-slot="sidebar-section"]')!
    expect(section.hasAttribute("role")).toBe(false)
    // Empty children make no empty list items.
    expect(section.querySelectorAll("li")).toHaveLength(1)
  })

  test("useSidebar is exported and reads the provider state", () => {
    const Probe = () => {
      const { collapsed, collapsible, side } = useSidebar()
      return <i data-state={`${collapsed} ${collapsible} ${side}`} />
    }
    const out = renderToStaticMarkup(<SidebarProvider defaultCollapsed><Probe /></SidebarProvider>)
    expect(out).toMatch(/data-state="true icon left"/)
  })

  test("the active item marks the current page and shows its count in a Badge", () => {
    const out = renderToStaticMarkup(<Nav />)
    expect(out).toMatch(/<a data-slot="sidebar-item" data-active="true" aria-current="page"[^>]*href="\/overview"/)
    expect(out).toMatch(/<span data-slot="sidebar-item-count"[^>]*>3<\/span>/)
  })

  test("an item without href is a button, and the footer sits under a separator", () => {
    const out = renderToStaticMarkup(
      <SidebarProvider>
        <Sidebar>
          <SidebarContent>
            <SidebarItem>A destination</SidebarItem>
          </SidebarContent>
          <SidebarFooter>
            <SidebarItem href="/settings">Settings</SidebarItem>
          </SidebarFooter>
        </Sidebar>
      </SidebarProvider>
    )
    expect(out).toMatch(/<button data-slot="sidebar-item"[^>]*type="button"/)
    expect(out).toMatch(/data-slot="separator"/)
  })

  test("the icon rail hides the labels and names each item in screen-reader text", () => {
    const out = renderToStaticMarkup(<Nav defaultCollapsed />)
    expect(out).toMatch(/data-slot="sidebar-item"[^>]*class="[^"]*justify-center/)
    expect(out).toMatch(/<span class="sr-only">Overview<\/span>/)
    expect(out).toMatch(/<span class="sr-only">Reports \(3\)<\/span>/)
    // The section label is gone; the group keeps its name in aria-label.
    expect(out).not.toMatch(/data-slot="sidebar-section-label"/)
    expect(out).toMatch(/<div data-slot="sidebar-section" role="group" aria-label="Workspace"/)
  })

  test.each([false, true])("asChild keeps the router link and its label when collapsed=%s", (collapsed) => {
    const out = renderToStaticMarkup(
      <SidebarProvider defaultCollapsed={collapsed}>
        <SidebarItem asChild leadingIcon={<IconHome size={20} />} count={3}>
          <a href="/reports">Reports</a>
        </SidebarItem>
      </SidebarProvider>
    )
    const doc = new DOMParser().parseFromString(out, "text/html")
    const item = doc.querySelector('[data-slot="sidebar-item"]')!
    expect(item.tagName).toBe("A")
    expect(item.getAttribute("href")).toBe("/reports")
    expect(item.textContent).toContain("Reports")
    expect(item.querySelector("a")).toBeNull()
  })

  test("an iconless item keeps a visible label on the rail", () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Nav defaultCollapsed />), "text/html")
    const settings = doc.querySelector('[href="/settings"]')!
    expect(settings.querySelector('[data-slot="sidebar-item-label"]')?.textContent).toBe("Settings")
    expect(settings.querySelector(".sr-only")).toBeNull()
  })

  test("the column draws its border only on the edge that faces the content", () => {
    const classes = (side: "left" | "right") => {
      const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Nav side={side} />), "text/html")
      return doc.querySelector('[data-slot="sidebar"]')!.className.split(" ")
    }
    expect(classes("left")).toEqual(expect.arrayContaining(["border-e", "border-border"]))
    expect(classes("left")).not.toContain("border")
    expect(classes("left")).not.toContain("border-s")
    expect(classes("right")).toEqual(expect.arrayContaining(["border-s", "border-border"]))
    expect(classes("right")).not.toContain("border-e")
  })

  test("the rail is one square item wide and pads its parts with spacing-sm", () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Nav defaultCollapsed />), "text/html")
    const has = (selector: string, className: string) =>
      doc.querySelector(selector)!.className.split(" ").includes(className)
    expect(has('[data-slot="sidebar"]', sidebarRailClassName)).toBe(true)
    for (const part of ["sidebar-header", "sidebar-content", "sidebar-footer"]) {
      expect(has(`[data-slot="${part}"]`, "p-sm"), part).toBe(true)
      expect(has(`[data-slot="${part}"]`, "p-md"), part).toBe(false)
    }
    // An item with an icon is square; the iconless footer item keeps its width for its label.
    expect(has('[href="/overview"]', sidebarItemRailIconClassName)).toBe(true)
    expect(has('[href="/settings"]', sidebarItemRailIconClassName)).toBe(false)
  })

  test("every item, open or on the rail, extends its hit area to size-target-min like the group trigger", () => {
    for (const defaultCollapsed of [false, true]) {
      const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Nav defaultCollapsed={defaultCollapsed} />), "text/html")
      const items = [...doc.querySelectorAll('[data-slot="sidebar-item"]')]
      expect(items.length).toBeGreaterThan(0)
      for (const item of items) {
        expect(item.className.split(" "), item.textContent!).toEqual(expect.arrayContaining(["relative", "before:absolute", "before:size-full", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]))
      }
    }
  })

  test("expanded, the parts keep spacing-md and items keep their full width", () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Nav />), "text/html")
    expect(doc.querySelector('[data-slot="sidebar"]')!.className).not.toContain(sidebarRailClassName)
    expect(doc.querySelector('[data-slot="sidebar-content"]')!.className.split(" ")).toContain("p-md")
    expect(doc.querySelector('[href="/overview"]')!.className.split(" ")).not.toContain(sidebarItemRailIconClassName)
  })

  test("offcanvas collapse removes the desktop column from the flow and keyboard navigation", () => {
    const out = renderToStaticMarkup(<Nav collapsible="offcanvas" defaultCollapsed />)
    expect(out).toMatch(/<aside[^>]*class="[^"]*overflow-hidden[^"]*w-0 border-transparent/)
    expect(out).toContain('inert=""')
    expect(out).toContain('aria-hidden="true"')
  })
})

describe("Sidebar in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  const items = () => [...container.querySelectorAll('[data-slot="sidebar-item"]')] as HTMLElement[]

  test("the desktop trigger collapses and expands, and onCollapsedChange reports it", async () => {
    const changes: boolean[] = []
    stubViewport(true)
    await act(async () => root.render(<Nav onCollapsedChange={(c) => changes.push(c)} />))
    const trigger = container.querySelector('[data-slot="button"][aria-label="Toggle sidebar"]') as HTMLButtonElement
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    await act(async () => trigger.click())
    expect(changes).toEqual([true])
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(container.querySelector('[data-slot="sidebar"]')!.className).toContain(sidebarRailClassName)
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull()
    await act(async () => trigger.click())
    expect(changes).toEqual([true, false])
  })

  test("collapsing keeps the open layout until the column has finished narrowing, and opening brings it back at once", async () => {
    stubViewport(true)
    // jsdom computes no styles: give the column the width transition it has in a browser.
    const realStyle = window.getComputedStyle
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const style = realStyle(element, pseudo)
      if (!(element instanceof HTMLElement) || element.dataset.slot !== "sidebar") return style
      return Object.assign(Object.create(style), { transitionProperty: "width", transitionDuration: "0.25s" })
    })
    try {
      await act(async () => root.render(<Nav />))
      const aside = container.querySelector<HTMLElement>('[data-slot="sidebar"]')!
      const trigger = container.querySelector('[data-slot="button"][aria-label="Toggle sidebar"]') as HTMLButtonElement
      // The visible label of the first item; on the rail it moves to the Tooltip and to screen readers.
      const label = () => container.querySelector('[href="/overview"] [data-slot="sidebar-item-label"]')
      await act(async () => trigger.click())
      // The column narrows at once, but its contents keep the open layout while the edge moves over them.
      expect(aside.className).toContain(sidebarRailClassName)
      expect(label()).not.toBeNull()
      await act(async () => aside.dispatchEvent(Object.assign(new Event("transitionend"), { propertyName: "width" })))
      expect(label()).toBeNull()
      await act(async () => trigger.click())
      expect(label()).not.toBeNull()
    } finally {
      vi.mocked(window.getComputedStyle).mockRestore()
    }
  })

  test("the small-screen trigger opens the Sheet with the same items and an Escape closes it", async () => {
    stubViewport(false)
    const changed = vi.fn()
    await act(async () => root.render(<Nav onCollapsedChange={changed} />))
    const mobile = container.querySelector('[data-slot="button"][aria-label="Toggle sidebar"]') as HTMLButtonElement
    expect(mobile.getAttribute("aria-expanded")).toBe("false")
    await act(async () => mobile.click())
    expect(changed).not.toHaveBeenCalled()
    expect(mobile.getAttribute("aria-expanded")).toBe("true")
    const sheet = document.querySelector('[data-slot="sheet-content"]') as HTMLElement
    expect(sheet).not.toBeNull()
    expect(sheet.getAttribute("data-side")).toBe("left")
    expect(sheet.querySelectorAll('[data-slot="sidebar-item"]')).toHaveLength(3)
    expect(sheet.querySelector('[data-slot="sheet-title"]')!.className).toContain("sr-only")
    await act(async () => {
      sheet.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull()
  })

  test("a disabled button item can't be pressed; a link item is not disabled", async () => {
    let pressed = 0
    await act(async () =>
      root.render(
        <SidebarProvider>
          <Sidebar>
            <SidebarContent>
              <SidebarItem disabled onClick={() => pressed++}>
                Locked
              </SidebarItem>
            </SidebarContent>
          </Sidebar>
        </SidebarProvider>
      )
    )
    const item = items()[0] as HTMLButtonElement
    expect(item.disabled).toBe(true)
    await act(async () => item.click())
    expect(pressed).toBe(0)
    const out = renderToStaticMarkup(<Nav />)
    expect(out).not.toMatch(/aria-disabled="true"/)
  })

  test.each([false, true])("disabled links suppress navigation and handlers with asChild=%s", async (asChild) => {
    const pressed = vi.fn()
    await act(async () => root.render(
      <SidebarProvider>
        {asChild ? (
          <SidebarItem asChild disabled onClick={pressed}>
            <a href="#locked" onClick={pressed}>Locked</a>
          </SidebarItem>
        ) : <SidebarItem href="#locked" disabled onClick={pressed}>Locked</SidebarItem>}
      </SidebarProvider>
    ))
    const item = items()[0]
    const click = new MouseEvent("click", { bubbles: true, cancelable: true })
    await act(async () => item.dispatchEvent(click))
    expect(pressed).not.toHaveBeenCalled()
    expect(click.defaultPrevented).toBe(true)
    expect(item.getAttribute("aria-disabled")).toBe("true")
    expect(item.getAttribute("href")).toBeNull()
    expect(item.tabIndex).toBe(-1)
  })

  test("trigger click handlers compose with toggling and can prevent it", async () => {
    const clicked = vi.fn()
    const changed = vi.fn()
    await act(async () => root.render(
      <SidebarProvider onCollapsedChange={changed}>
        <SidebarTrigger onClick={clicked} />
      </SidebarProvider>
    ))
    const trigger = container.querySelector("button")!
    await act(async () => trigger.click())
    expect(clicked).toHaveBeenCalledOnce()
    expect(changed).toHaveBeenCalledWith(true)
    await act(async () => root.render(
      <SidebarProvider onCollapsedChange={changed}>
        <SidebarTrigger onClick={(event) => event.preventDefault()} />
      </SidebarProvider>
    ))
    await act(async () => trigger.click())
    expect(changed).toHaveBeenCalledOnce()
  })

  test("a disabled router adapter keeps its required destination but cannot activate", async () => {
    const pressed = vi.fn()
    function RouterLink({ href, ...props }: React.ComponentProps<"a">) {
      if (href === undefined) throw new Error("A router link needs its destination")
      return <a {...props} href={href} />
    }
    await act(async () => root.render(
      <SidebarProvider>
        <SidebarItem asChild disabled>
          <RouterLink href="#locked" onClick={pressed}>Locked</RouterLink>
        </SidebarItem>
      </SidebarProvider>
    ))
    const item = items()[0]
    const click = new MouseEvent("click", { bubbles: true, cancelable: true })
    await act(async () => item.dispatchEvent(click))
    expect(pressed).not.toHaveBeenCalled()
    expect(click.defaultPrevented).toBe(true)
    expect(item.tabIndex).toBe(-1)
  })

  test("the mobile Sheet shows full labels after desktop collapse and returns focus on close", async () => {
    stubViewport(false)
    await act(async () => root.render(<Nav defaultCollapsed />))
    const mobile = container.querySelector('[aria-label="Toggle sidebar"]') as HTMLButtonElement
    await act(async () => { mobile.focus(); mobile.click() })
    const sheet = document.querySelector('[data-slot="sheet-content"]')!
    expect(sheet.querySelector('[data-slot="sidebar-section-label"]')?.textContent).toBe("Workspace")
    expect(sheet.querySelector('[data-slot="sidebar-item-label"]')?.textContent).toBe("Overview")
    await act(async () => sheet.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
    expect(document.activeElement).toBe(mobile)
  })

  test("without a brand the mobile Sheet puts its close button in a row above the content, and it closes the Sheet", async () => {
    stubViewport(false)
    await act(async () => root.render(<Nav />))
    const mobile = container.querySelector('[aria-label="Toggle sidebar"]') as HTMLButtonElement
    await act(async () => { mobile.focus(); mobile.click() })
    const sheet = document.querySelector('[data-slot="sheet-content"]')!
    expect(sheet.querySelector('[data-slot="sheet-close-button"]')).toBeNull()
    const header = sheet.querySelector('[data-slot="sidebar-sheet-header"]')!
    const content = sheet.querySelector('[data-slot="sidebar-content"]')!
    // The header row comes before the content, so nothing in the content can sit under the button.
    expect(header.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const close = header.querySelector<HTMLButtonElement>('[aria-label="Close sidebar"]')!
    await act(async () => close.click())
    await act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull()
    expect(document.activeElement).toBe(mobile)
  })

  test("sheetTitle names the mobile Sheet and shows beside its close button", async () => {
    stubViewport(false)
    await act(async () =>
      root.render(
        <SidebarProvider>
          <SidebarTrigger />
          <Sidebar sheetTitle="Components">
            <SidebarContent>
              <SidebarSection label="Forms">
                <SidebarItem href="/components/input">Input</SidebarItem>
              </SidebarSection>
            </SidebarContent>
          </Sidebar>
        </SidebarProvider>
      )
    )
    const mobile = container.querySelector('[aria-label="Toggle sidebar"]') as HTMLButtonElement
    await act(async () => mobile.click())
    const sheet = document.querySelector('[data-slot="sheet-content"]')!
    const header = sheet.querySelector('[data-slot="sidebar-sheet-header"]')!
    expect(header.querySelector('[data-slot="sidebar-sheet-title"]')?.textContent).toBe("Components")
    expect(header.querySelector('[aria-label="Close sidebar"]')).not.toBeNull()
    expect(sheet.querySelector('[data-slot="sheet-title"]')?.textContent).toBe("Components")
  })

  test("using an item in the mobile Sheet closes it, also for a router link that prevents the default", async () => {
    stubViewport(false)
    await act(async () =>
      root.render(
        <SidebarProvider>
          <SidebarTrigger />
          <Sidebar>
            <SidebarContent>
              <SidebarSection label="Workspace">
                <SidebarItem asChild>
                  <a href="/reports" onClick={(event) => event.preventDefault()}>Reports</a>
                </SidebarItem>
              </SidebarSection>
            </SidebarContent>
          </Sidebar>
        </SidebarProvider>
      )
    )
    const mobile = container.querySelector('[aria-label="Toggle sidebar"]') as HTMLButtonElement
    await act(async () => mobile.click())
    const sheet = document.querySelector('[data-slot="sheet-content"]')!
    const link = sheet.querySelector('[data-slot="sidebar-item"]') as HTMLAnchorElement
    await act(async () => link.click())
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull()
  })

  test("the mobile Sheet closes when the viewport becomes desktop", async () => {
    const media = stubViewport(false)
    await act(async () => root.render(<Nav />))
    const mobile = container.querySelector('[aria-label="Toggle sidebar"]') as HTMLButtonElement
    await act(async () => mobile.click())
    expect(document.querySelector('[data-slot="sheet-content"]')).not.toBeNull()
    Object.defineProperty(media, "matches", { value: true })
    await act(async () => media.dispatchEvent(new Event("change")))
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull()
  })

  test("the trigger is one button, so a caller's id and ref land on one element", async () => {
    const ref = React.createRef<HTMLButtonElement>()
    await act(async () => root.render(
      <SidebarProvider>
        <SidebarTrigger id="nav-toggle" ref={ref} data-testid="toggle" />
      </SidebarProvider>
    ))
    expect(document.querySelectorAll("#nav-toggle")).toHaveLength(1)
    expect(document.querySelectorAll('[data-testid="toggle"]')).toHaveLength(1)
    expect(ref.current).toBe(document.getElementById("nav-toggle"))
  })

  test("on a fixed sidebar the trigger only shows below md", async () => {
    await act(async () => root.render(<SidebarProvider collapsible="none"><SidebarTrigger /></SidebarProvider>))
    expect(container.querySelectorAll("button")).toHaveLength(1)
    expect(container.querySelector("button")!.className.split(" ")).toContain("md:hidden")
    await act(async () => root.render(<SidebarProvider collapsible="icon"><SidebarTrigger /></SidebarProvider>))
    expect(container.querySelector("button")!.className.split(" ")).not.toContain("md:hidden")
  })

  test("a rich label and count stay readable in the rail tooltip", async () => {
    await act(async () => root.render(
      <SidebarProvider defaultCollapsed>
        <SidebarItem href="#reports" leadingIcon={<IconHome size={20} />} count={3}>
          <strong>Reports</strong>
        </SidebarItem>
      </SidebarProvider>
    ))
    await act(async () => items()[0].focus())
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe("Reports (3)")
  })

  test("a disabled rail item stays out of the tab order but its Tooltip opens on hover", async () => {
    vi.useFakeTimers()
    try {
      await act(async () => root.render(
        <SidebarProvider defaultCollapsed>
          <SidebarItem href="#locked" disabled leadingIcon={<IconHome size={20} />}>
            Locked
          </SidebarItem>
        </SidebarProvider>
      ))
      const item = items()[0]
      expect(item.tabIndex).toBe(-1)
      expect(item.className.split(" ")).toContain("pointer-events-none")
      // The wrapper hosts the Tooltip trigger and keeps pointer events.
      const host = container.querySelector<HTMLElement>('[data-slot="sidebar-item-tooltip-host"]')!
      expect(host.contains(item)).toBe(true)
      expect(host.className.split(" ")).not.toContain("pointer-events-none")
      expect(host.hasAttribute("tabindex")).toBe(false)
      const move = new MouseEvent("pointermove", { bubbles: true })
      Object.defineProperty(move, "pointerType", { value: "mouse" })
      await act(async () => host.dispatchEvent(move))
      await act(async () => vi.advanceTimersByTime(2000))
      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe("Locked")
    } finally {
      vi.useRealTimers()
    }
  })

  test("an enabled rail item needs no tooltip host", async () => {
    await act(async () => root.render(
      <SidebarProvider defaultCollapsed>
        <SidebarItem href="#open" leadingIcon={<IconHome size={20} />}>Open</SidebarItem>
      </SidebarProvider>
    ))
    expect(container.querySelector('[data-slot="sidebar-item-tooltip-host"]')).toBeNull()
  })

  test("an item outside a SidebarProvider throws instead of rendering unnamed", () => {
    expect(() => renderToStaticMarkup(<SidebarItem href="/x">Orphan</SidebarItem>)).toThrow(/SidebarProvider/)
  })

  test("the active item shows leadingIconOn and fades out leadingIcon", async () => {
    const OffSpy = () => <i data-variant="outline" />
    const OnSpy = () => <i data-variant="filled" />
    await act(async () =>
      root.render(
        <SidebarProvider>
          <Sidebar>
            <SidebarContent>
              <SidebarItem active leadingIcon={<OffSpy />} leadingIconOn={<OnSpy />}>Here</SidebarItem>
              <SidebarItem leadingIcon={<OffSpy />} leadingIconOn={<OnSpy />}>There</SidebarItem>
            </SidebarContent>
          </Sidebar>
        </SidebarProvider>
      )
    )
    // Both icons stay mounted so they can cross-fade; the hidden one sits at opacity-0.
    const shown = (item: Element) => [...item.querySelectorAll("i")].filter((icon) => !icon.parentElement!.classList.contains("opacity-0")).map((icon) => icon.getAttribute("data-variant"))
    expect(shown(items()[0])).toEqual(["filled"])
    expect(shown(items()[1])).toEqual(["outline"])
    expect(items()[0].querySelector('[data-slot="sidebar-item-icons"]')!.className.split(" ")).toEqual(expect.arrayContaining(["grid", "*:col-start-1", "*:row-start-1", "*:transition-opacity"]))
  })
})

describe("Sidebar server markup", () => {
  function Branded({ variant, ...props }: Partial<React.ComponentProps<typeof SidebarProvider>> & { variant?: "default" | "panel" }) {
    return (
      <SidebarProvider {...props}>
        <Sidebar variant={variant}>
          <SidebarHeader>
            <SidebarBrand name="Acme" />
          </SidebarHeader>
          <SidebarContent>
            <SidebarSection label="Workspace">
              <SidebarGroup label="Projects" leadingIcon={<IconHome size={20} />} defaultOpen>
                <SidebarItem href="/projects">All projects</SidebarItem>
              </SidebarGroup>
              <SidebarItem active leadingIcon={<IconHome size={20} />} href="/overview" count={3}>
                Overview
              </SidebarItem>
            </SidebarSection>
          </SidebarContent>
          <SidebarFooter>
            <SidebarItem leadingIcon={<IconHome size={20} />} href="/settings">Settings</SidebarItem>
          </SidebarFooter>
        </Sidebar>
      </SidebarProvider>
    )
  }

  const classesOf = (doc: Document, selector: string) => doc.querySelector(selector)!.className.split(" ")

  test.each(["default", "panel"] as const)("%s with a brand renders open at md and up, with the rail only below md", (variant) => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Branded variant={variant} />), "text/html")
    const aside = classesOf(doc, '[data-slot="sidebar"]')
    expect(aside).not.toContain(sidebarRailClassName)
    expect(aside).toContain(sidebarCompactRailClassName)
    expect(aside).toContain("w-panel-sidebar")
    expect(aside.some((c) => c.startsWith("md:[&>*]:min-w-"))).toBe(true)
    expect(aside.some((c) => c.startsWith("[&>*]:min-w-"))).toBe(false)
    expect(doc.querySelector('[data-slot="sidebar"]')!.hasAttribute("data-compact")).toBe(true)
    for (const part of ["sidebar-header", "sidebar-content", "sidebar-footer"]) {
      const classes = classesOf(doc, `[data-slot="${part}"]`)
      expect(classes, part).toContain("p-md")
      expect(classes, part).not.toContain("p-sm")
      expect(classes, part).toContain("max-md:in-data-compact:p-sm")
    }
  })

  test("the brand and the items keep their open markup, hidden or squared only by max-md classes", () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Branded />), "text/html")
    const logo = doc.querySelector('[data-slot="sidebar-logo"]')!
    expect(logo).not.toBeNull()
    expect(logo.className.split(" ")).toContain("max-md:in-data-compact:hidden")
    const name = [...doc.querySelectorAll('[data-slot="sidebar-brand"] span')].find((node) => node.textContent === "Acme")!
    expect(name.className.split(" ")).not.toContain("sr-only")
    expect(name.className.split(" ")).toContain("max-md:in-data-compact:sr-only")
    const item = doc.querySelector('[href="/overview"]')!
    expect(item.className.split(" ")).not.toContain("px-0")
    expect(item.className.split(" ")).toEqual(expect.arrayContaining(["max-md:in-data-compact:size-element-md", "max-md:in-data-compact:justify-center"]))
    const label = item.querySelector('[data-slot="sidebar-item-label"]')!
    expect(label.className.split(" ")).not.toContain("sr-only")
    expect(label.className.split(" ")).toContain("max-md:in-data-compact:sr-only")
    expect(item.querySelector('[data-slot="sidebar-item-count"]')!.className.split(" ")).toContain("max-md:in-data-compact:sr-only")
    expect(doc.querySelector('[data-slot="sidebar-section-label"]')!.className.split(" ")).toContain("max-md:in-data-compact:hidden")
    const group = doc.querySelector('[data-slot="sidebar-group-trigger"]')!
    expect(group.className.split(" ")).not.toContain("justify-center")
    expect(group.className.split(" ")).toContain("max-md:in-data-compact:w-element-md")
    expect(doc.querySelector('[data-slot="sidebar-group-content"]')!.className.split(" ")).toContain("max-md:in-data-compact:hidden")
  })

  test("a collapsed brand sidebar still renders the rail at every width", () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Branded defaultCollapsed />), "text/html")
    expect(classesOf(doc, '[data-slot="sidebar"]')).toContain(sidebarRailClassName)
    expect(classesOf(doc, '[data-slot="sidebar-content"]')).toContain("p-sm")
    expect(doc.querySelector('[data-slot="sidebar-logo"]')).toBeNull()
  })

  test("a sidebar without a brand has no compact rail", () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Nav />), "text/html")
    expect(doc.querySelector('[data-slot="sidebar"]')!.hasAttribute("data-compact")).toBe(false)
    expect(classesOf(doc, '[data-slot="sidebar"]')).not.toContain(sidebarCompactRailClassName)
  })
})

describe("Sidebar classes", () => {
  test("item padding grows with the corner, and the rail item stays square", () => {
    const pad = "max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))"
    const open = renderToStaticMarkup(
      <SidebarProvider>
        <Sidebar>
          <SidebarContent>
            <SidebarSection label="Workspace">
              <SidebarGroup label="Navigation" leadingIcon={<IconHome size={20} />} open>
                <SidebarItem>Overview</SidebarItem>
              </SidebarGroup>
            </SidebarSection>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>
    )
    expect(open).toContain(`--sidebar-item-pad:${pad}`)
    expect(open).toContain("padding-inline:var(--sidebar-item-pad)")
    expect(open).toContain("before:left-(--sidebar-rail)")
    expect(open).toContain("calc(var(--sidebar-item-pad) + var(--size-icon-lg) / 2 - var(--spacing-md))")
    const rail = renderToStaticMarkup(
      <SidebarProvider defaultCollapsed>
        <Sidebar>
          <SidebarContent>
            <SidebarItem leadingIcon={<IconHome size={20} />}>Overview</SidebarItem>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>
    )
    const item = new DOMParser().parseFromString(rail, "text/html").querySelector('[data-slot="sidebar-item"]')!
    expect(item.getAttribute("style") ?? "").not.toContain("padding-inline")
    expect(item.className).toContain("px-0")
  })

  test("the rail keeps the icon column narrow and the trigger stays an icon button", () => {
    expect(sidebarItemRailClassName.split(" ")).toContain("justify-center")
    expect(sidebarItemRailClassName.split(" ")).toContain("px-0")
  })

  test("items fade hover over duration-fast and hide the default outline before the focus ring", () => {
    const classes = sidebarItemClassName.split(" ")
    expect(classes).toEqual(expect.arrayContaining(["not-data-active:hover:overlay-hover", "active:overlay-pressed"]))
    // The current item takes no hover layer, so moving across the list never flickers over its fill.
    expect(classes).not.toContain("hover:overlay-hover")
    expect(classes).toEqual(expect.arrayContaining(["transition-control", "duration-fast", "ease-standard"]))
    // transition-colors would fade the focus ring in from the text color.
    expect(classes).not.toContain("transition-colors")
    expect(classes.indexOf("outline-hidden")).toBeGreaterThan(-1)
    expect(classes.indexOf("outline-hidden")).toBeLessThan(classes.indexOf("focus-visible:focus-ring"))
  })

  test("the rail width and padding follow the md control height and spacing-sm tokens", () => {
    expect(sidebarRailClassName).toBe("w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]")
    expect(sidebarRailPaddingClassName).toBe("p-sm")
    expect(sidebarItemRailIconClassName).toBe("size-element-md")
  })

  test("the active item fills with the muted accent pair and the accent icon", () => {
    expect(sidebarItemActiveClassName.split(" ")).toEqual(["bg-accent-muted", "text-text-on-muted", "[&_svg]:text-icon-accent", "in-data-indicator:bg-transparent"])
  })

  test("a section's list keeps the section gap", () => {
    expect(sidebarSectionListClassName).toBe(sidebarSectionClassName)
  })
})

describe("Sidebar matches components/sidebar.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const item = new Set(sidebarItemClassName.split(" "))
    const active = new Set(sidebarItemActiveClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      root: new Set(sidebarClassName.split(" ")),
      header: new Set(sidebarHeaderClassName.split(" ")),
      content: new Set(sidebarContentClassName.split(" ")),
      footer: new Set(sidebarFooterClassName.split(" ")),
      section: new Set(sidebarSectionClassName.split(" ")),
      label: new Set(sidebarSectionLabelClassName.split(" ")),
      item,
      // The hit area is the item's own ::before, so its classes sit on the item.
      hitArea: item,
      icon: item,
      current: active,
      currentIcon: active,
      indicator: new Set(sidebarIndicatorClassName.split(" ")),
      inset: new Set(sidebarInsetContentClassName.split(" ")),
    }
    const missing = bindingsFor(sidebarSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every token class on the parts comes from a binding", () => {
    const bound = new Set(bindingsFor(sidebarSpec, {}).map((b) => `${b.part} ${b.className}`))
    const check = (part: string, classes: string) => {
      for (const c of classes.split(" ")) expect(bound.has(`${part} ${c}`), `${part}: ${c} is not bound in the spec`).toBe(true)
    }
    check("label", sidebarSectionLabelClassName)
    // The hand-off to the sliding fill clears a color, so it carries no token.
    for (const c of sidebarItemActiveClassName.split(" ").filter((c) => c !== "in-data-indicator:bg-transparent")) {
      const part = c.startsWith("[&_svg]:") ? "currentIcon" : "current"
      expect(bound.has(`${part} ${c}`), `active: ${c} is not bound in the spec`).toBe(true)
    }
    // Layout-only classes (relative, flex, min-h-0, overflow-y-auto, mt-auto, pointer-events) carry no token, so they are left out.
    for (const [part, classes] of [
      ["content", sidebarContentClassName],
      ["header", sidebarHeaderClassName],
      ["footer", sidebarFooterClassName],
      // Icon classes live on the item element under an [&_svg]: prefix, but the spec binds them to the icon part.
      ["item", sidebarItemClassName],
    ] as const) {
      const layoutFree = classes
        .split(" ")
        .filter((c) => !/^(relative|flex|flex-col|flex-1|min-h-0|overflow-y-auto|items-center|mt-auto|truncate|\[&_svg\]:shrink-0|disabled:pointer-events-none|outline-hidden|transition-control|before:(?:absolute|top-1\/2|left-1\/2|size-full|-translate-1\/2))$/.test(c))
        .join(" ")
      for (const c of layoutFree.split(" ").filter(Boolean)) {
        const boundPart = c.startsWith("before:") ? "hitArea" : /(?:^|:)\[&_svg\]:/.test(c) ? "icon" : part
        expect(bound.has(`${boundPart} ${c}`), `${part}: ${c} is not bound in the spec`).toBe(true)
      }
    }
  })
})
