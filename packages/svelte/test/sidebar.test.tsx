import { describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"
import { IconChartLine, IconHome, IconHomeFilled, IconLayoutGrid, IconSettings } from "@tabler/icons-react"

import * as RS from "@/registry/werewolf/ui/sidebar"
import { Button as RButton } from "@/registry/werewolf/ui/button"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const IGNORE = /^(?:style|tabindex|data-orientation|data-state|aria-controls)$/

const imports = [
  ui("sidebar", "SidebarProvider", "Sidebar", "SidebarInset", "SidebarHeader", "SidebarBrand", "SidebarContent", "SidebarFooter", "SidebarSection", "SidebarGroup", "SidebarItem", "SidebarTrigger"),
  ui("button", "Button"),
  ...["home", "home-filled", "chart-line", "layout-grid", "settings"].map(
    (name) => `import Icon${name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase())} from "@tabler/icons-svelte-runes/icons/${name}"`,
  ),
]

const svelteItems = `
  <SidebarSection label="Workspace">
    <SidebarItem value="overview">
      {#snippet leadingIcon()}<IconHome size={20} />{/snippet}
      {#snippet leadingIconOn()}<IconHomeFilled size={20} />{/snippet}
      Overview
    </SidebarItem>
    <SidebarItem value="reports">{#snippet leadingIcon()}<IconChartLine size={20} />{/snippet}Reports</SidebarItem>
    <SidebarGroup label="Projects" defaultOpen>
      {#snippet leadingIcon()}<IconLayoutGrid size={20} />{/snippet}
      <SidebarItem value="all">All projects</SidebarItem>
      <SidebarItem value="recent" disabled>Recent</SidebarItem>
    </SidebarGroup>
  </SidebarSection>
  <SidebarSection label="Account">
    <SidebarItem value="settings" count={2}>{#snippet leadingIcon()}<IconSettings size={20} />{/snippet}Settings</SidebarItem>
    <SidebarItem href="/help">Help</SidebarItem>
  </SidebarSection>`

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
        sv(
          imports,
          `<SidebarProvider defaultValue="overview" {...provider}>
            <SidebarTrigger />
            <Sidebar {...sidebar}>
              <SidebarHeader>{#if brand}<SidebarBrand name="Workspace" />{/if}</SidebarHeader>
              <SidebarContent>${svelteItems}</SidebarContent>
              <SidebarFooter><Button variant="secondary">Invite</Button></SidebarFooter>
            </Sidebar>
            <SidebarInset><p>Page</p></SidebarInset>
          </SidebarProvider>`,
          "let { provider, sidebar, brand } = $props()",
        ),
        { props: { provider, sidebar, brand }, ignore: IGNORE },
      )
    })

  test("server markup", async () => {
    await expectParity(
      <RS.SidebarProvider defaultValue="reports">
        <RS.Sidebar><RS.SidebarContent label="Docs">{reactItems()}</RS.SidebarContent></RS.Sidebar>
      </RS.SidebarProvider>,
      sv(imports, `<SidebarProvider defaultValue="reports"><Sidebar><SidebarContent label="Docs">${svelteItems}</SidebarContent></Sidebar></SidebarProvider>`),
      { ignore: IGNORE },
    )
  })
})

describe("Sidebar behavior", () => {
  const app = sv(
    imports,
    `<SidebarProvider bind:value bind:collapsed><SidebarTrigger /><Sidebar><SidebarContent>${svelteItems}</SidebarContent></Sidebar></SidebarProvider><output>{value}|{collapsed}</output>`,
    `let value = $state("overview")\nlet collapsed = $state(false)`,
  )

  test("an item selects its value, and the trigger collapses the sidebar", async () => {
    const { host, destroy } = await mountSvelte(app)
    await tick()
    const reports = host.querySelector<HTMLButtonElement>('[data-slot="sidebar-item"][data-value="reports"]')!
    reports.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("reports|false")
    expect(reports.getAttribute("aria-current")).toBe("page")
    host.querySelector<HTMLButtonElement>('[aria-label="Toggle sidebar"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("reports|true")
    expect(host.querySelector('[data-slot="sidebar"]')!.hasAttribute("data-collapsed")).toBe(true)
    destroy()
  })

  test("a disabled item does nothing", async () => {
    const { host, destroy } = await mountSvelte(app)
    host.querySelector<HTMLButtonElement>('[data-value="recent"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("overview|false")
    destroy()
  })

  test("a group opens and closes", async () => {
    const changes: boolean[] = []
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<SidebarProvider><Sidebar><SidebarContent><SidebarSection><SidebarGroup label="Projects" defaultOpen {onOpenChange}>{#snippet leadingIcon()}<IconLayoutGrid size={20} />{/snippet}<SidebarItem value="all">All projects</SidebarItem></SidebarGroup></SidebarSection></SidebarContent></Sidebar></SidebarProvider>`,
        "let { onOpenChange } = $props()",
      ),
      { onOpenChange: (open: boolean) => changes.push(open) },
    )
    const trigger = host.querySelector<HTMLButtonElement>('[data-slot="sidebar-group-trigger"]')!
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    trigger.click()
    flushSync()
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(changes).toEqual([false])
    destroy()
  })
})
