// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { IconLayoutGrid } from "@tabler/icons-react"
import { Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarHeader, SidebarItem, SidebarProvider } from "@/registry/werewolf/ui/sidebar"

let container: HTMLDivElement
let root: Root
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const media = new EventTarget()
  Object.assign(media, { matches: true })
  vi.stubGlobal("matchMedia", vi.fn(() => media))
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1024)
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(768)
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.getAttribute("data-slot") === "sidebar-group-trigger"
      ? new DOMRect(400, 200, 32, 32)
      : new DOMRect(0, 0, 224, 160)
  })
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function Nav({ side = "left" }: { side?: "left" | "right" }) {
  return <SidebarProvider defaultCollapsed defaultValue="overview" side={side}>
    <Sidebar variant="panel">
      <SidebarHeader><SidebarBrand name="Workspace" /></SidebarHeader>
      <SidebarContent>
        <SidebarGroup label="Projects" leadingIcon={<IconLayoutGrid size={20} />}>
          <SidebarItem value="all-projects">All projects</SidebarItem>
          <SidebarItem value="archived" disabled>Archived</SidebarItem>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  </SidebarProvider>
}

async function pointer(element: Element, type: "pointerover" | "pointerout", relatedTarget?: Element) {
  const event = new MouseEvent(type, { bubbles: true, relatedTarget })
  Object.assign(event, { pointerType: "mouse" })
  await act(async () => element.dispatchEvent(event))
}

test.each(["left", "right"] as const)("%s panel rail opens its submenu toward the page on hover without taking focus", async (side) => {
  await act(async () => root.render(<Nav side={side} />))
  const trigger = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
  await act(async () => trigger.focus())
  await pointer(trigger, "pointerover")
  const submenu = document.querySelector('[data-slot="sidebar-submenu"]')!
  expect(submenu).not.toBeNull()
  expect(submenu.getAttribute("data-side")).toBe(side === "left" ? "right" : "left")
  expect(submenu.textContent).toContain("All projects")
  expect(document.activeElement).toBe(trigger)
  expect(container.querySelector("aside")?.getAttribute("data-collapsed")).toBe("true")
})

test("moving into the flyout keeps it open, and selecting an item closes it without expanding the rail", async () => {
  await act(async () => root.render(<Nav />))
  const trigger = container.querySelector('[data-slot="sidebar-group-trigger"]')!
  await pointer(trigger, "pointerover")
  const submenu = document.querySelector('[data-slot="sidebar-submenu"]')!
  vi.useFakeTimers()
  await pointer(trigger, "pointerout", submenu)
  await pointer(submenu, "pointerover", trigger)
  await act(async () => vi.advanceTimersByTime(500))
  expect(document.querySelector('[data-slot="sidebar-submenu"]')).not.toBeNull()
  const item = submenu.querySelector<HTMLButtonElement>('[data-value="all-projects"]')!
  await act(async () => item.click())
  expect(document.querySelector('[data-slot="sidebar-submenu"]')).toBeNull()
  expect(container.querySelector("aside")?.getAttribute("data-collapsed")).toBe("true")
})

test("leaving the trigger and flyout closes it after the crossing grace period", async () => {
  await act(async () => root.render(<Nav />))
  const trigger = container.querySelector('[data-slot="sidebar-group-trigger"]')!
  await pointer(trigger, "pointerover")
  vi.useFakeTimers()
  await pointer(trigger, "pointerout")
  await act(async () => vi.advanceTimersByTime(500))
  expect(document.querySelector('[data-slot="sidebar-submenu"]')).toBeNull()
})

test("keyboard activation enters the flyout, and Escape closes it and returns focus", async () => {
  await act(async () => root.render(<Nav />))
  const trigger = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
  await act(async () => {
    trigger.focus()
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    trigger.click()
  })
  const submenu = document.querySelector<HTMLElement>('[data-slot="sidebar-submenu"]')!
  expect(document.activeElement).toBe(submenu.querySelector('[data-value="all-projects"]'))
  await act(async () => submenu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))
  await act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
  expect(document.querySelector('[data-slot="sidebar-submenu"]')).toBeNull()
  expect(document.activeElement).toBe(trigger)
})

test("clicking a hovered group keeps the flyout open and focuses its destinations", async () => {
  await act(async () => root.render(<Nav />))
  const trigger = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
  await pointer(trigger, "pointerover")
  await act(async () => trigger.click())
  const submenu = document.querySelector('[data-slot="sidebar-submenu"]')!
  expect(submenu).not.toBeNull()
  expect(document.activeElement).toBe(submenu.querySelector('[data-value="all-projects"]'))
  expect(container.querySelector("aside")?.getAttribute("data-collapsed")).toBe("true")
})

test.each([false, true])("first activation focuses the first link destination, including mixed content (%s)", async (withButton) => {
  await act(async () => root.render(<SidebarProvider defaultCollapsed><Sidebar variant="panel"><SidebarContent>
    <SidebarGroup label="Projects" leadingIcon={<IconLayoutGrid size={20} />}>
      <SidebarItem href="/projects">All projects</SidebarItem>
      {withButton && <SidebarItem value="recent">Recent projects</SidebarItem>}
    </SidebarGroup>
  </SidebarContent></Sidebar></SidebarProvider>))
  const trigger = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
  await act(async () => { trigger.focus(); trigger.click() })
  const submenu = document.querySelector('[data-slot="sidebar-submenu"]')!
  expect(document.activeElement).toBe(submenu.querySelector('[href="/projects"]'))
})
