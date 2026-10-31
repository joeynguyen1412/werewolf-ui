"use client"

import * as React from "react"
import Lenis from "lenis"

// Layers that scroll on their own: wheel and touch inside them stay theirs, never the page's.
const OWN_SCROLL = '[role="dialog"], [role="menu"], [role="listbox"], [data-slot="scroll-area-viewport"]'
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

/** Sent on window in the same frame smooth scrolling moves the page, so a scene can draw in step with it. */
export const SMOOTH_SCROLL_EVENT = "werewolf:smooth-scroll"

/**
 * Smooth, eased page scrolling for the homepage only (Joey, 2026-10-30), so the scene's motion follows the wheel
 * without steps. It drives the page's own scroll position, so everything that reads window scroll keeps working.
 * Off under reduced motion, and it follows that setting live: turning it on mid-visit stops the easing at once,
 * turning it off starts it again. Removed when the reader leaves the page.
 */
export function SmoothScroll() {
  React.useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION)
    let lenis: Lenis | null = null
    let frame = 0

    const start = () => {
      if (lenis) return
      const instance = new Lenis({
        lerp: 0.09,
        smoothWheel: true,
        anchors: true,
        allowNestedScroll: true,
        prevent: (node) => node instanceof Element && node.closest(OWN_SCROLL) !== null,
      })
      lenis = instance
      instance.on("scroll", () => window.dispatchEvent(new Event(SMOOTH_SCROLL_EVENT)))
      frame = requestAnimationFrame(function raf(time) {
        instance.raf(time)
        frame = requestAnimationFrame(raf)
      })
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      lenis?.destroy()
      lenis = null
    }
    const sync = () => (query.matches ? stop() : start())

    sync()
    query.addEventListener("change", sync)
    return () => {
      query.removeEventListener("change", sync)
      stop()
    }
  }, [])
  return null
}
