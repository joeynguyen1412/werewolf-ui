"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

/**
 * Draws a screen on a fixed desktop canvas and scales it down to the width of its column, so a screen keeps its
 * desktop layout on a phone. Hidden until measured, so it never flashes at full size.
 */
export function CanvasFrame({
  canvas,
  className,
  children,
}: {
  canvas: { width: number; height: number }
  className?: string
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [scale, setScale] = React.useState<number | null>(null)

  React.useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const measure = () => setScale(node.clientWidth / canvas.width)
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [canvas.width])

  return (
    <div
      ref={ref}
      data-slot="canvas-frame"
      className={cn("relative w-full overflow-hidden rounded-container border border-border", className)}
      style={{ aspectRatio: `${canvas.width} / ${canvas.height}` }}
    >
      <div
        className={cn("absolute start-0 top-0 origin-top-left", scale === null && "invisible")}
        style={{ width: canvas.width, height: canvas.height, transform: `scale(${scale ?? 1})` }}
      >
        {children}
      </div>
    </div>
  )
}
