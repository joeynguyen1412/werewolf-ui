"use client"

import * as React from "react"

const TARGET = "[data-pause-offscreen]"

/**
 * Pauses CSS animations on the nearest `[data-pause-offscreen]` ancestor while that node is off screen.
 * The attribute `data-offscreen` is toggled on the ancestor; `globals.css` sets `animation-play-state: paused`.
 * Renders a hidden marker so server components (the footer, the component wall) can opt in without becoming client trees.
 */
export function PauseOffscreen() {
  const ref = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(TARGET)
    if (!root || typeof IntersectionObserver === "undefined") return
    const sync = (visible: boolean) => {
      if (visible) root.removeAttribute("data-offscreen")
      else root.setAttribute("data-offscreen", "")
    }
    sync(false)
    const observer = new IntersectionObserver(([entry]) => sync(entry.isIntersecting))
    observer.observe(root)
    return () => {
      observer.disconnect()
      root.removeAttribute("data-offscreen")
    }
  }, [])

  return <span ref={ref} hidden data-slot="pause-offscreen" />
}
