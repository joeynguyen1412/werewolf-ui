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

let scrim: HTMLElement | null = null

function removeGhost() {
  clearTimeout(ghostTimer)
  ghost?.remove()
  ghost = null
  scrim?.remove()
  scrim = null
}

/** The transform that draws a box laid out at `to` over the box `from` (origin at the top left). */
const mapping = (from: Rect, to: Rect) =>
  `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / Math.max(to.width, 1)}, ${from.height / Math.max(to.height, 1)})`

const near = (a: Rect, b: Rect) =>
  Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2

function makeGhost(from: Rect, radiusFrom: Element) {
  removeGhost()
  const element = document.createElement("div")
  element.setAttribute("aria-hidden", "true")
  element.dataset.slot = "card-ghost"
  element.className = "pointer-events-none fixed z-overlay border border-border bg-background-page shadow-high"
  element.style.borderRadius = getComputedStyle(radiusFrom).borderRadius
  Object.assign(element.style, box(from))
  document.body.append(element)
  ghost = element
  // A page that never arrives (an error, a cancelled navigation) does not leave the ghost on screen.
  ghostTimer = setTimeout(removeGhost, 4000)
  return element
}

const lengths = new Map<string, number>()
let watchingLengths = false

/** A CSS length (tokens and calc allowed) in pixels, measured on a hidden probe once per screen size. */
function cssPx(length: string) {
  if (!watchingLengths) {
    watchingLengths = true
    window.addEventListener("resize", () => lengths.clear())
  }
  const known = lengths.get(length)
  if (known !== undefined) return known
  const probe = document.createElement("div")
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;inset-block-start:0;width:${length}`
  document.body.append(probe)
  const width = probe.getBoundingClientRect().width
  probe.remove()
  lengths.set(length, width)
  return width
}

/**
 * The room between a page card and the screen's edges while it fills the screen: the page's gap under the site header
 * (sm, md from md up), its side room (the round Previous and Next buttons from md up), and at the bottom the library
 * BottomNav plus one sm gap above it (Joey, 2026-10-29).
 */
export function pageCardGaps() {
  const wide = window.matchMedia("(min-width: 768px)").matches
  const sm = cssPx("var(--spacing-sm)")
  const nav = document.querySelector('[data-library-nav] [data-slot="bottom-nav-list"]')
  const bottom = nav ? window.innerHeight - nav.getBoundingClientRect().top + sm : sm
  return {
    top: wide ? cssPx("var(--spacing-md)") : sm,
    side: wide ? cssPx("calc(var(--size-element-xl) + var(--spacing-2xl))") : sm,
    bottom,
  }
}

const headerHeight = () => Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")) || 64

/** The part of a page card the screen shows, inside its gaps: where the ghost lands. */
export function pageCardView(card: Element): Rect {
  const { top: topGap, bottom: bottomGap } = pageCardGaps()
  const rect = card.getBoundingClientRect()
  const top = Math.max(rect.top, headerHeight() + topGap)
  const bottom = Math.min(rect.bottom, window.innerHeight - bottomGap)
  return { left: rect.left, top, width: rect.width, height: Math.max(bottom - top, 0) }
}

/** Where the page card of a component page will sit, before that page exists: the same box pageCardView gives it. */
function pageCardGuess(): Rect {
  const { top: topGap, side, bottom: bottomGap } = pageCardGaps()
  const top = headerHeight() + topGap
  const width = document.documentElement.clientWidth
  return { left: side, top, width: width - side * 2, height: window.innerHeight - bottomGap - top }
}

/**
 * Grows a ghost from the card toward the page card, with the scrim fading in under it. Call right before the route
 * changes. The ghost is laid out at the page card's box and grows by transform and opacity only, which the compositor
 * runs, so the motion stays smooth while the component page renders (Joey, 2026-10-29).
 */
export function growFromCard(card: HTMLElement) {
  if (prefersReducedMotion()) return
  const t = motionTokens()
  const from = card.getBoundingClientRect()
  const to = pageCardGuess()
  const element = makeGhost(to, card)
  element.style.borderRadius = ""
  element.classList.add("rounded-page")
  element.style.transformOrigin = "0 0"
  const shade = document.createElement("div")
  shade.setAttribute("aria-hidden", "true")
  shade.dataset.slot = "card-ghost-scrim"
  shade.className = "pointer-events-none fixed inset-0 z-overlay bg-overlay-scrim"
  element.before(shade)
  scrim = shade
  shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: t.slow, easing: t.enter, fill: "forwards" })
  element.animate([{ transform: mapping(from, to) }, { transform: "none" }], { duration: t.slow, easing: t.enter, fill: "forwards" })
}

/**
 * Called by the arriving page card. If a ghost is on its way, it lands on the card and fades out, and the function
 * returns true so the card plays its entrance (its scrim is already in, from the ghost's); false means the page was
 * opened some other way.
 */
export function settleGhostOnto(target: HTMLElement): boolean {
  if (!ghost) return false
  const element = ghost
  const shade = scrim
  scrim = null
  const t = motionTokens()
  const view = pageCardView(target)
  const landing = element.getAnimations()
  // The page's own scrim is drawn now: the ghost's hands over without a seam.
  shade?.remove()
  const fade = () =>
    element
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: t.medium, easing: t.exit, fill: "forwards" })
      .finished.catch(() => {})
      .finally(() => {
        if (ghost === element) removeGhost()
        else element.remove()
      })
  if (near(view, element.getBoundingClientRect()) || near(view, pageCardGuess())) {
    // Growing onto this very box already: let it finish, then fade.
    Promise.all(landing.map((animation) => animation.finished)).catch(() => {}).finally(fade)
    return true
  }
  // The card is elsewhere: carry on from wherever the ghost has reached.
  const current = element.getBoundingClientRect()
  landing.forEach((animation) => animation.cancel())
  Object.assign(element.style, box(view))
  element.animate([{ transform: mapping(current, view) }, { transform: "none" }], { duration: t.medium, easing: t.standard, fill: "forwards" })
    .finished.catch(() => {})
    .finally(fade)
  return true
}

/** Shrinks a ghost from the closed page card into its card on the list, which shows once the ghost is there. */
export function shrinkIntoCard(card: HTMLElement, from: Rect) {
  if (prefersReducedMotion()) return
  const t = motionTokens()
  const to = card.getBoundingClientRect()
  const element = makeGhost(to, card)
  element.style.transformOrigin = "0 0"
  card.style.opacity = "0"
  element
    .animate([{ transform: mapping(from, to) }, { transform: "none" }], { duration: t.slow, easing: t.enter, fill: "forwards" })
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
