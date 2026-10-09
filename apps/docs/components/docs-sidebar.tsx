"use client"

import Link from "next/link"
import * as React from "react"
import { usePathname } from "next/navigation"
import { CaretDownIcon } from "@phosphor-icons/react"

import {
  Sidebar,
  SidebarContent,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
} from "@/registry/werewolf/ui/sidebar"
import { isActive, type NavGroup } from "@/lib/nav"
import { parsePathname } from "@/lib/i18n"
import { LinkPending, NavPendingContent } from "@/components/nav-pending"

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
  /** Read by screen readers while the next page's skeleton shows. */
  loadingLabel?: string
  children: React.ReactNode
}) {
  // Unprefixed English URLs are rewritten to /en on the server. Use the public path in both renders.
  const pathname = (usePathname() ?? "/").replace(/^\/en(?=\/|$)/, "") || "/"
  const path = parsePathname(pathname).path
  const isComponents = path === "/components" || path.startsWith("/components/")
  return (
    <SidebarProvider collapsible="none">
      <div className="md:flex">
        <div className="sticky top-[var(--site-header-height,8rem)] z-30 flex h-element-lg items-center gap-sm border-b border-border bg-background-page px-md md:hidden">
          <SidebarTrigger label={isComponents ? componentMenuLabel : menuLabel} />
          <span className="text-sm font-medium text-text-secondary">{isComponents ? componentLabel : label}</span>
        </div>
        <div className="hidden md:sticky md:top-[var(--site-header-height,8rem)] md:block md:h-[calc(100dvh-var(--site-header-height,8rem))] md:shrink-0">
          <DocsSidebar nav={isComponents ? componentNav : nav} label={isComponents ? componentLabel : label} pathname={pathname} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex justify-end px-md pt-md md:px-xl">{copyPage}</div>
          <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
        </div>
      </div>
    </SidebarProvider>
  )
}

function DocsSidebar({ nav, label, pathname }: { nav: NavGroup[]; label: string; pathname: string }) {
  return (
    <Sidebar>
      <SidebarContent label={label}>
        {nav.map((group) => group.collapsible ? (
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
    </Sidebar>
  )
}

function ComponentSection({ group, pathname }: { group: NavGroup; pathname: string }) {
  const active = group.items.some((item) => isActive(item.href, pathname))
  const [open, setOpen] = React.useState(active)
  React.useEffect(() => {
    if (active) setOpen(true)
  }, [active, pathname])
  return (
    <details className="group" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-(--size-target-min) cursor-pointer list-none items-center gap-sm rounded-element px-sm py-sm text-sm font-medium text-text-secondary outline-hidden hover:overlay-hover focus-visible:focus-ring [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{group.label}</span>
        <span className="font-mono text-xs">{group.items.length}</span>
        <CaretDownIcon size={16} weight="regular" className="text-icon-secondary group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="flex flex-col gap-xs pt-xs">
        {group.items.map((item) => (
          <li key={item.href}>
            <SidebarItem asChild active={isActive(item.href, pathname)}>
              <Link href={item.href} prefetch>
                {item.title}
                <LinkPending href={item.href} />
              </Link>
            </SidebarItem>
          </li>
        ))}
      </ul>
    </details>
  )
}
