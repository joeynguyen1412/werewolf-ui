"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { FavoriteButton } from "@/components/library/favorite-button"
import { GroupNav, type GroupNavItem } from "@/components/library/group-nav"
import { motionTokens, pageCardView, playEntrance, prefersReducedMotion, settleGhostOnto, shrinkIntoCard, transit } from "@/lib/card-motion"
import type { Favorite } from "@/lib/favorites"

type Neighbour = { href: string; title: string; label: string } | null

// A library item as a modal card over its list (Joey, 2026-10-29): the list stays on the page behind a scrim, and the
// item fills one card between the site header and the BottomNav, its content scrolling inside the card. The previous
// and next items sit on either side of it, and the BottomNav of groups below. When the card was opened from the list,
// the card's ghost settles onto this card and the contents rise in; Next and Back slide the contents in from that
// side. Close (the button, Escape or a press on the scrim) shrinks it back into its card on the list. The arrow keys go
// to the previous and next item without motion, since they are pressed many times in a row.

// What stays live while the card is open: the site's Toaster.
const LIVE_OVER_MODAL = '[data-slot="site-toaster"]'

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
  navStart,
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
  /** Controls level with the BottomNav at its start side (GroupNav `start`). */
  navStart?: React.ReactNode
  /** More buttons beside the favorite, such as Copy page. */
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const router = useRouter()
  const rootRef = React.useRef<HTMLDivElement>(null)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const previousRef = React.useRef<HTMLAnchorElement>(null)
  const nextRef = React.useRef<HTMLAnchorElement>(null)
  const closeRef = React.useRef<HTMLAnchorElement>(null)
  const keyboard = React.useRef(false)
  const closing = React.useRef(false)
  const barRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = React.useState(false)

  // A modal: the page behind neither scrolls nor takes focus, and assistive tech reads only the card.
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const muted: Element[] = []
    const mute = (element: Element) => {
      if (element.hasAttribute("inert") || element.tagName === "SCRIPT") return
      // The site's toasts stay live above the card (components/site-toaster.tsx): an Undo after a favorite saved here
      // must be clickable, and the stack must spread out on hover. Around the toaster, the rest is muted.
      if (element.matches(LIVE_OVER_MODAL)) return
      if (element.querySelector(LIVE_OVER_MODAL)) {
        for (const child of element.children) mute(child)
        return
      }
      element.setAttribute("inert", "")
      muted.push(element)
    }
    for (let node: Element = root; node.parentElement && node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) if (sibling !== node) mute(sibling)
    }
    const html = document.documentElement
    const overflow = html.style.overflow
    const gutter = html.style.scrollbarGutter
    // A page scroll bar keeps its room while hidden, so the list behind does not shift sideways.
    if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = "stable"
    html.style.overflow = "hidden"
    return () => {
      for (const element of muted) element.removeAttribute("inert")
      html.style.overflow = overflow
      html.style.scrollbarGutter = gutter
    }
  }, [])

  // The bar is stuck once the card's content has scrolled under it.
  React.useEffect(() => {
    const card = cardRef.current
    if (!card) return
    let frame = 0
    const update = () => {
      frame = 0
      setStuck(card.scrollTop > 0)
      // Inside the card the bar is the header: sticky parts (On this page) and anchor targets clear it.
      if (bodyRef.current && barRef.current) bodyRef.current.style.setProperty("--site-header-height", `${barRef.current.offsetHeight}px`)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    card.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(frame)
      card.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  React.useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    card.scrollTop = 0
    const parts = [...card.querySelectorAll<HTMLElement>("[data-enter]")].slice(0, 4)
    if (settleGhostOnto(card)) playEntrance(parts, 0)
    else if (transit.direction) playEntrance(parts, transit.direction)
    transit.direction = 0
  }, [id])

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (event.key === "Escape") {
        event.preventDefault()
        closeRef.current?.click()
        return
      }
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
  }

  // The card shrinks back into its card on the list behind it, the scrim fading meanwhile, and the route changes once
  // the modal is out of sight, so the list never moves or redraws under the motion.
  const onClose = (event: React.MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (closing.current) return
    closing.current = true
    const go = () => router.push(closeHref, { scroll: false })
    const card = cardRef.current
    const root = rootRef.current
    // Opened some other way (a link, Next and Back): the list first brings this item's card into view.
    if (transit.openedId !== id) window.dispatchEvent(new CustomEvent("library:reveal", { detail: id }))
    transit.openedId = null
    const target = document.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`)
    if (!card || !root || !target || prefersReducedMotion()) return go()
    shrinkIntoCard(target, pageCardView(card))
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: motionTokens().fast, easing: "linear", fill: "forwards" }).finished.then(go, go)
  }

  return (
    <div ref={rootRef} data-slot="library-modal" className="fixed inset-0 z-overlay">
      {/* A press on the scrim around the card closes it, as the close button does. */}
      <div aria-hidden className="absolute inset-0 bg-overlay-scrim" onClick={() => closeRef.current?.click()} />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label={favorite.title}
        tabIndex={-1}
        data-slot="page-card"
        data-canvas=""
        data-scroll-root=""
        className={cn(
          "absolute flex flex-col overflow-y-auto overscroll-contain rounded-page border border-border bg-background-page outline-hidden [--ring-offset-color:var(--color-background-page)]",
          // Between the site header and the BottomNav, one sm gap from each (md under the header from md up), with the
          // round Previous and Next buttons beside it from md up.
          "inset-x-sm top-[calc(var(--site-header-height,4rem)+var(--spacing-sm))] bottom-[calc(var(--size-element-xl)+var(--spacing-xs)*2+var(--spacing-sm)*2+var(--spacing-safe-bottom))]",
          "md:inset-x-[calc(var(--size-element-xl)+var(--spacing-2xl))] md:top-[calc(var(--site-header-height,4rem)+var(--spacing-md))]",
        )}
      >
        <div className="flex flex-1 flex-col gap-xl p-lg md:p-2xl">
          {/* The bar with the favorite and Close stays at the card's top while its content scrolls; once it sticks, the
              item's name joins it and a rule sets it apart from the content. */}
          <div
            ref={barRef}
            data-slot="page-card-bar"
            data-stuck={stuck ? "" : undefined}
            className={cn(
              "group/bar sticky top-0 z-sticky -mx-lg -mt-lg flex items-center gap-sm rounded-t-page border-b border-transparent bg-background-page px-lg py-md",
              "transition-[border-color] duration-fast ease-standard data-stuck:border-border md:-mx-2xl md:-mt-2xl md:px-2xl",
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
        </div>
      </div>
      {previous && (
        <Button asChild variant="secondary" size="xl" iconOnly aria-label={previous.label} className={sideClassName("start")}>
          <Link ref={previousRef} href={previous.href} scroll={false} onClick={step(-1)}>
            <IconChevronLeft size={20} aria-hidden className="rtl:rotate-180" />
          </Link>
        </Button>
      )}
      {next && (
        <Button asChild variant="secondary" size="xl" iconOnly aria-label={next.label} className={sideClassName("end")}>
          <Link ref={nextRef} href={next.href} scroll={false} onClick={step(1)}>
            <IconChevronRight size={20} aria-hidden className="rtl:rotate-180" />
          </Link>
        </Button>
      )}
      <GroupNav label={navLabel} items={groups} value={group} start={navStart} />
    </div>
  )
}

// Round buttons at the middle of either side of the page card from md up; below md they sit low, above the BottomNav,
// where a thumb reaches them.
function sideClassName(side: "start" | "end") {
  return [
    "absolute z-sticky rounded-full shadow-med",
    side === "start" ? "start-[calc(var(--spacing-md)+var(--spacing-safe-left))]" : "end-[calc(var(--spacing-md)+var(--spacing-safe-right))]",
    "bottom-[calc(var(--size-element-xl)+var(--spacing-3xl)+var(--spacing-safe-bottom))]",
    "md:top-1/2 md:bottom-auto md:-translate-y-1/2",
  ].join(" ")
}
