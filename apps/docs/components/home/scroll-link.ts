"use client"

import * as React from "react"

import { SMOOTH_SCROLL_EVENT } from "./smooth-scroll"

/**
 * Calls `onFrame` once now and again whenever the page scrolls or resizes, at most once per frame. A section that
 * follows the scroll reads its own place on the page there and writes only what changed. Under smooth scrolling the
 * page reports every scroll itself, in the frame it moves, so the plain scroll event steps aside once that starts
 * (the same hand-off the pinned scene makes).
 */
export function useScrollLinked(onFrame: () => void, enabled = true) {
  const latest = React.useRef(onFrame)
  React.useEffect(() => {
    latest.current = onFrame
  })

  React.useEffect(() => {
    if (!enabled) return
    let frame = 0
    let smooth = false
    const run = () => latest.current()
    const schedule = () => {
      if (smooth) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(run)
    }
    const now = () => {
      smooth = true
      cancelAnimationFrame(frame)
      run()
    }
    run()
    window.addEventListener(SMOOTH_SCROLL_EVENT, now)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener(SMOOTH_SCROLL_EVENT, now)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [enabled])
}
