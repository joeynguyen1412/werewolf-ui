"use client"

// A fixed-size stage for a live preview. A preview taller or wider than the stage scales down as a whole, so every card
// on the components index keeps one height and still shows the entire component. The preview keeps working while
// scaled: anchored layers position from the trigger's transformed box.
import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

type Size = { width: number; height: number }

/** The uniform scale that fits content into a box, never above 1. Content not laid out yet (zero size) stays at 1. */
export function fitScale(content: Size, box: Size): number {
  if (content.width <= 0 || content.height <= 0) return 1
  return Math.min(1, box.width / content.width, box.height / content.height)
}

/**
 * How far to move content that overflows its row so its middle meets the row's. The row centres safely, so overflow
 * only runs past the inline end: the right in a left-to-right row, the left in a right-to-left one.
 */
export function fitShift(rowWidth: number, contentWidth: number, rtl = false): number {
  const shift = Math.min(0, (rowWidth - contentWidth) / 2)
  return rtl ? -shift : shift
}

export function FitStage({ className, children, ...props }: React.ComponentProps<"div">) {
  const boxRef = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [fit, setFit] = React.useState({ scale: 1, shift: 0 })

  React.useLayoutEffect(() => {
    const box = boxRef.current
    const content = contentRef.current
    if (!box || !content) return
    // Offset and scroll sizes ignore transforms, so measuring never feeds back into the scale it sets.
    const update = () => {
      const width = Math.max(content.offsetWidth, content.scrollWidth)
      const next = {
        scale: fitScale({ width, height: content.offsetHeight }, { width: box.clientWidth, height: box.clientHeight }),
        shift: fitShift(content.offsetWidth, width, getComputedStyle(content).direction === "rtl"),
      }
      setFit((prev) => (prev.scale === next.scale && prev.shift === next.shift ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  return (
    // isolate keeps a demo's own stacking (BottomNav's z-sticky) inside the stage, under the site header.
    <div className={cn("isolate overflow-hidden", className)} {...props}>
      {/* Flex centering lets a tall preview overflow evenly above and below, so scaling from its centre brings it back
          inside the box. */}
      <div ref={boxRef} className="flex size-full items-center justify-center">
        {/* Across, the row centres safely: a wide preview (a 393px canvas, a 4-step Stepper) overflows only past its
            end, where the scroll width measures all of it, and the shift brings its middle back before it scales. */}
        <div
          ref={contentRef}
          className="flex w-full shrink-0 items-center justify-center-safe"
          style={fit.scale < 1 ? { transform: `scale(${fit.scale}) translateX(${fit.shift}px)` } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
