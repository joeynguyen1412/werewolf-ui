"use client"

import Link from "next/link"
import * as React from "react"
import { usePathname } from "next/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
} from "@/registry/werewolf/ui/sidebar"
import { isActive, type NavGroup } from "@/lib/nav"
import { LinkPending, NavPendingContent } from "@/components/nav-pending"
import { CanvasPanel } from "@/components/canvas-panel"

// The docs pages' sidebar and content panel, laid out like a Pro app screen: the sidebar sits on the gray canvas
// with the header, and the page is one panel on bg-background-page lifted off it (globals.css, data-canvas). The components library (/components) has no sidebar: its groups are the
// BottomNav there.
// The measured header height keeps both the desktop rail and mobile menu below it.
export function DocsShell({
  nav,
  label,
  menuLabel,
  copyPage,
  loadingLabel = "Loading page",
  footer,
  children,
}: {
  nav: NavGroup[]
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
  return (
    <SidebarProvider collapsible="none">
      <div className="md:flex">
        <div className="sticky top-[var(--site-header-height,8rem)] z-sticky flex h-element-lg items-center gap-sm bg-background-sunken pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:hidden">
          <SidebarTrigger label={menuLabel} />
          <span className="text-sm font-medium text-text-secondary">{label}</span>
        </div>
        <div className="hidden md:sticky md:top-[var(--site-header-height,8rem)] md:block md:pl-safe-left md:h-[calc(100dvh-var(--site-header-height,8rem))] md:shrink-0">
          <DocsSidebar
            nav={nav}
            label={label}
            pathname={pathname}
            footer={footer}
          />
        </div>
        <CanvasPanel className="min-w-0 flex-1 pl-safe-left pr-safe-right md:me-sm md:pl-0">
          <div className="flex justify-end px-md pt-md md:px-xl">{copyPage}</div>
          <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
        </CanvasPanel>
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
    <Sidebar inset className="bg-background-sunken [--ring-offset-color:var(--color-background-sunken)]">
      <SidebarContent label={label}>
        {nav.map((group) => (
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
      {/* Below md the site menu holds the mode, theme and language, so the docs sheet leaves them out: a theme sheet
          opened from here would stack on it. */}
      {footer && <SidebarFooter className="hidden md:flex">{footer}</SidebarFooter>}
    </Sidebar>
  )
}
