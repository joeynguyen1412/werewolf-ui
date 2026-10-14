// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import sidebarSpec from "../../../components/sidebar.spec.json"
import { scopeComponents } from "@/lib/example-scope"
import { renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewTree } from "@/lib/previews"
import type { ComponentSpec } from "@/lib/spec"
import { Sidebar, SidebarContent, SidebarItem, SidebarProvider } from "@/registry/werewolf/ui/sidebar"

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

test.each(["default", "panel"])("%s preview selects a clicked button without changing the URL", async (variant) => {
  const spec = sidebarSpec as ComponentSpec
  const tree = previewTree(spec, { ...defaultValues(controlsFor(spec)), variant })
  await act(async () => root.render(<>{renderJsx(tree, { components: scopeComponents })}</>))
  const items = [...container.querySelectorAll<HTMLElement>('[data-slot="sidebar-item"]')]
  expect(items.every((item) => item.tagName === "BUTTON" && !item.hasAttribute("href"))).toBe(true)
  const url = window.location.href
  await act(async () => items[1].click())
  expect(items[1].getAttribute("aria-current")).toBe("page")
  expect(container.querySelectorAll('[data-slot="sidebar-item"][aria-current="page"]')).toHaveLength(1)
  expect(window.location.href).toBe(url)
  await act(async () => items[0].click())
  expect(items[0].getAttribute("aria-current")).toBe("page")
  expect(items[1].hasAttribute("aria-current")).toBe(false)
})

function Selection({ value, onValueChange }: { value?: string; onValueChange?: (value: string) => void }) {
  return <SidebarProvider value={value} defaultValue="overview" onValueChange={onValueChange}>
    <Sidebar><SidebarContent>
      <SidebarItem value="overview">Overview</SidebarItem>
      <SidebarItem value="reports">Reports</SidebarItem>
      <SidebarItem value="settings" disabled>Settings</SidebarItem>
    </SidebarContent></Sidebar>
  </SidebarProvider>
}

test("controlled selection requests one change and waits for the supplied value", async () => {
  const change = vi.fn()
  await act(async () => root.render(<Selection value="overview" onValueChange={change} />))
  const items = container.querySelectorAll<HTMLButtonElement>('[data-slot="sidebar-item"]')
  await act(async () => items[1].click())
  expect(change).toHaveBeenCalledExactlyOnceWith("reports")
  expect(items[0].getAttribute("aria-current")).toBe("page")
  expect(items[1].hasAttribute("aria-current")).toBe(false)
  await act(async () => root.render(<Selection value="reports" onValueChange={change} />))
  expect(items[1].getAttribute("aria-current")).toBe("page")
})

test("disabled destinations do not change selection", async () => {
  const change = vi.fn()
  await act(async () => root.render(<Selection onValueChange={change} />))
  const items = container.querySelectorAll<HTMLButtonElement>('[data-slot="sidebar-item"]')
  await act(async () => items[2].click())
  expect(change).not.toHaveBeenCalled()
  expect(items[0].getAttribute("aria-current")).toBe("page")
  expect(items[2].hasAttribute("aria-current")).toBe(false)
})

test("nested selections stay independent across separate sidebar examples", async () => {
  const spec = sidebarSpec as ComponentSpec
  const defaults = defaultValues(controlsFor(spec))
  const trees = ["default", "panel"].flatMap((variant) => previewTree(spec, { ...defaults, variant }))
  await act(async () => root.render(<>{renderJsx(trees, { components: scopeComponents })}</>))
  const sidebars = container.querySelectorAll("aside")
  const nested = sidebars[1].querySelector<HTMLButtonElement>('[data-value="all-projects"]')!
  await act(async () => nested.click())
  expect(nested.getAttribute("aria-current")).toBe("page")
  expect(sidebars[1].querySelectorAll('[aria-current="page"]')).toHaveLength(1)
  expect(sidebars[0].querySelector('[aria-current="page"]')?.getAttribute("data-value")).toBe("overview")
})
