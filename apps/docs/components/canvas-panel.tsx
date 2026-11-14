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
export function CanvasPanel({
  className,
  children,
  belowBar = false,
  ...props
}: React.ComponentProps<"div"> & {
  /**
   * The panel sits under the sidebar's phone bar (DocsShell). Below md it then crops its content there (PanelCrop).
   */
  belowBar?: boolean
}) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  return (
    <div
      ref={panelRef}
      data-canvas=""
      {...props}
      className={cn(
        "bg-background-page [--ring-offset-color:var(--color-background-page)]",
        belowBar && "max-md:isolate",
        "md:mb-sm md:min-h-[calc(100dvh-var(--site-header-height,4rem)-var(--spacing-sm))] md:rounded-page",
        className,
      )}
    >
      {children}
      {belowBar && <PanelCrop />}
      <PanelFrame panelRef={panelRef} gaps={marginGaps} className="hidden md:block" />
    </div>
  )
}

/**
 * Below md, crops a page under the site header and the sidebar's phone bar (Joey, 2026-11-10): a canvas layer covers
 * both, so no text shows through the glass. Render it inside the page's content, a panel or a list straight on the
 * canvas, and make that content its own stacking layer there (`max-md:isolate`), so nothing in it rises above the crop.
 */
export function PanelCrop({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      data-slot="panel-crop"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-sticky h-[calc(var(--site-header-height,4rem)+var(--size-element-lg))] bg-background-sunken md:hidden",
        className,
      )}
    />
  )
}
