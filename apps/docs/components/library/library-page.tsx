"use client"

import * as React from "react"

import { FavoriteButton } from "@/components/library/favorite-button"
import { useStickyPageBar } from "@/components/sticky-page-bar"
import type { Favorite } from "@/lib/favorites"

// A library item's page inside its panel (Joey, 2026-11-03). Its bar (the actions and the favorite) stays under the
// site header while the page scrolls, as the modal card's bar did: once it sticks, the item's name joins it and a rule
// sets it apart from the content. Below md it sits under the menu bar, and the actions (Copy page) show only at the
// page's top, so they never cover a long name. Under the bar the header height grows by the bar's, so sticky parts
// (On this page) and anchor targets clear both.
export function LibraryPage({
  title,
  actions,
  favorite,
  saveLabel,
  removeLabel,
  children,
}: {
  title: string
  actions?: React.ReactNode
  favorite: Omit<Favorite, "savedAt">
  saveLabel: string
  removeLabel: string
  children: React.ReactNode
}) {
  const barRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const stuck = useStickyPageBar(barRef, bodyRef)

  return (
    <div data-slot="library-page" className="flex flex-col gap-xl px-md pb-2xl md:px-xl">
      <div
        ref={barRef}
        data-slot="library-page-bar"
        data-stuck={stuck ? "" : undefined}
        className="group/bar sticky top-[calc(var(--site-header-height,4rem)+var(--size-element-lg))] z-sticky -mx-md flex items-center gap-sm rounded-t-page border-b border-transparent bg-background-page px-md py-md transition-[border-color] duration-fast ease-standard data-stuck:border-border md:top-(--site-header-height) md:-mx-xl md:px-xl"
      >
        <p
          aria-hidden
          className="min-w-0 flex-1 truncate text-heading-3 text-text-primary opacity-0 transition-opacity duration-fast ease-standard md:group-data-stuck/bar:opacity-100"
        >
          {title}
        </p>
        {actions ? <div className="flex shrink-0 items-center gap-sm max-md:group-data-stuck/bar:hidden">{actions}</div> : null}
        <FavoriteButton entry={favorite} saveLabel={saveLabel} removeLabel={removeLabel} />
      </div>
      <div ref={bodyRef} className="flex flex-col gap-xl">
        {children}
      </div>
    </div>
  )
}
