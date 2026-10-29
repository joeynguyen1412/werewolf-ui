"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { GroupNav, type GroupNavItem } from "@/components/library/group-nav"
import { prefersReducedMotion, shrinkIntoCard, transit } from "@/lib/card-motion"

// The components library on a wide screen: the page header stays under the site header while the vertical scroll
// moves one long row of cards sideways. The section is as tall as the row is wide, so the page keeps its own scroll
// bar, the keyboard and the browser's position memory. Below md the row is an ordinary list that scrolls down.
// Either way the BottomNav at the bottom names the groups: the one in view is selected, and a press goes to it.

const WIDE = "(min-width: 768px)"

const matches = (query: string) => typeof window.matchMedia === "function" && window.matchMedia(query).matches

function useWide() {
  return React.useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== "function") return () => {}
      const query = window.matchMedia(WIDE)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => matches(WIDE),
    () => false,
  )
}

export function LibraryRow({
  header,
  groups,
  navLabel,
  navStart,
  children,
}: {
  header: React.ReactNode
  groups: GroupNavItem[]
  navLabel: string
  /** Controls level with the BottomNav at its start side (GroupNav `start`). */
  navStart?: React.ReactNode
  /** One <section data-group="id"> per group, in the order of `groups`. */
  children: React.ReactNode
}) {
  const wide = useWide()
  const outerRef = React.useRef<HTMLDivElement>(null)
  const stickyRef = React.useRef<HTMLDivElement>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const progressRef = React.useRef<HTMLSpanElement>(null)
  const [maxX, setMaxX] = React.useState(0)
  const [active, setActive] = React.useState(groups[0]?.id ?? "")

  // How far the row reaches past the screen, measured whenever its width or the window changes.
  React.useLayoutEffect(() => {
    const track = trackRef.current
    if (!wide || !track) {
      if (outerRef.current) outerRef.current.style.height = ""
      setMaxX(0)
      return
    }
    const measure = () => {
      const next = Math.max(0, track.scrollWidth - track.clientWidth)
      // Set on the element at once as well, so a scroll restored in this same commit already has the full height.
      if (outerRef.current) outerRef.current.style.height = rowHeight(next) ?? ""
      setMaxX(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    window.addEventListener("resize", measure)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [wide])

  const offsetOf = React.useCallback(() => {
    const outer = outerRef.current
    return outer ? outer.getBoundingClientRect().top + window.scrollY : 0
  }, [])

  // Scroll position to row position, and the group in view.
  React.useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let frame = 0
    const update = () => {
      frame = 0
      const sections = [...track.querySelectorAll<HTMLElement>("[data-group]")]
      if (wide) {
        const x = Math.min(Math.max(window.scrollY - offsetOf(), 0), maxX)
        track.style.transform = `translate3d(${-x}px, 0, 0)`
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${maxX ? x / maxX : 0})`
        const edge = track.clientWidth * 0.35
        let current = sections[0]?.dataset.group
        for (const section of sections) if (section.offsetLeft - x < edge) current = section.dataset.group
        if (current) setActive(current)
      } else {
        track.style.transform = ""
        const line = window.innerHeight * 0.4
        let current = sections[0]?.dataset.group
        for (const section of sections) if (section.getBoundingClientRect().top < line) current = section.dataset.group
        if (current) setActive(current)
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    // A page card closing over the list asks for its card: the row brings it into view at once, so the card can be
    // measured to shrink into.
    const onReveal = (event: Event) => {
      const id = (event as CustomEvent<string>).detail
      const card = track.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`)
      if (!card) return
      if (wide) {
        const item = card.closest("li") ?? card
        window.scrollTo({ top: offsetOf() + Math.min(Math.max(leftIn(item, track) - (track.clientWidth - item.offsetWidth) / 2, 0), maxX) })
      } else card.scrollIntoView({ block: "center" })
      update()
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    window.addEventListener("library:reveal", onReveal)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      window.removeEventListener("library:reveal", onReveal)
    }
  }, [wide, maxX, offsetOf])

  // A sideways swipe on a trackpad moves the row too.
  React.useEffect(() => {
    const sticky = stickyRef.current
    if (!wide || !sticky) return
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      window.scrollBy(0, event.deltaX)
    }
    sticky.addEventListener("wheel", onWheel, { passive: false })
    return () => sticky.removeEventListener("wheel", onWheel)
  }, [wide])

  // A card reached with Tab is scrolled into the row's view.
  const onFocus = (event: React.FocusEvent) => {
    const track = trackRef.current
    if (!wide || !track) return
    // Only a keyboard focus: a press already shows the card it lands on, and moving the row under it would jump.
    if (!(event.target as HTMLElement).matches(":focus-visible")) return
    const card = (event.target as HTMLElement).closest<HTMLElement>("li, [data-group-card]")
    if (!card) return
    const x = Math.min(Math.max(window.scrollY - offsetOf(), 0), maxX)
    const left = leftIn(card, track)
    if (left - x >= 0 && left + card.offsetWidth - x <= track.clientWidth) return
    window.scrollTo({ top: offsetOf() + Math.min(Math.max(left - track.clientWidth / 2 + card.offsetWidth / 2, 0), maxX) })
  }

  const goTo = (id: string) => {
    const track = trackRef.current
    const section = track?.querySelector<HTMLElement>(`[data-group="${id}"]`)
    if (!track || !section) return
    const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth"
    if (wide) window.scrollTo({ top: offsetOf() + Math.min(section.offsetLeft - Number.parseFloat(getComputedStyle(track).paddingLeft), maxX), behavior })
    else section.scrollIntoView({ behavior, block: "start" })
    setActive(id)
  }

  // Back from a component page: the list returns to where it was, or brings the item's card into view, and the page
  // card shrinks into its card.
  React.useLayoutEffect(() => {
    const id = transit.openedId
    const from = transit.closingFrom
    transit.openedId = null
    transit.closingFrom = null
    transit.direction = 0
    const track = trackRef.current
    if (!id || !track) return
    const card = track.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`)
    if (transit.listScroll >= 0) window.scrollTo({ top: transit.listScroll })
    else if (card && matches(WIDE)) {
      const item = card.closest("li") ?? card
      const reach = Math.max(0, track.scrollWidth - track.clientWidth)
      window.scrollTo({ top: offsetOf() + Math.min(Math.max(leftIn(item, track) - (track.clientWidth - item.offsetWidth) / 2, 0), reach) })
    } else card?.scrollIntoView({ block: "center" })
    if (card && from) shrinkIntoCard(card, from)
    // Runs once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const height = wide ? rowHeight(maxX) : undefined

  return (
    <>
      <div
        ref={outerRef}
        data-slot="library-row"
        data-canvas=""
        className="relative"
        style={{ height }}
      >
        {/* The row sits straight on the canvas, with no panel around it (Joey, 2026-10-29). The sticky screen clips
            rather than hides its overflow: a clipped box is no scroll container, so focusing a card can never scroll it. */}
        <div
          ref={stickyRef}
          onFocus={onFocus}
          className={cn(
            "flex flex-col gap-xl",
            "md:sticky md:top-(--site-header-height) md:h-[calc(100dvh-var(--site-header-height,4rem))] md:gap-lg md:overflow-clip",
          )}
        >
          <div className="flex flex-col gap-md px-md pt-xl md:px-xl md:pt-lg">
            {header}
            <span aria-hidden className="relative hidden h-0.5 overflow-hidden rounded-full bg-background-gray md:block">
              <span
                ref={progressRef}
                className="absolute inset-0 origin-left rounded-full bg-accent rtl:origin-right"
                style={{ transform: "scaleX(0)" }}
              />
            </span>
          </div>
          <div className="md:flex md:min-h-0 md:flex-1 md:pb-[calc(var(--size-element-xl)+var(--spacing-2xl))]">
            <div
              ref={trackRef}
              className={cn(
                "relative flex flex-col gap-2xl px-md pb-[calc(var(--size-element-xl)+var(--spacing-4xl))]",
                "md:w-full md:flex-row md:gap-lg md:px-xl md:pb-0 md:will-change-transform",
              )}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
      <GroupNav label={navLabel} items={groups} value={active} onSelect={goTo} start={navStart} />
    </>
  )
}

/** The section is the sticky screen plus one pixel of scroll for each pixel of row past the screen. */
function rowHeight(maxX: number) {
  return maxX ? `calc(100dvh - var(--site-header-height, 4rem) + ${maxX}px)` : undefined
}

function leftIn(element: HTMLElement, ancestor: HTMLElement) {
  let left = 0
  let node: HTMLElement | null = element
  while (node && node !== ancestor) {
    left += node.offsetLeft
    node = node.offsetParent as HTMLElement | null
  }
  return left
}
