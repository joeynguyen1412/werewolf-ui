"use client"

import * as React from "react"
import Link from "next/link"

import { BottomNav, BottomNavItem } from "@/registry/werewolf/ui/bottom-nav"

export type GroupNavItem = {
  id: string
  label: string
  icon: React.ReactNode
  /** Where the item goes. Without it the item scrolls the page to the group (see `onSelect`). */
  href?: string
}

// The groups of the library as the registry BottomNav. The component hides itself from md up because it is a phone
// bar; here it is the library's navigation at every width, so the page shows it on desktop too, gives the list room
// for every group, and keeps the labels for screen readers when the bar is narrow.
const wideClassName = [
  "md:block",
  "[&_[data-slot=bottom-nav-list]]:w-fit [&_[data-slot=bottom-nav-list]]:max-w-full",
  // From md up every label is read in full: the items size to their labels instead of sharing the bar evenly.
  "md:[&_[data-slot=bottom-nav-list]>li]:flex-none md:[&_[data-slot=bottom-nav-item]]:px-md",
  "max-sm:[&_[data-slot=bottom-nav-label]]:sr-only",
].join(" ")

export function GroupNav({
  label,
  items,
  value,
  onSelect,
}: {
  label: string
  items: GroupNavItem[]
  /** The id of the selected group. */
  value: string
  onSelect?: (id: string) => void
}) {
  const hrefOf = (item: GroupNavItem) => item.href ?? `#group-${item.id}`
  const selected = items.find((item) => item.id === value)
  return (
    <BottomNav label={label} value={selected ? hrefOf(selected) : undefined} className={wideClassName}>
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
  )
}
