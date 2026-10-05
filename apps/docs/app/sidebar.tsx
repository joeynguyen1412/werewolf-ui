"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { FlaskIcon, ListIcon, PaletteIcon, RocketLaunchIcon, XIcon } from "@phosphor-icons/react"

import { isActive, nav, type NavItem } from "@/lib/nav"

const icons = { "getting-started": RocketLaunchIcon, tokens: PaletteIcon, playground: FlaskIcon }

const itemClassName = [
  "flex h-element-md items-center gap-sm rounded-element px-md text-md text-text-secondary",
  "hover:overlay-hover hover:text-text-primary",
  "aria-[current=page]:bg-accent-muted aria-[current=page]:font-medium aria-[current=page]:text-text-on-muted",
  "outline-hidden focus-visible:focus-ring",
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary aria-[current=page]:[&_svg]:text-text-on-muted",
].join(" ")

function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const active = isActive(item.href, pathname)
  const Icon = item.icon ? icons[item.icon] : null
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className={itemClassName} onClick={onNavigate}>
      {Icon && <Icon size={20} weight={active ? "fill" : "regular"} aria-hidden />}
      <span className="truncate">{item.title}</span>
    </Link>
  )
}

export function NavContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-xl p-md">
      {nav.map((group) => (
        <div key={group.label} className="flex flex-col">
          <p className="mb-xs px-md text-xs font-medium text-text-secondary">{group.label}</p>
          <ul className="flex flex-col gap-xs">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} pathname={pathname} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)

  // Close the sheet on route change (back/forward included, not only link clicks).
  React.useEffect(() => setOpen(false), [pathname])

  return (
    <>
      <nav
        aria-label="Docs"
        className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-r border-border bg-background-page md:block"
      >
        <NavContent pathname={pathname} />
      </nav>

      <div className="sticky top-0 z-40 flex h-element-lg items-center gap-sm border-b border-border bg-background-page px-md md:hidden">
        <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
          <DialogPrimitive.Trigger
            aria-label="Open navigation"
            aria-controls="docs-nav-sheet"
            className="inline-flex h-element-md aspect-square items-center justify-center rounded-element text-icon-secondary outline-hidden hover:overlay-hover focus-visible:focus-ring"
          >
            <ListIcon size={20} weight="regular" aria-hidden />
          </DialogPrimitive.Trigger>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay-scrim" />
            <DialogPrimitive.Content
              id="docs-nav-sheet"
              aria-describedby={undefined}
              className="fixed inset-y-0 left-0 z-50 w-[min(280px,100vw-56px)] overflow-y-auto border-r border-border bg-background-raised shadow-high outline-hidden"
            >
              <div className="flex h-element-lg items-center justify-between px-md">
                <DialogPrimitive.Title className="px-md font-mono text-sm text-text-primary">werewolf-ui</DialogPrimitive.Title>
                <DialogPrimitive.Close
                  aria-label="Close navigation"
                  className="inline-flex h-element-md aspect-square items-center justify-center rounded-element text-icon-secondary outline-hidden hover:overlay-hover focus-visible:focus-ring"
                >
                  <XIcon size={20} weight="regular" aria-hidden />
                </DialogPrimitive.Close>
              </div>
              <nav aria-label="Docs">
                <NavContent pathname={pathname} onNavigate={() => setOpen(false)} />
              </nav>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
        <span className="font-mono text-sm text-text-primary">werewolf-ui</span>
      </div>
    </>
  )
}
