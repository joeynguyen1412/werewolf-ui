"use client"

import * as React from "react"
import Lenis from "lenis"

// Layers that scroll on their own: wheel and touch inside them stay theirs, never the page's.
const OWN_SCROLL = '[role="dialog"], [role="menu"], [role="listbox"], [data-slot="scroll-area-viewport"]'

/**
 * Smooth, eased page scrolling for the homepage only (Joey, 2026-10-30), so the scene's motion follows the wheel
 * without steps. It drives the page's own scroll position, so everything that reads window scroll keeps working.
 * Off under reduced motion, and removed when the reader leaves the page.
 */
export function SmoothScroll() {
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      anchors: true,
      allowNestedScroll: true,
      prevent: (node) => node instanceof Element && node.closest(OWN_SCROLL) !== null,
    })
    let frame = requestAnimationFrame(function raf(time) {
      lenis.raf(time)
      frame = requestAnimationFrame(raf)
    })
    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
    }
  }, [])
  return null
}
