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

export function FitStage({ className, children, ...props }: React.ComponentProps<"div">) {
  const boxRef = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [scale, setScale] = React.useState(1)

  React.useLayoutEffect(() => {
    const box = boxRef.current
    const content = contentRef.current
    if (!box || !content) return
    // Offset and scroll sizes ignore transforms, so measuring never feeds back into the scale it sets.
    const update = () =>
      setScale(
        fitScale(
          { width: Math.max(content.offsetWidth, content.scrollWidth), height: content.offsetHeight },
          { width: box.clientWidth, height: box.clientHeight }
        )
      )
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={cn("overflow-hidden", className)} {...props}>
      {/* Flex centering lets a tall preview overflow evenly above and below, so scaling from its centre brings it back
          inside the box. */}
      <div ref={boxRef} className="flex size-full items-center justify-center">
        <div
          ref={contentRef}
          className="flex w-full shrink-0 items-center justify-center"
          style={scale < 1 ? { transform: `scale(${scale})` } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
