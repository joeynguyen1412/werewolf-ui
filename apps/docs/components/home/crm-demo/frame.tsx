"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { CRM_CANVAS } from "./data"

/**
 * Draws a screen on the fixed CRM canvas (1280 by 800) and scales it down to the width of its column, so the before
 * and after screens are always the same size and keep their desktop layout on a phone. Hidden until measured, so it
 * never flashes at full size.
 */
export function CrmFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [scale, setScale] = React.useState<number | null>(null)

  React.useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const measure = () => setScale(node.clientWidth / CRM_CANVAS.width)
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      data-slot="crm-frame"
      className={cn("relative w-full overflow-hidden rounded-container border border-border", className)}
      style={{ aspectRatio: `${CRM_CANVAS.width} / ${CRM_CANVAS.height}` }}
    >
      <div
        className={cn("absolute start-0 top-0 origin-top-left", scale === null && "invisible")}
        style={{ width: CRM_CANVAS.width, height: CRM_CANVAS.height, transform: `scale(${scale ?? 1})` }}
      >
        {children}
      </div>
    </div>
  )
}
