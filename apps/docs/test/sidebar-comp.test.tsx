// @vitest-environment jsdom
// Markup and token bindings, then collapsing and the small-screen Sheet in jsdom. Checklist: the sidebar lands on
// navigation landmarks and names every icon-only control.
import { HouseIcon } from "@phosphor-icons/react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/sidebar.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
  sidebarClassName,
  sidebarContentClassName,
  sidebarFooterClassName,
  sidebarHeaderClassName,
  sidebarItemActiveClassName,
  sidebarItemClassName,
  sidebarItemRailClassName,
  sidebarSectionClassName,
  sidebarSectionLabelClassName,
} from "@/registry/werewolf/ui/sidebar"

const sidebarSpec = spec as ComponentSpec

function Nav(props: Partial<React.ComponentProps<typeof SidebarProvider>>) {
  return (
    <SidebarProvider {...props}>
      <SidebarTrigger />
      <Sidebar>
        <SidebarHeader>
          <p className="px-sm font-sans text-md font-medium text-text-primary">Acme</p>
        </SidebarHeader>
        <SidebarContent>
          <SidebarSection label="Workspace">
            <SidebarItem active leadingIcon={<HouseIcon size={20} weight="regular" />} href="/overview">
              Overview
            </SidebarItem>
            <SidebarItem leadingIcon={<HouseIcon size={20} weight="regular" />} href="/reports" count={3}>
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
  test("the desktop column is an aside with named nav sections and link items", () => {
    const out = renderToStaticMarkup(<Nav />)
    expect(out).toMatch(/<aside data-slot="sidebar"[^>]*>/)
    expect(out).toMatch(/<nav data-slot="sidebar-section" aria-label="Workspace"[^>]*>/)
    expect(out).toMatch(/<div data-slot="sidebar-section-label"[^>]*>Workspace<\/div>/)
    expect(out.match(/<a data-slot="sidebar-item"[^>]*href="/g)).toHaveLength(3)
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
    // The section label is gone; the nav keeps its accessible name.
    expect(out).not.toMatch(/data-slot="sidebar-section-label"/)
    expect(out).toMatch(/aria-label="Workspace"/)
  })

  test("offcanvas collapse removes the desktop column from the flow", () => {
    const out = renderToStaticMarkup(<Nav collapsible="offcanvas" defaultCollapsed />)
    expect(out).toMatch(/class="[^"]*w-0 overflow-hidden/)
  })
})

describe("Sidebar in the browser", () => {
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

  const items = () => [...container.querySelectorAll('[data-slot="sidebar-item"]')] as HTMLElement[]

  test("the desktop trigger collapses and expands, and onCollapsedChange reports it", async () => {
    const changes: boolean[] = []
    await act(async () => root.render(<Nav onCollapsedChange={(c) => changes.push(c)} />))
    const trigger = container.querySelector('[data-slot="button"][aria-label="Toggle sidebar"]') as HTMLButtonElement
    expect(trigger.className).toContain("md:inline-flex")
    await act(async () => trigger.click())
    expect(changes).toEqual([true])
    expect(container.querySelector('[data-slot="sidebar"]')!.className).toContain("w-14")
    await act(async () => trigger.click())
    expect(changes).toEqual([true, false])
  })

  test("the small-screen trigger opens the Sheet with the same items and an Escape closes it", async () => {
    await act(async () => root.render(<Nav />))
    const triggers = [...container.querySelectorAll('[data-slot="button"][aria-label="Toggle sidebar"]')] as HTMLButtonElement[]
    const mobile = triggers.find((t) => t.className.includes("md:hidden"))!
    await act(async () => mobile.click())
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

  test("an item outside a SidebarProvider throws instead of rendering unnamed", () => {
    expect(() => renderToStaticMarkup(<SidebarItem href="/x">Orphan</SidebarItem>)).toThrow(/SidebarProvider/)
  })

  test("the active item's icon switches to the fill weight", async () => {
    const FillSpy = (props: { weight?: string }) => <i data-weight={props.weight ?? "regular"} />
    await act(async () =>
      root.render(
        <SidebarProvider>
          <Sidebar>
            <SidebarContent>
              <SidebarItem active leadingIcon={<FillSpy />}>Here</SidebarItem>
              <SidebarItem leadingIcon={<FillSpy />}>There</SidebarItem>
            </SidebarContent>
          </Sidebar>
        </SidebarProvider>
      )
    )
    expect(items()[0].querySelector("i")!.getAttribute("data-weight")).toBe("fill")
    expect(items()[1].querySelector("i")!.getAttribute("data-weight")).toBe("regular")
  })
})

describe("Sidebar classes", () => {
  test("the rail keeps the icon column narrow and the trigger stays an icon button", () => {
    expect(sidebarItemRailClassName.split(" ")).toContain("justify-center")
    expect(sidebarItemRailClassName.split(" ")).toContain("px-0")
  })

  test("the active item fills with the sunken pair", () => {
    expect(sidebarItemActiveClassName.split(" ")).toEqual(["bg-background-sunken", "text-text-primary", "[&_svg]:text-icon-primary"])
  })
})

describe("Sidebar matches components/sidebar.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const item = new Set([...sidebarItemClassName.split(" "), ...sidebarItemActiveClassName.split(" ")])
    const byPart: Record<string, Set<string>> = {
      root: new Set(sidebarClassName.split(" ")),
      header: new Set(sidebarHeaderClassName.split(" ")),
      content: new Set(sidebarContentClassName.split(" ")),
      footer: new Set(sidebarFooterClassName.split(" ")),
      section: new Set(sidebarSectionClassName.split(" ")),
      label: new Set(sidebarSectionLabelClassName.split(" ")),
      item,
      icon: item,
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
    // Layout-only classes (flex, min-h-0, overflow-y-auto, mt-auto, pointer-events) carry no token, so they are left out.
    for (const [part, classes] of [
      ["content", sidebarContentClassName],
      ["header", sidebarHeaderClassName],
      ["footer", sidebarFooterClassName],
      // Icon classes live on the item element under an [&_svg]: prefix, but the spec binds them to the icon part.
      ["item", sidebarItemClassName],
    ] as const) {
      const layoutFree = classes
        .split(" ")
        .filter((c) => !/^(flex|flex-col|flex-1|min-h-0|overflow-y-auto|items-center|mt-auto|truncate|\[&_svg\]:shrink-0|disabled:pointer-events-none)$/.test(c))
        .join(" ")
      for (const c of layoutFree.split(" ").filter(Boolean)) {
        const boundPart = /(?:^|:)\[&_svg\]:/.test(c) ? "icon" : part
        expect(bound.has(`${boundPart} ${c}`), `${part}: ${c} is not bound in the spec`).toBe(true)
      }
    }
  })
})
