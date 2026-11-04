"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

export type PanelGaps = {
  /** The room kept between the site header and the panel's top edge, or none: the edge meets the header. */
  top?: number
  /** The room kept between the panel's bottom edge and the screen's bottom. */
  bottom: number
}

/**
 * The edge of a content panel on the gray canvas, kept inside the screen while the window scrolls (Joey, 2026-10-27).
 * A fixed frame over the panel's part of the screen draws the border and the rounded corners, and paints the canvas
 * over whatever scrolls past them, so the panel reads as a window whose content scrolls inside it. When the panel's
 * own top or end comes into view the frame follows it, so nothing around the panel is covered. Render it inside the
 * panel, after its content.
 */
export function PanelFrame({
  panelRef,
  gaps,
  className,
}: {
  panelRef: React.RefObject<HTMLElement | null>
  /** Read on every frame, so the gaps can follow the panel's own spacing. Keep it stable (a module-level function). */
  gaps: (panel: HTMLElement) => PanelGaps
  className?: string
}) {
  const frameRef = React.useRef<HTMLDivElement>(null)
  const cropRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const panel = panelRef.current
    const frame = frameRef.current
    if (!panel || !frame) return
    let pending = 0
    const update = () => {
      pending = 0
      const rect = panel.getBoundingClientRect()
      const header = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")) || 0
      const { top: topGap, bottom: bottomGap } = gaps(panel)
      const topLimit = header + (topGap ?? 0)
      const bottomLimit = window.innerHeight - bottomGap
      const topClamped = topGap !== undefined && rect.top < topLimit
      const bottomClamped = rect.bottom > bottomLimit
      const top = Math.max(rect.top, topLimit)
      const bottom = bottomClamped ? bottomLimit : rect.bottom
      const height = bottom - top
      frame.style.visibility = height > 0 ? "" : "hidden"
      frame.style.top = `${top}px`
      frame.style.left = `${rect.left}px`
      frame.style.width = `${rect.width}px`
      frame.style.height = `${Math.max(height, 0)}px`
      // The canvas paint reaches past an edge only while the panel runs on beyond it. Below the panel it runs on past
      // the screen's end, so a phone's toolbar sliding away never shows the page under the BottomNav.
      const paintBelow = bottomClamped ? bottomGap + window.innerHeight : 0
      frame.style.clipPath = `inset(${topClamped ? -(topGap ?? 0) : 0}px 0 ${-paintBelow}px 0)`
      // The header is glass. Its blur samples past the panel edge, so the tops of letters show through
      // unless this layer covers that strip too. It stays under the page bar.
      const crop = cropRef.current
      if (crop) {
        const blur = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--blur-material-thick")) || 0
        const escaped = rect.top < top - 0.5
        crop.style.visibility = escaped && height > 0 ? "" : "hidden"
        crop.style.top = "0px"
        crop.style.left = `${rect.left}px`
        crop.style.width = `${rect.width}px`
        crop.style.height = `${Math.max(top, 0) + blur * 3}px`
      }
    }
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(update)
    }
    update()
    const observer = new ResizeObserver(schedule)
    observer.observe(panel)
    observer.observe(document.documentElement)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    window.visualViewport?.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(pending)
      observer.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      window.visualViewport?.removeEventListener("resize", schedule)
    }
  }, [panelRef, gaps])

  return (
    <>
      <div
        ref={cropRef}
        aria-hidden
        data-slot="panel-frame-crop"
        className={cn("pointer-events-none fixed bg-background-sunken", className)}
        style={{ visibility: "hidden", zIndex: 1 }}
      />
      <div
        ref={frameRef}
        aria-hidden
        data-slot="panel-frame"
        className={cn("pointer-events-none fixed z-sticky rounded-page border border-border", className)}
        style={{ boxShadow: "0 0 0 100vmax var(--color-background-sunken)", visibility: "hidden" }}
      />
    </>
  )
}
