"use client"

import * as React from "react"
import Link from "next/link"
import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { FavoriteButton } from "@/components/library/favorite-button"
import { PanelFrame } from "@/components/panel-frame"
import { GroupNav, type GroupNavItem } from "@/components/library/group-nav"
import { pageCardGaps, pageCardView, playEntrance, settleGhostOnto, transit } from "@/lib/card-motion"
import type { Favorite } from "@/lib/favorites"

// The card keeps the page's room under the site header (pt-sm, md:pt-md) and ends one sm gap above the BottomNav.
const canvasGaps = () => pageCardGaps()

type Neighbour = { href: string; title: string; label: string } | null

// A library item on its own page: everything sits in one card that fills the page, with the previous and next items
// on either side of it, and the BottomNav of groups below. When the page was opened from a card, the card's ghost
// settles onto this card and the contents rise in; Next and Back slide the contents in from that side. The arrow keys
// go to the previous and next item without motion, since they are pressed many times in a row.

const EDITABLE = 'input, textarea, select, [contenteditable="true"], [role="slider"], [role="tablist"], [role="radiogroup"], [role="listbox"], [role="menu"]'

export function DetailFrame({
  id,
  favorite,
  saveLabel,
  removeLabel,
  closeHref,
  closeLabel,
  previous,
  next,
  groups,
  group,
  navLabel,
  actions,
  children,
}: {
  /** The item's card id on the list (data-card-id), so Close shrinks into the right card. */
  id: string
  favorite: Omit<Favorite, "savedAt">
  saveLabel: string
  removeLabel: string
  closeHref: string
  closeLabel: string
  previous: Neighbour
  next: Neighbour
  groups: GroupNavItem[]
  /** The id of this item's group. */
  group: string
  navLabel: string
  /** More buttons beside the favorite, such as Copy page. */
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const previousRef = React.useRef<HTMLAnchorElement>(null)
  const nextRef = React.useRef<HTMLAnchorElement>(null)
  const closeRef = React.useRef<HTMLAnchorElement>(null)
  const keyboard = React.useRef(false)
  const barRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = React.useState(false)

  // The bar is stuck once the card's top has gone under the site header.
  React.useEffect(() => {
    const card = cardRef.current
    if (!card) return
    let frame = 0
    const update = () => {
      frame = 0
      const header = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")) || 0
      const edge = header + canvasGaps().top
      setStuck(card.getBoundingClientRect().top < edge - 1)
      // Inside the card the bar is part of the header: sticky parts (On this page) and anchor targets clear both.
      if (bodyRef.current && barRef.current) bodyRef.current.style.setProperty("--site-header-height", `${edge + barRef.current.offsetHeight}px`)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  React.useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    const parts = [...card.querySelectorAll<HTMLElement>("[data-enter]")].slice(0, 4)
    if (settleGhostOnto(card)) playEntrance(parts, 0)
    else if (transit.direction) playEntrance(parts, transit.direction)
    transit.direction = 0
  }, [id])

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
      if ((event.target as Element | null)?.closest?.(EDITABLE)) return
      const rtl = document.documentElement.dir === "rtl"
      const forward = (event.key === "ArrowRight") !== rtl
      const link = forward ? nextRef.current : previousRef.current
      if (!link) return
      event.preventDefault()
      keyboard.current = true
      link.click()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const step = (direction: -1 | 1) => () => {
    transit.direction = keyboard.current ? 0 : direction
    keyboard.current = false
    transit.openedId = null
  }

  const onClose = () => {
    if (cardRef.current) transit.closingFrom = pageCardView(cardRef.current)
    // Opened from the list: back to where it was. Otherwise the list brings this item's card into view.
    if (transit.openedId !== id) {
      transit.openedId = id
      transit.listScroll = -1
    }
  }

  return (
    <>
      {/* A press on the canvas around the page card closes it, as the close button does. */}
      <div
        className="px-sm pt-sm pb-[calc(var(--size-element-xl)+var(--spacing-xs)*2+var(--spacing-sm)*2+var(--spacing-safe-bottom))] md:px-[calc(var(--size-element-xl)+var(--spacing-2xl))] md:pt-md"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeRef.current?.click()
        }}
      >
        <div
          ref={cardRef}
          data-slot="page-card"
          data-canvas=""
          className="flex min-h-[calc(100dvh-var(--site-header-height,4rem)-var(--spacing-md))] flex-col gap-xl rounded-page border border-border bg-background-page p-lg [--ring-offset-color:var(--color-background-page)] md:p-2xl"
        >
          {/* The bar with the favorite and Close stays under the site header while the page scrolls; once it sticks, the
              item's name joins it and a rule sets it apart from the content. */}
          <div
            ref={barRef}
            data-slot="page-card-bar"
            data-stuck={stuck ? "" : undefined}
            className={cn(
              "group/bar sticky top-[calc(var(--site-header-height,4rem)+var(--spacing-sm))] z-sticky -mx-lg -mt-lg flex items-center gap-sm rounded-t-page border-b border-transparent bg-background-page px-lg py-md",
              "transition-[border-color] duration-fast ease-standard data-stuck:border-border md:top-[calc(var(--site-header-height,4rem)+var(--spacing-md))] md:-mx-2xl md:-mt-2xl md:px-2xl",
            )}
          >
            <p
              aria-hidden
              className="min-w-0 flex-1 truncate text-heading-3 text-text-primary opacity-0 transition-opacity duration-fast ease-standard group-data-stuck/bar:opacity-100"
            >
              {favorite.title}
            </p>
            {/* On a phone the actions (Copy page) show only at the card's top: once the bar sticks they would cover a long
                name (Joey, 2026-10-29). */}
            {actions ? (
              <div className="flex shrink-0 items-center gap-sm max-md:group-data-stuck/bar:hidden">{actions}</div>
            ) : null}
            <FavoriteButton entry={favorite} saveLabel={saveLabel} removeLabel={removeLabel} />
            <Button asChild variant="secondary" size="md" iconOnly aria-label={closeLabel}>
              <Link ref={closeRef} href={closeHref} scroll={false} onClick={onClose}>
                <IconX size={16} aria-hidden />
              </Link>
            </Button>
          </div>
          <div ref={bodyRef} className="flex flex-1 flex-col gap-xl">
            {children}
          </div>
          {/* The card's edge and corners stay in the screen, the canvas showing around them, while the page scrolls. */}
          <PanelFrame panelRef={cardRef} gaps={canvasGaps} />
        </div>
      </div>
      {previous && (
        <Button asChild variant="secondary" size="xl" iconOnly aria-label={previous.label} className={sideClassName("start")}>
          <Link ref={previousRef} href={previous.href} onClick={step(-1)}>
            <IconChevronLeft size={20} aria-hidden className="rtl:rotate-180" />
          </Link>
        </Button>
      )}
      {next && (
        <Button asChild variant="secondary" size="xl" iconOnly aria-label={next.label} className={sideClassName("end")}>
          <Link ref={nextRef} href={next.href} onClick={step(1)}>
            <IconChevronRight size={20} aria-hidden className="rtl:rotate-180" />
          </Link>
        </Button>
      )}
      <GroupNav label={navLabel} items={groups} value={group} />
    </>
  )
}

// Round buttons at the middle of either side of the page card from md up; below md they sit low, above the BottomNav,
// where a thumb reaches them.
function sideClassName(side: "start" | "end") {
  return [
    "fixed z-sticky rounded-full shadow-med",
    side === "start" ? "start-[calc(var(--spacing-md)+var(--spacing-safe-left))]" : "end-[calc(var(--spacing-md)+var(--spacing-safe-right))]",
    "bottom-[calc(var(--size-element-xl)+var(--spacing-3xl)+var(--spacing-safe-bottom))]",
    "md:top-1/2 md:bottom-auto md:-translate-y-1/2",
  ].join(" ")
}
