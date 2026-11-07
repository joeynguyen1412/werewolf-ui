import { el, type AttrValue, type JsxNode } from "@/lib/jsx-lite"
import type { Values } from "@/lib/previews"

const icon = (name: string) => el(name, { size: 20 })

function sidebarPreviewShell(values: Values, sidebar: JsxNode, collapsible?: AttrValue): JsxNode[] {
  return [el("SidebarProvider", { side: values.side, collapsible, defaultValue: "overview", defaultCollapsed: values.defaultCollapsed === true || undefined },
    el("div", { className: "flex min-h-[32rem] w-full overflow-hidden rounded-container border border-border bg-background-surface" },
      sidebar,
      el("div", { className: "flex min-w-0 flex-1 flex-col gap-lg p-lg" },
        el("div", { className: "flex flex-col gap-xs" },
          el("p", { className: "text-xs text-text-secondary" }, "Workspace"),
          el("p", { className: "text-heading-3 text-text-primary" }, "Overview"),
        ),
        el("div", { className: "flex flex-1 items-center justify-center rounded-container border border-border bg-background-surface p-md text-center text-sm text-text-secondary" }, "Your content appears here."),
      ),
    ),
  )]
}

export function sidebarDefaultPreview(values: Values): JsxNode[] {
  const numericCount = Number(values.count)
  const count = values.count === "" || Number.isNaN(numericCount) ? undefined : numericCount
  const sidebar = el("Sidebar", { className: values.side === "right" ? "order-2 h-auto" : "h-auto" },
    el("SidebarHeader", { className: "border-b border-border" }, el("SidebarBrand", { name: String(values.name || "Workspace") })),
    el("SidebarContent", { className: "[&_ul]:gap-sm" },
      el("SidebarSection", { label: String(values.label || "Workspace") },
        el("SidebarItem", { value: "overview", count, leadingIcon: icon("IconHome"), leadingIconOn: icon("IconHomeFilled") }, "Overview"),
        el("SidebarItem", { value: "reports", leadingIcon: icon("IconChartLine") }, "Reports"),
        el("SidebarItem", { value: "settings", disabled: values.disabled === true || undefined, leadingIcon: icon("IconSettings") }, "Settings"),
      ),
      el("SidebarSection", { label: "Account" }, el("SidebarItem", { value: "profile", leadingIcon: icon("IconUser") }, "Profile")),
    ),
  )
  return sidebarPreviewShell(values, sidebar, values.collapsible)
}

export function sidebarPanelPreview(values: Values): JsxNode[] {
  const item = (title: string, iconName: string, props: Record<string, AttrValue> = {}) => el("SidebarItem", { value: title.toLowerCase().replaceAll(" ", "-"), leadingIcon: icon(iconName), ...props }, title)
  const sidebar = el("Sidebar", { variant: "panel", className: values.side === "right" ? "order-2 h-auto" : "h-auto" },
    el("SidebarHeader", { className: "border-b border-border" }, el("SidebarBrand", { name: String(values.name || "Workspace") })),
    el("SidebarContent", { className: "[&_ul]:gap-sm" },
      el("SidebarSection", {},
        item("Overview", "IconHome", { leadingIconOn: icon("IconHomeFilled") }),
        item("Activity", "IconChartLine"),
      ),
      el("SidebarSection", { label: String(values.label || "Workspace") },
        el("SidebarGroup", { label: "Projects", leadingIcon: icon("IconLayoutGrid"), defaultOpen: values.defaultOpen !== false },
          el("SidebarItem", { value: "all-projects" }, "All projects"),
          el("SidebarItem", { value: "recent-projects" }, "Recent projects"),
          el("SidebarItem", { value: "archived-projects", disabled: values.disabled === true || undefined }, "Archived projects"),
        ),
        el("SidebarGroup", { label: "Library", leadingIcon: icon("IconList") },
          el("SidebarItem", { value: "documents" }, "Documents"),
          el("SidebarItem", { value: "assets" }, "Assets"),
        ),
        item("Labels", "IconTag"),
      ),
    ),
    el("SidebarFooter", {}, item("Settings", "IconSettings"), item("Your account", "IconUser")),
  )
  return sidebarPreviewShell(values, sidebar)
}
