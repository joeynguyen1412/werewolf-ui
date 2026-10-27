"use client"

// The card to page motion of the components library. A card grows into the full-page card of its component page, and
// the page card shrinks back into its card on close. The two pages are separate routes, so the growing box is a
// "ghost": a plain surface drawn over both pages while the route changes. The page that arrives measures where its
// card really is and the ghost settles onto it, then fades and leaves. Durations and easing come from the motion
// tokens; under reduced motion nothing moves and the route simply changes.

type Rect = { left: number; top: number; width: number; height: number }

/** What the leaving page tells the arriving one. Module state survives client navigations, not reloads. */
export const transit: {
  /** The card that grew into the page, to shrink back into on close. */
  openedId: string | null
  /** The list's scroll position when the card was opened. */
  listScroll: number
  /** The page card's box when Close was pressed. */
  closingFrom: Rect | null
  /** -1 came from the next item (Back), 1 from the previous one (Next), 0 otherwise. */
  direction: -1 | 0 | 1
} = { openedId: null, listScroll: 0, closingFrom: null, direction: 0 }

let ghost: HTMLElement | null = null
let ghostTimer: ReturnType<typeof setTimeout> | undefined

export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function token(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || fallback
}

const ms = (value: string) => Number.parseFloat(value) * (value.endsWith("ms") ? 1 : 1000)

export function motionTokens() {
  return {
    fast: ms(token("duration-fast", "160ms")),
    medium: ms(token("duration-medium", "250ms")),
    slow: ms(token("duration-slow", "400ms")),
    enter: token("ease-enter", "ease-out"),
    exit: token("ease-exit", "ease-in"),
    standard: token("ease-standard", "ease"),
  }
}

const box = (rect: Rect) => ({
  left: `${rect.left}px`,
  top: `${rect.top}px`,
  width: `${rect.width}px`,
  height: `${rect.height}px`,
})

/** The part of an element's box that is on screen, so a tall page card is matched by its first screen only. */
export function visibleRect(element: Element): Rect {
  const rect = element.getBoundingClientRect()
  const top = Math.max(rect.top, 0)
  const bottom = Math.min(rect.bottom, window.innerHeight)
  return { left: rect.left, top, width: rect.width, height: Math.max(bottom - top, 0) }
}

function removeGhost() {
  clearTimeout(ghostTimer)
  ghost?.remove()
  ghost = null
}

function makeGhost(from: Rect, radiusFrom: Element) {
  removeGhost()
  const element = document.createElement("div")
  element.setAttribute("aria-hidden", "true")
  element.dataset.slot = "card-ghost"
  element.className = "pointer-events-none fixed z-overlay border border-border bg-background-surface shadow-high"
  element.style.borderRadius = getComputedStyle(radiusFrom).borderRadius
  Object.assign(element.style, box(from))
  document.body.append(element)
  ghost = element
  // A page that never arrives (an error, a cancelled navigation) does not leave the ghost on screen.
  ghostTimer = setTimeout(removeGhost, 4000)
  return element
}

/** Where the page card of a component page will sit, before that page exists: the screen under the header. */
function pageCardGuess(): Rect {
  const header = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")) || 64
  const wide = window.matchMedia("(min-width: 768px)").matches
  const side = wide ? 80 : 8
  return { left: side, top: header + 8, width: window.innerWidth - side * 2, height: window.innerHeight - header - 8 }
}

/** Grows a ghost from the card toward the page card. Call right before the route changes. */
export function growFromCard(card: HTMLElement) {
  if (prefersReducedMotion()) return
  const t = motionTokens()
  const element = makeGhost(card.getBoundingClientRect(), card)
  element.animate([box(card.getBoundingClientRect()), { ...box(pageCardGuess()), borderRadius: getComputedStyle(card).borderRadius }], {
    duration: t.slow,
    easing: t.enter,
    fill: "forwards",
  })
}

/**
 * Called by the arriving page card. If a ghost is on its way, it settles onto the card and fades out, and the
 * function returns true so the card plays its entrance; false means the page was opened some other way.
 */
export function settleGhostOnto(target: HTMLElement): boolean {
  if (!ghost) return false
  const element = ghost
  const t = motionTokens()
  const current = element.getBoundingClientRect()
  element.getAnimations().forEach((animation) => animation.cancel())
  Object.assign(element.style, box(current))
  const radius = getComputedStyle(target).borderRadius
  const settle = element.animate([box(current), { ...box(visibleRect(target)), borderRadius: radius }], {
    duration: t.medium,
    easing: t.standard,
    fill: "forwards",
  })
  settle.finished
    .then(() => element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t.medium, easing: t.exit, fill: "forwards" }).finished)
    .catch(() => {})
    .finally(() => {
      if (ghost === element) removeGhost()
      else element.remove()
    })
  return true
}

/** Shrinks a ghost from the closed page card into its card on the list, which shows once the ghost is there. */
export function shrinkIntoCard(card: HTMLElement, from: Rect) {
  if (prefersReducedMotion()) return
  const t = motionTokens()
  const element = makeGhost(from, card)
  element.style.borderRadius = getComputedStyle(card).borderRadius
  card.style.opacity = "0"
  const to = card.getBoundingClientRect()
  element
    .animate([box(from), box(to)], { duration: t.slow, easing: t.enter, fill: "forwards" })
    .finished.catch(() => {})
    .finally(() => {
      card.style.opacity = ""
      card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: t.fast, easing: t.standard })
      element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t.fast, easing: t.exit, fill: "forwards" }).finished.finally(() => {
        if (ghost === element) removeGhost()
        else element.remove()
      })
    })
}

/** The parts of a page card rise in one after another; with a direction they slide in from that side instead. */
export function playEntrance(parts: HTMLElement[], direction: -1 | 0 | 1) {
  if (prefersReducedMotion()) return
  const t = motionTokens()
  parts.forEach((part, index) => {
    const from = direction ? `translateX(${direction * 48}px)` : "translateY(16px)"
    part.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], {
      duration: t.slow,
      delay: direction ? 0 : 60 + index * 50,
      easing: t.enter,
      fill: "backwards",
    })
  })
}
