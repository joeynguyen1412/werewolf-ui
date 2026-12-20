import { afterEach, describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"
import { IconChartLine, IconHome, IconHomeFilled, IconLayoutGrid, IconSettings } from "@tabler/icons-react"
import * as VI from "@tabler/icons-vue"

import * as RS from "@/registry/werewolf/ui/sidebar"
import * as VS from "@/registry/werewolf/vue/ui/sidebar"
import { Button as RButton } from "@/registry/werewolf/ui/button"
import { Button as VButton } from "@/registry/werewolf/vue/ui/button"
import { expectClientParity, expectParity } from "./helpers/parity"

const IGNORE = /^(?:style|tabindex|data-orientation|data-state|aria-controls)$/

afterEach(() => {
  document.body.innerHTML = ""
})

const vueItems = () => [
  h(VS.SidebarSection, { label: "Workspace" }, () => [
    h(VS.SidebarItem, { value: "overview" }, { default: () => "Overview", "leading-icon": () => h(VI.IconHome, { size: 20 }), "leading-icon-on": () => h(VI.IconHomeFilled, { size: 20 }) }),
    h(VS.SidebarItem, { value: "reports" }, { default: () => "Reports", "leading-icon": () => h(VI.IconChartLine, { size: 20 }) }),
    h(VS.SidebarGroup, { label: "Projects", defaultOpen: true }, { default: () => [h(VS.SidebarItem, { value: "all" }, () => "All projects"), h(VS.SidebarItem, { value: "recent", disabled: true }, () => "Recent")], "leading-icon": () => h(VI.IconLayoutGrid, { size: 20 }) }),
  ]),
  h(VS.SidebarSection, { label: "Account" }, () => [
    h(VS.SidebarItem, { value: "settings", count: 2 }, { default: () => "Settings", "leading-icon": () => h(VI.IconSettings, { size: 20 }) }),
    h(VS.SidebarItem, { href: "/help" }, () => "Help"),
  ]),
]
const reactItems = () => (
  <>
    <RS.SidebarSection label="Workspace">
      <RS.SidebarItem value="overview" leadingIcon={<IconHome size={20} />} leadingIconOn={<IconHomeFilled size={20} />}>Overview</RS.SidebarItem>
      <RS.SidebarItem value="reports" leadingIcon={<IconChartLine size={20} />}>Reports</RS.SidebarItem>
      <RS.SidebarGroup label="Projects" leadingIcon={<IconLayoutGrid size={20} />} defaultOpen>
        <RS.SidebarItem value="all">All projects</RS.SidebarItem>
        <RS.SidebarItem value="recent" disabled>Recent</RS.SidebarItem>
      </RS.SidebarGroup>
    </RS.SidebarSection>
    <RS.SidebarSection label="Account">
      <RS.SidebarItem value="settings" leadingIcon={<IconSettings size={20} />} count={2}>Settings</RS.SidebarItem>
      <RS.SidebarItem href="/help">Help</RS.SidebarItem>
    </RS.SidebarSection>
  </>
)

const cases = [
  { name: "default", provider: {}, sidebar: {}, brand: false },
  { name: "brand, panel", provider: {}, sidebar: { variant: "panel" as const }, brand: true },
  { name: "inset, right", provider: { side: "right" as const }, sidebar: { inset: true }, brand: true },
  { name: "icon rail", provider: { defaultCollapsed: true }, sidebar: {}, brand: false },
  { name: "panel rail", provider: { defaultCollapsed: true }, sidebar: { variant: "panel" as const }, brand: true },
  { name: "offcanvas collapsed", provider: { collapsible: "offcanvas" as const, defaultCollapsed: true }, sidebar: { sheetTitle: "Menu" }, brand: false },
  { name: "fixed", provider: { collapsible: "none" as const }, sidebar: {}, brand: false },
]

describe("Sidebar", () => {
  for (const { name, provider, sidebar, brand } of cases)
    test(name, async () => {
      await expectClientParity(
        <RS.SidebarProvider defaultValue="overview" {...provider}>
          <RS.SidebarTrigger />
          <RS.Sidebar {...sidebar}>
            <RS.SidebarHeader>{brand && <RS.SidebarBrand name="Workspace" />}</RS.SidebarHeader>
            <RS.SidebarContent>{reactItems()}</RS.SidebarContent>
            <RS.SidebarFooter><RButton variant="secondary">Invite</RButton></RS.SidebarFooter>
          </RS.Sidebar>
          <RS.SidebarInset><p>Page</p></RS.SidebarInset>
        </RS.SidebarProvider>,
        VS.SidebarProvider,
        { defaultValue: "overview", ...provider },
        {
          default: () => [
            h(VS.SidebarTrigger),
            h(VS.Sidebar, sidebar, () => [
              h(VS.SidebarHeader, null, () => (brand ? [h(VS.SidebarBrand, { name: "Workspace" })] : [])),
              h(VS.SidebarContent, null, vueItems),
              h(VS.SidebarFooter, null, () => h(VButton, { variant: "secondary" }, () => "Invite")),
            ]),
            h(VS.SidebarInset, null, () => h("p", "Page")),
          ],
        },
        { ignore: IGNORE },
      )
    })
  test("server markup", async () => {
    await expectParity(
      <RS.SidebarProvider defaultValue="reports">
        <RS.Sidebar><RS.SidebarContent label="Docs">{reactItems()}</RS.SidebarContent></RS.Sidebar>
      </RS.SidebarProvider>,
      VS.SidebarProvider,
      { defaultValue: "reports" },
      { default: () => h(VS.Sidebar, null, () => h(VS.SidebarContent, { label: "Docs" }, vueItems)) },
      { ignore: IGNORE },
    )
  })
})

describe("Sidebar behavior", () => {
  test("an item selects its value, and the trigger collapses the sidebar", async () => {
    const wrapper = mount(VS.SidebarProvider, {
      props: { defaultValue: "overview" },
      slots: { default: () => [h(VS.SidebarTrigger), h(VS.Sidebar, null, () => h(VS.SidebarContent, null, vueItems))] },
      attachTo: document.body,
    })
    await flushPromises()
    const reports = document.querySelector<HTMLButtonElement>('[data-slot="sidebar-item"][data-value="reports"]')!
    reports.click()
    await nextTick()
    expect(wrapper.emitted("update:value")).toEqual([["reports"]])
    expect(reports.getAttribute("aria-current")).toBe("page")
    document.querySelector<HTMLButtonElement>('[aria-label="Toggle sidebar"]')!.click()
    await nextTick()
    expect(wrapper.emitted("update:collapsed")).toEqual([[true]])
    expect(document.querySelector('[data-slot="sidebar"]')!.hasAttribute("data-collapsed")).toBe(true)
    wrapper.unmount()
  })
  test("a disabled item does nothing", async () => {
    const wrapper = mount(VS.SidebarProvider, {
      props: { defaultValue: "overview" },
      slots: { default: () => h(VS.Sidebar, null, () => h(VS.SidebarContent, null, vueItems)) },
      attachTo: document.body,
    })
    await flushPromises()
    document.querySelector<HTMLButtonElement>('[data-value="recent"]')!.click()
    await nextTick()
    expect(wrapper.emitted("update:value")).toBeUndefined()
    wrapper.unmount()
  })
  test("a group opens and closes", async () => {
    const wrapper = mount(VS.SidebarProvider, {
      slots: { default: () => h(VS.Sidebar, null, () => h(VS.SidebarContent, null, vueItems)) },
      attachTo: document.body,
    })
    await flushPromises()
    const trigger = document.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    trigger.click()
    await flushPromises()
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    wrapper.unmount()
  })
})
