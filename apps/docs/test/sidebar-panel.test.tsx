// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { IconHome } from "@tabler/icons-react"
import {
  Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarHeader,
  SidebarItem, SidebarProvider, SidebarSection,
} from "@/registry/werewolf/ui/sidebar"

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const media = new EventTarget()
  Object.assign(media, { matches: true })
  vi.stubGlobal("matchMedia", vi.fn(() => media))
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

function Panel({ variant = "panel", collapsible = "icon" }: { variant?: "default" | "panel"; collapsible?: "icon" | "offcanvas" } = {}) {
  return (
    <SidebarProvider collapsible={collapsible}>
      <Sidebar variant={variant}>
        <SidebarHeader><SidebarBrand name="Workspace" /></SidebarHeader>
        <SidebarContent>
          <SidebarSection label="Build">
            <SidebarGroup label="Projects" leadingIcon={<IconHome size={20} />} defaultOpen>
              <SidebarItem href="/projects">All projects</SidebarItem>
            </SidebarGroup>
          </SidebarSection>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}

test.each(["default", "panel"] as const)("%s: the toggle replaces the logo on the collapsed rail and the logo returns on expansion", async (variant) => {
  await act(async () => root.render(<Panel variant={variant} />))
  const sidebar = container.querySelector('aside[data-slot="sidebar"]')!
  const brand = sidebar.querySelector('[data-slot="sidebar-brand"]')!
  const toggle = brand.querySelector<HTMLButtonElement>("button")!
  expect(brand.querySelector('[data-slot="sidebar-logo"]')).not.toBeNull()
  expect(toggle.getAttribute("aria-expanded")).toBe("true")
  await act(async () => toggle.click())
  expect(sidebar.getAttribute("data-collapsed")).toBe("true")
  expect(sidebar.className).toContain("calc(var(--size-element-md)+2*var(--spacing-sm)")
  expect(brand.querySelector('[data-slot="sidebar-logo"]')).toBeNull()
  expect(brand.querySelector("button")).toBe(toggle)
  expect(toggle.getAttribute("aria-label")).toBe("Expand sidebar")
  await act(async () => toggle.click())
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
  expect(brand.querySelector('[data-slot="sidebar-logo"]')).not.toBeNull()
  expect(sidebar.querySelector('[href="/projects"]')).not.toBeNull()
})

test("default nested destinations are removed from the rail and restored through their group", async () => {
  await act(async () => root.render(<Panel variant="default" />))
  const sidebar = container.querySelector('aside[data-slot="sidebar"]')!
  const toggle = sidebar.querySelector<HTMLButtonElement>('[data-slot="sidebar-brand"] button')!
  await act(async () => toggle.click())
  expect(sidebar.querySelector('[href="/projects"]')).toBeNull()
  const group = sidebar.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
  expect(group.getAttribute("aria-label")).toBe("Projects")
  await act(async () => group.click())
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
  expect(sidebar.querySelector('[href="/projects"]')).not.toBeNull()
})

test.each(["default", "panel"] as const)("%s: the mobile rail opens the sheet and its header toggle closes it and restores focus", async (variant) => {
  const media = new EventTarget()
  Object.assign(media, { matches: false })
  vi.stubGlobal("matchMedia", vi.fn(() => media))
  await act(async () => root.render(<Panel variant={variant} />))
  const opener = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-brand"] button')!
  expect(container.querySelector('[data-slot="sidebar-logo"]')).toBeNull()
  await act(async () => { opener.focus(); opener.click() })
  const dialog = document.querySelector('[role="dialog"]')!
  expect(dialog).not.toBeNull()
  expect(dialog.querySelector('[data-slot="sidebar-logo"]')).not.toBeNull()
  expect(dialog.querySelector('[href="/projects"]')).not.toBeNull()
  expect(dialog.querySelector('[data-slot="sheet-close-button"]')).toBeNull()
  const close = dialog.querySelector<HTMLButtonElement>('[aria-label="Close sidebar"]')!
  await act(async () => close.click())
  await act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(document.activeElement).toBe(opener)
})

test("a branded offcanvas sidebar keeps its internal recovery button accessible", async () => {
  await act(async () => root.render(<Panel variant="default" collapsible="offcanvas" />))
  const sidebar = container.querySelector('aside[data-slot="sidebar"]')!
  const toggle = sidebar.querySelector<HTMLButtonElement>('[data-slot="sidebar-brand"] button')!
  await act(async () => toggle.click())
  expect(sidebar.hasAttribute("inert")).toBe(false)
  expect(sidebar.getAttribute("aria-hidden")).not.toBe("true")
  await act(async () => toggle.click())
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
})

const WorkspaceHeader = React.memo(function WorkspaceHeader() {
  return <SidebarHeader><SidebarBrand name="Workspace" /></SidebarHeader>
})

test("an extracted brand header retains the default sidebar's mobile opener", async () => {
  const media = new EventTarget()
  Object.assign(media, { matches: false })
  vi.stubGlobal("matchMedia", vi.fn(() => media))
  await act(async () => root.render(<SidebarProvider><Sidebar><WorkspaceHeader /></Sidebar></SidebarProvider>))
  const sidebar = container.querySelector("aside")!
  expect(sidebar.className.split(" ")).toContain("flex")
  expect(sidebar.querySelector('[data-slot="sidebar-logo"]')).toBeNull()
  const opener = sidebar.querySelector<HTMLButtonElement>('[aria-label="Expand sidebar"]')!
  await act(async () => opener.click())
  expect(document.querySelector('[role="dialog"] [aria-label="Close sidebar"]')).not.toBeNull()
})

test("an extracted brand header retains the offcanvas recovery toggle", async () => {
  await act(async () => root.render(<SidebarProvider collapsible="offcanvas" defaultCollapsed><Sidebar><WorkspaceHeader /></Sidebar></SidebarProvider>))
  const sidebar = container.querySelector("aside")!
  expect(sidebar.hasAttribute("inert")).toBe(false)
  expect(sidebar.querySelector('[data-slot="sidebar-logo"]')).toBeNull()
  await act(async () => sidebar.querySelector<HTMLButtonElement>('[aria-label="Expand sidebar"]')!.click())
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
  expect(sidebar.querySelector('[data-slot="sidebar-logo"]')).not.toBeNull()
})

test.each(["default", "panel"] as const)("%s preserves a user-closed disclosure across collapse and expansion", async (variant) => {
  await act(async () => root.render(<Panel variant={variant} />))
  const group = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
  await act(async () => group.click())
  expect(group.getAttribute("aria-expanded")).toBe("false")
  const toggle = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-brand"] button')!
  await act(async () => toggle.click())
  await act(async () => toggle.click())
  expect(container.querySelector('[data-slot="sidebar-group-trigger"]')?.getAttribute("aria-expanded")).toBe("false")
  expect(container.querySelector('[href="/projects"]')).toBeNull()
})

test("controlled disclosure requests a change and waits for its supplied open prop", async () => {
  const change = vi.fn()
  const nav = (open: boolean) => <SidebarProvider><Sidebar variant="panel"><SidebarContent>
    <SidebarGroup label="Projects" leadingIcon={<IconHome size={20} />} open={open} onOpenChange={change}>
      <SidebarItem value="projects">All projects</SidebarItem>
    </SidebarGroup>
  </SidebarContent></Sidebar></SidebarProvider>
  await act(async () => root.render(nav(true)))
  const group = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
  await act(async () => group.click())
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
  expect(group.getAttribute("aria-expanded")).toBe("true")
  await act(async () => root.render(nav(false)))
  expect(group.getAttribute("aria-expanded")).toBe("false")
})
