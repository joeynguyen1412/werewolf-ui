"use client"

import Link from "next/link"
import * as React from "react"
import { usePathname } from "next/navigation"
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
import { GROUP_ICONS } from "@/lib/group-icons"
import { isActive, type NavGroup } from "@/lib/nav"
import { Badge } from "@/registry/werewolf/ui/badge"
import { LinkPending, NavPendingContent, usePendingHref } from "@/components/nav-pending"
import { CanvasPanel, PanelCrop } from "@/components/canvas-panel"
import { DocsPageBar } from "@/components/sticky-page-bar"
import { DocsCrumb } from "@/components/docs-crumb"

// The docs pages' sidebar and content panel, laid out like a Pro app screen: the sidebar sits on the gray canvas
// with the header, and the page is one panel on bg-background-page lifted off it (globals.css, data-canvas). The
// components library uses the same shell (Joey, 2026-11-03): each component group is a collapsible group with its icon
// and its components inside, the index (`barePaths`) has its cards straight on the canvas, and a component page is
// one panel like a docs page.
// The measured header height keeps both the desktop rail and mobile menu below it.
export function DocsShell({
  nav,
  label,
  menuLabel,
  copyPage,
  loadingLabel = "Loading page",
  footer,
  overview,
  barePaths = [],
  sheetTitle,
  article = false,
  crumbLabel,
  children,
}: {
  nav: NavGroup[]
  label: string
  menuLabel: string
  /** The Copy page button. On docs pages it sits in the sticky bar with the page name. */
  copyPage?: React.ReactNode
  loadingLabel?: string
  footer?: React.ReactNode
  /** A first link above the groups, with its icon: the components index. */
  overview?: { title: string; href: string; icon: React.ReactNode }
  /** Pages whose content sits straight on the canvas, with no panel: the components index. */
  barePaths?: string[]
  /** The section's name beside the close button of the phone sheet: Docs or Components. */
  sheetTitle?: string
  article?: boolean
  crumbLabel?: string
  children: React.ReactNode
}) {
  // Unprefixed English URLs are rewritten to /en on the server. Use the public path in both renders.
  const pathname = (usePathname() ?? "/").replace(/^\/en(?=\/|$)/, "") || "/"
  return (
    <SidebarProvider collapsible="none">
      <div className="md:flex">
        <div
          data-slot="docs-bar"
          className={`sticky top-[var(--site-header-height,8rem)] z-sticky flex h-element-lg items-center gap-sm pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:hidden ${article ? "bg-background-page" : "bg-background-sunken"}`}
        >
          <SidebarTrigger label={menuLabel} />
          {crumbLabel ? (
            <DocsCrumb section={sheetTitle ?? label} label={crumbLabel} />
          ) : (
            <span className="text-sm font-medium text-text-secondary">{label}</span>
          )}
          <div data-slot="docs-bar-end" className="ms-auto flex shrink-0 items-center gap-sm empty:hidden" />
        </div>
        <div className="hidden md:sticky md:top-[var(--site-header-height,8rem)] md:block md:pl-safe-left md:h-[calc(100dvh-var(--site-header-height,8rem))] md:shrink-0">
          <DocsSidebar
            nav={nav}
            label={label}
            pathname={pathname}
            footer={footer}
            overview={overview}
            sheetTitle={sheetTitle}
            matchPage={article}
          />
        </div>
        {article ? (
          <div data-slot="docs-article" data-docs-content="" className="min-w-0 flex-1 pl-safe-left pr-safe-right max-md:isolate md:pl-0">
            <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
            <PanelCrop className="bg-background-page" />
          </div>
        ) : barePaths.includes(pathname) ? (
          <div data-canvas="" data-docs-content="" className="min-w-0 flex-1 pl-safe-left pr-safe-right max-md:isolate md:pl-0">
            <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
            <PanelCrop />
          </div>
        ) : (
          <CanvasPanel belowBar data-docs-content="" className="min-w-0 flex-1 pl-safe-left pr-safe-right md:me-sm md:pl-0">
            {copyPage ? (
              <DocsPageBar actions={copyPage}>
                <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
              </DocsPageBar>
            ) : (
              <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
            )}
          </CanvasPanel>
        )}
      </div>
    </SidebarProvider>
  )
}

function DocsSidebar({
  nav,
  label,
  pathname,
  footer,
  overview,
  sheetTitle,
  matchPage = false,
}: {
  nav: NavGroup[]
  label: string
  pathname: string
  footer?: React.ReactNode
  overview?: { title: string; href: string; icon: React.ReactNode }
  sheetTitle?: string
  /** Docs articles sit on the page color, so the rail matches it. Library pages keep the sunken canvas. */
  matchPage?: boolean
}) {
  // Component groups collapse, with their icon; the docs pages' groups are plain sections.
  const groups = nav.filter((group) => group.group)
  const sections = nav.filter((group) => !group.group)
  // A clicked page is current while it loads. A page from elsewhere (the top nav) leaves the mark where it is.
  const pending = usePendingHref()
  const shown = pending !== null && nav.some((group) => group.items.some((item) => isActive(item.href, pending))) ? pending : pathname
  // A component group opens when one of its pages is open, and stays as the reader leaves it.
  const current = nav.find((group) => group.group && group.items.some((item) => isActive(item.href, shown)))?.label
  const [open, setOpen] = React.useState<string[]>(current ? [current] : [])
  // Opening another group's page opens that group too (state adjusted while rendering, not in an effect).
  const [opened, setOpened] = React.useState(current)
  if (current !== opened) {
    setOpened(current)
    if (current && !open.includes(current)) setOpen([...open, current])
  }
  const link = (item: { title: string; href: string; trailing?: string }, icon?: React.ReactNode) => (
    <SidebarItem key={item.href} asChild active={isActive(item.href, shown)} leadingIcon={icon} className={item.trailing ? "[&_[data-slot=sidebar-item-label]]:flex-1" : undefined}>
      <Link href={item.href} prefetch>
        {item.trailing ? (
          <span className="flex items-center justify-between gap-sm">
            {item.title}
            <Badge data-slot="nav-trailing" size="sm">
              {item.trailing}
            </Badge>
          </span>
        ) : (
          item.title
        )}
        <LinkPending href={item.href} />
      </Link>
    </SidebarItem>
  )
  return (
    <Sidebar inset sheetTitle={sheetTitle} className={matchPage ? "bg-background-page [--ring-offset-color:var(--color-background-page)]" : "bg-background-sunken [--ring-offset-color:var(--color-background-sunken)]"}>
      <SidebarContent label={label}>
        {(overview || groups.length > 0) && (
          <SidebarSection>
            {overview && link(overview, overview.icon)}
            {groups.map((group) => (
              <SidebarGroup
                key={group.label}
                label={group.label}
                leadingIcon={React.createElement(GROUP_ICONS[group.group!], { size: 20, "aria-hidden": true })}
                open={open.includes(group.label)}
                onOpenChange={(next) => setOpen((labels) => (next ? [...labels, group.label] : labels.filter((label) => label !== group.label)))}
              >
                {group.items.map((item) => link(item))}
              </SidebarGroup>
            ))}
          </SidebarSection>
        )}
        {sections.map((group) => (
          <SidebarSection key={group.label} label={group.label}>
            {group.items.map((item) => link(item))}
          </SidebarSection>
        ))}
      </SidebarContent>
      {/* Hidden below md because a theme sheet opened here would stack on the site menu. */}
      {footer && <SidebarFooter className="hidden md:flex">{footer}</SidebarFooter>}
    </Sidebar>
  )
}
