"use client"

import * as React from "react"
import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { BottomNav, BottomNavItem } from "@/registry/werewolf/ui/bottom-nav"

export type GroupNavItem = {
  id: string
  label: string
  icon: React.ReactNode
  /** Where the item goes. Without it the item scrolls the page to the group (see `onSelect`). */
  href?: string
}

// The groups of the library as the registry BottomNav. The component hides itself from md up because it is a phone
// bar; here it is the library's navigation at every width, so the page shows it on desktop too. Below md the bar
// keeps the component's own width, so its items share the room evenly; from md up it fits its items and every label
// is read in full, each item sized to its label.
const wideClassName = [
  "md:block max-md:[&_[data-slot=bottom-nav-list]]:max-w-none",
  "md:[&_[data-slot=bottom-nav-list]]:w-fit md:[&_[data-slot=bottom-nav-list]]:max-w-full",
  "md:[&_[data-slot=bottom-nav-list]>li]:flex-none md:[&_[data-slot=bottom-nav-item]]:px-md",
  // The component's sliding indicator assumes items of equal width, which these are not, so the selected item
  // paints its own fill from md up.
  "md:[&_[data-slot=bottom-nav-indicator]]:hidden md:[&_li[data-active]>[data-slot=bottom-nav-item]]:bg-accent-muted",
].join(" ")
// A phone bar with more items than fit with their names shows icons only; the names stay for screen readers.
const iconsOnlyClassName = "max-sm:[&_[data-slot=bottom-nav-label]]:sr-only"
const ICONS_ONLY_FROM = 6

export function GroupNav({
  label,
  items,
  value,
  onSelect,
  start,
}: {
  label: string
  items: GroupNavItem[]
  /** The id of the selected group. */
  value: string
  onSelect?: (id: string) => void
  /** Controls at the bottom start corner, level with the bar: the theme and the language, from xl up. */
  start?: React.ReactNode
}) {
  const hrefOf = (item: GroupNavItem) => item.href ?? `#group-${item.id}`
  const selected = items.find((item) => item.id === value)
  return (
    <>
      <BottomNav
        data-library-nav=""
        label={label}
        value={selected ? hrefOf(selected) : undefined}
        className={cn(wideClassName, items.length >= ICONS_ONLY_FROM && iconsOnlyClassName)}
      >
        {items.map((item) =>
          item.href ? (
            <BottomNavItem key={item.id} href={item.href} icon={item.icon} activeIcon={item.icon} label={item.label} asChild>
              <Link href={item.href} prefetch />
            </BottomNavItem>
          ) : (
            <BottomNavItem
              key={item.id}
              href={hrefOf(item)}
              icon={item.icon}
              activeIcon={item.icon}
              label={item.label}
              onClick={(event) => {
                if (!onSelect) return
                event.preventDefault()
                onSelect(item.id)
              }}
            />
          ),
        )}
      </BottomNav>
      {start && (
        <div
          data-slot="library-nav-start"
          className="fixed start-[calc(var(--spacing-md)+var(--spacing-safe-left))] bottom-[calc(var(--spacing-sm)+var(--spacing-safe-bottom))] z-sticky hidden min-h-[calc(var(--size-element-xl)+var(--spacing-xs)*3)] items-center gap-sm rounded-full material-thin px-sm py-xs shadow-med xl:flex"
        >
          {start}
        </div>
      )}
    </>
  )
}
