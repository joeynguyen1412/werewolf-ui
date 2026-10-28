"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { PanelFrame } from "@/components/panel-frame"

// The gap under the panel is its bottom margin, so the frame keeps the same gap from the screen's edge. Its top meets
// the site header.
const marginGaps = (panel: HTMLElement) => ({ bottom: Number.parseFloat(getComputedStyle(panel).marginBottom) || 0 })

/**
 * The page's content panel on the gray canvas (Joey, 2026-10-27): the page still scrolls the window, but from md up
 * the panel's edge stays inside the screen (components/panel-frame.tsx).
 */
export function CanvasPanel({ className, children, ...props }: React.ComponentProps<"div">) {
  const panelRef = React.useRef<HTMLDivElement>(null)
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
      <PanelFrame panelRef={panelRef} gaps={marginGaps} className="hidden md:block" />
    </div>
  )
}
