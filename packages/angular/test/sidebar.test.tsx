import { describe, test } from "vitest"
import { IconChartLine, IconHome, IconHomeFilled, IconLayoutGrid, IconSettings } from "@tabler/icons-react"

import * as RS from "@/registry/werewolf/ui/sidebar"
import { Button as RButton } from "@/registry/werewolf/ui/button"
import { sameAsReact, sameOnPage } from "./helpers/from-react"

const IGNORE = /^(?:style|tabindex|data-orientation|data-state|aria-controls)$/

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
      await sameOnPage(<RS.SidebarProvider defaultValue="overview" {...provider}>
          <RS.SidebarTrigger />
          <RS.Sidebar {...sidebar}>
            <RS.SidebarHeader>{brand && <RS.SidebarBrand name="Workspace" />}</RS.SidebarHeader>
            <RS.SidebarContent>{reactItems()}</RS.SidebarContent>
            <RS.SidebarFooter><RButton variant="secondary">Invite</RButton></RS.SidebarFooter>
          </RS.Sidebar>
          <RS.SidebarInset><p>Page</p></RS.SidebarInset>
        </RS.SidebarProvider>, { ignore: IGNORE })
    })

  test("server markup", async () => {
    await sameAsReact(<RS.SidebarProvider defaultValue="reports">
        <RS.Sidebar><RS.SidebarContent label="Docs">{reactItems()}</RS.SidebarContent></RS.Sidebar>
      </RS.SidebarProvider>, { ignore: IGNORE })
  })
})
