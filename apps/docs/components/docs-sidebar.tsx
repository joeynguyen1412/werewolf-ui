"use client"

import Link from "next/link"
import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  IconChartBar,
  IconClick,
  IconCompass,
  IconForms,
  IconLayout,
  IconMessage,
  IconSearch,
  IconStack2,
  type TablerIcon,
} from "@tabler/icons-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
} from "@/registry/werewolf/ui/sidebar"
import { isActive, type ComponentGroup, type NavGroup } from "@/lib/nav"
import { parsePathname } from "@/lib/i18n"
import { Kbd } from "@/registry/werewolf/ui/kbd"
import type { Dictionary } from "@/lib/dictionaries"
import { Button } from "@/registry/werewolf/ui/button"
import { LinkPending, NavPendingContent } from "@/components/nav-pending"
import { SearchPalette } from "@/components/search-palette"

// One icon per component category, 20px like every navigation icon in the docs sidebar.
const GROUP_ICONS: Record<ComponentGroup, TablerIcon> = {
  Actions: IconClick,
  Forms: IconForms,
  Overlays: IconStack2,
  Navigation: IconCompass,
  Layout: IconLayout,
  "Data display": IconChartBar,
  Feedback: IconMessage,
}

// The measured header height keeps both the desktop rail and mobile menu below it.
export function DocsShell({
  nav,
  componentNav,
  componentLabel,
  componentMenuLabel,
  label,
  menuLabel,
  search,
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
  /** Labels for the component search field in the sidebar and its dialog. */
  search: Dictionary["search"]
  /** The Copy page button, shown top right above every docs and component page. */
  copyPage: React.ReactNode
  loadingLabel?: string
  children: React.ReactNode
}) {
  // Unprefixed English URLs are rewritten to /en on the server. Use the public path in both renders.
  const pathname = (usePathname() ?? "/").replace(/^\/en(?=\/|$)/, "") || "/"
  const path = parsePathname(pathname).path
  const isComponents = path === "/components" || path.startsWith("/components/")
  const [searchOpen, setSearchOpen] = React.useState(false)
  const router = useRouter()
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
      const target = event.target
      if (target instanceof HTMLElement || target instanceof SVGElement) {
        // Do not steal the shortcut from a text field, except the palette's own input, where K types a letter.
        const field = target.closest("input, textarea, select, [contenteditable]")
        if (field && !(field.getAttribute("role") === "combobox" && field.closest('[data-slot="command"]'))) return
      }
      event.preventDefault()
      setSearchOpen(true)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
  const openSearch = React.useCallback(() => setSearchOpen(true), [])
  const goTo = React.useCallback((href: string) => {
    setSearchOpen(false)
    router.push(href)
  }, [router])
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
            searchTrigger={<ComponentSearchButton search={search} onOpen={openSearch} />}
          />
        </div>
        <div className="min-w-0 flex-1 pl-safe-left pr-safe-right md:pl-0">
          <div className="flex justify-end px-md pt-md md:px-xl">{copyPage}</div>
          <NavPendingContent loadingLabel={loadingLabel}>{children}</NavPendingContent>
        </div>
      </div>
      {/* One palette per shell: it lists every component, so it works from any docs page. */}
      <SearchPalette
        open={searchOpen}
        onOpenChange={setSearchOpen}
        groups={componentNav.map((group) => ({ label: group.label, items: group.items }))}
        labels={search}
        onSelect={goTo}
      />
    </SidebarProvider>
  )
}

function DocsSidebar({ nav, label, pathname, searchTrigger }: { nav: NavGroup[]; label: string; pathname: string; searchTrigger?: React.ReactNode }) {
  return (
    <Sidebar>
      {searchTrigger && <SidebarHeader>{searchTrigger}</SidebarHeader>}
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
    </Sidebar>
  )
}

// The field-styled button in the sidebar header. Opens the palette; Cmd/Ctrl+K does the same from the keyboard.
function ComponentSearchButton({ search, onOpen }: { search: Dictionary["search"]; onOpen: () => void }) {
  return (
    <Button
      variant="secondary"
      size="md"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="w-full justify-between gap-sm text-sm font-normal text-text-secondary"
    >
      <span className="flex min-w-0 items-center gap-sm">
        <IconSearch size={16} aria-hidden />
        {search.trigger}
      </span>
      <Kbd size="sm" className="hidden lg:inline-flex">⌘K</Kbd>
    </Button>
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
