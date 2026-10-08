"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Sidebar,
  SidebarContent,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
} from "@/registry/werewolf/ui/sidebar"
import { isActive, type NavGroup } from "@/lib/nav"

// Sticks below the one-row header (top-14, 3.5rem). Below md the Sidebar is its own Sheet, opened from a bar under the header.
export function DocsShell({
  nav,
  label,
  menuLabel,
  copyPage,
  children,
}: {
  nav: NavGroup[]
  label: string
  menuLabel: string
  /** The Copy page button, shown top right above every docs and component page. */
  copyPage: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  return (
    <SidebarProvider collapsible="none">
      <div className="md:flex">
        <div className="sticky top-14 z-30 flex h-element-lg items-center border-b border-border bg-background-page px-md md:hidden">
          <SidebarTrigger label={menuLabel} />
        </div>
        <div className="hidden md:sticky md:top-14 md:block md:h-[calc(100dvh-3.5rem)] md:shrink-0">
          <DocsSidebar nav={nav} label={label} pathname={pathname} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex justify-end px-md pt-md md:px-xl">{copyPage}</div>
          {children}
        </div>
      </div>
    </SidebarProvider>
  )
}

function DocsSidebar({ nav, label, pathname }: { nav: NavGroup[]; label: string; pathname: string }) {
  return (
    <Sidebar>
      <SidebarContent label={label}>
        {nav.map((group) => (
          <SidebarSection key={group.label} label={group.label}>
            {group.items.map((item) => (
              <SidebarItem key={item.href} asChild active={isActive(item.href, pathname)}>
                <Link href={item.href}>{item.title}</Link>
              </SidebarItem>
            ))}
          </SidebarSection>
        ))}
      </SidebarContent>
    </Sidebar>
  )
}
