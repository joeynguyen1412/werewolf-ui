"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

/**
 * The page's content panel on the gray canvas (Joey, 2026-10-27): the page still scrolls the window, but from md up
 * the panel's edge stays inside the screen. A fixed frame drawn over the panel's part of the screen carries the border
 * and the rounded corners, and paints the canvas over whatever scrolls past its bottom edge and corners, so the panel
 * reads as a window whose content scrolls inside it. When the panel's own end comes into view the frame follows it,
 * so the footer below the panel is never covered.
 */
export function CanvasPanel({ className, children, ...props }: React.ComponentProps<"div">) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  const frameRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const panel = panelRef.current
    const frame = frameRef.current
    if (!panel || !frame) return
    let pending = 0
    const update = () => {
      pending = 0
      const rect = panel.getBoundingClientRect()
      const header = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")) || 0
      // The gap under the panel is its bottom margin, so the frame keeps the same gap from the screen's edge.
      const gap = Number.parseFloat(getComputedStyle(panel).marginBottom) || 0
      const limit = document.documentElement.clientHeight - gap
      const top = Math.max(rect.top, header)
      const clamped = rect.bottom > limit
      const bottom = clamped ? limit : rect.bottom
      const height = bottom - top
      frame.style.visibility = height > 0 ? "" : "hidden"
      frame.style.top = `${top}px`
      frame.style.left = `${rect.left}px`
      frame.style.width = `${rect.width}px`
      frame.style.height = `${Math.max(height, 0)}px`
      // The canvas paint reaches the screen's edge only while the panel runs on below it.
      frame.style.clipPath = `inset(0 0 ${clamped ? -gap : 0}px 0)`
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
    return () => {
      cancelAnimationFrame(pending)
      observer.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [])

  return (
    <div
      ref={panelRef}
      data-canvas=""
      {...props}
      className={cn(
        "bg-background-page [--ring-offset-color:var(--color-background-page)]",
        "md:mb-sm md:min-h-[calc(100dvh-var(--site-header-height,4rem)-var(--spacing-sm))] md:rounded-page",
        className,
      )}
    >
      {children}
      <div
        ref={frameRef}
        aria-hidden
        data-slot="canvas-panel-frame"
        className="pointer-events-none fixed z-sticky hidden rounded-page border border-border md:block"
        style={{ boxShadow: "0 0 0 100vmax var(--color-background-sunken)", visibility: "hidden" }}
      />
    </div>
  )
}
