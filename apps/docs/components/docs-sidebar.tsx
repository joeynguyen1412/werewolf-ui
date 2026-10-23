"use client"

import Link from "next/link"
import * as React from "react"
import { usePathname } from "next/navigation"
import {
  IconChartBar,
  IconClick,
  IconCompass,
  IconForms,
  IconLayout,
  IconMessage,
  IconMessages,
  IconStack2,
  type TablerIcon,
} from "@tabler/icons-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
} from "@/registry/werewolf/ui/sidebar"
import { isActive, type ComponentGroup, type NavGroup } from "@/lib/nav"
import { parsePathname } from "@/lib/i18n"
import { LinkPending, NavPendingContent } from "@/components/nav-pending"

// One icon per component category, 20px like every navigation icon in the docs sidebar.
const GROUP_ICONS: Record<ComponentGroup, TablerIcon> = {
  Actions: IconClick,
  Forms: IconForms,
  Overlays: IconStack2,
  Navigation: IconCompass,
  Layout: IconLayout,
  "Data display": IconChartBar,
  Feedback: IconMessage,
  Chat: IconMessages,
}

// The measured header height keeps both the desktop rail and mobile menu below it.
export function DocsShell({
  nav,
  componentNav,
  componentLabel,
  componentMenuLabel,
  label,
  menuLabel,
  copyPage,
  loadingLabel = "Loading page",
  footer,
  children,
}: {
  nav: NavGroup[]
  componentNav: NavGroup[]
  componentLabel: string
  componentMenuLabel: string
  label: string
  menuLabel: string
  /** The Copy page button, shown top right above every docs and component page. */
  copyPage: React.ReactNode
  loadingLabel?: string
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  // Unprefixed English URLs are rewritten to /en on the server. Use the public path in both renders.
  const pathname = (usePathname() ?? "/").replace(/^\/en(?=\/|$)/, "") || "/"
  const path = parsePathname(pathname).path
  const isComponents = path === "/components" || path.startsWith("/components/")
  return (
    <SidebarProvider collapsible="none">
      <div className="md:flex">
        <div className="sticky top-[var(--site-header-height,8rem)] z-sticky flex h-element-lg items-center gap-sm border-b border-border bg-background-page pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:hidden">
          <SidebarTrigger label={isComponents ? componentMenuLabel : menuLabel} />
          <span className="text-sm font-medium text-text-secondary">{isComponents ? componentLabel : label}</span>
        </div>
        <div className="hidden md:sticky md:top-[var(--site-header-height,8rem)] md:block md:pl-safe-left md:h-[calc(100dvh-var(--site-header-height,8rem))] md:shrink-0">
          <DocsSidebar
            nav={isComponents ? componentNav : nav}
            label={isComponents ? componentLabel : label}
            pathname={pathname}
            footer={footer}
          />
        </div>
        <div className="min-w-0 flex-1 pl-safe-left pr-safe-right md:pl-0">
          <div className="flex justify-end px-md pt-md md:px-xl">{copyPage}</div>
          <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
        </div>
      </div>
    </SidebarProvider>
  )
}

function DocsSidebar({
  nav,
  label,
  pathname,
  footer,
}: {
  nav: NavGroup[]
  label: string
  pathname: string
  footer?: React.ReactNode
}) {
  return (
    <Sidebar>
      <SidebarContent label={label}>
        {nav.map((group) => group.group ? (
          <ComponentSection key={group.label} group={group} pathname={pathname} />
        ) : (
          <SidebarSection key={group.label} label={group.label}>
            {group.items.map((item) => (
              <SidebarItem key={item.href} asChild active={isActive(item.href, pathname)}>
                <Link href={item.href} prefetch>
                  {item.title}
                  <LinkPending href={item.href} />
                </Link>
              </SidebarItem>
            ))}
          </SidebarSection>
        ))}
      </SidebarContent>
      {footer && <SidebarFooter>{footer}</SidebarFooter>}
    </Sidebar>
  )
}

// A component category: the registry SidebarGroup (icon, label, caret, indented items, flyout on a rail) with the
// category's icon. Controlled open, so the group of the current page opens on navigation and stays as the user
// left the others.
function ComponentSection({ group, pathname }: { group: NavGroup; pathname: string }) {
  const active = group.items.some((item) => isActive(item.href, pathname))
  const [open, setOpen] = React.useState(active)
  React.useEffect(() => {
    if (active) setOpen(true)
  }, [active, pathname])
  const Icon = GROUP_ICONS[group.group!]
  return (
    <SidebarGroup
      label={group.label}
      leadingIcon={<Icon size={20} aria-hidden />}
      open={open}
      onOpenChange={setOpen}
    >
      {group.items.map((item) => (
        <SidebarItem key={item.href} asChild active={isActive(item.href, pathname)}>
          <Link href={item.href} prefetch>
            {item.title}
            <LinkPending href={item.href} />
          </Link>
        </SidebarItem>
      ))}
    </SidebarGroup>
  )
}
