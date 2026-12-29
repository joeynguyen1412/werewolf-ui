"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

// A grid track stays within max-height even when the root has no explicit height.
const scrollAreaRootClassName = "relative grid min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden"

const scrollAreaViewportClassName = [
  "min-h-0 w-full overscroll-contain outline-hidden focus-visible:focus-ring",
  "[scrollbar-width:thin] [scrollbar-color:var(--color-border-strong)_transparent]",
].join(" ")

const scrollAreaOrientationClassName = {
  vertical: "overflow-x-hidden overflow-y-auto",
  horizontal: "overflow-x-auto overflow-y-hidden",
  both: "overflow-auto",
} as const

const scrollAreaTypeClassName = {
  auto: "",
  always: "[scrollbar-gutter:stable]",
} as const

type ScrollAreaOrientation = keyof typeof scrollAreaOrientationClassName
type ScrollAreaType = keyof typeof scrollAreaTypeClassName

type ScrollAreaProps = Omit<React.ComponentProps<"div">, "role"> & {
  /** Which axes scroll. */
  orientation?: ScrollAreaOrientation
  /** auto uses the native overflow behavior; always reserves scrollbar space. */
  type?: ScrollAreaType
  /** Accessible name for the scrolling region when it can take focus. */
  label?: string
}

function hasFocusableChild(viewport: HTMLDivElement | null): boolean {
  if (!viewport) return false
  return [...viewport.querySelectorAll("*")].some((node) => {
    const element = node as HTMLElement
    if (element.tabIndex < 0 || element.matches(":disabled")) return false

    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.hidden || ancestor.inert || ancestor.getAttribute("aria-hidden") === "true") return false
      const style = window.getComputedStyle(ancestor)
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false
    }

    return true
  })
}

function ScrollArea({
  className,
  children,
  orientation = "vertical",
  type = "auto",
  label,
  tabIndex,
  "aria-label": ariaLabel,
  ...viewportProps
}: ScrollAreaProps) {
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const [hasFocusableChildren, setHasFocusableChildren] = React.useState(false)

  React.useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    const updateFocusableChildren = () => setHasFocusableChildren(hasFocusableChild(viewport))
    updateFocusableChildren()

    const observer = new MutationObserver(updateFocusableChildren)
    observer.observe(viewport, { attributes: true, childList: true, subtree: true })
    window.addEventListener("resize", updateFocusableChildren)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", updateFocusableChildren)
    }
  }, [])

  return (
    <div data-slot="scroll-area" className={cn(scrollAreaRootClassName, className)}>
      <div
        {...viewportProps}
        ref={viewportRef}
        data-slot="scroll-area-viewport"
        data-orientation={orientation}
        data-type={type}
        role="region"
        aria-label={label ?? ariaLabel}
        tabIndex={tabIndex ?? (hasFocusableChildren ? undefined : 0)}
        className={cn(scrollAreaViewportClassName, scrollAreaOrientationClassName[orientation], scrollAreaTypeClassName[type])}
      >
        {children}
      </div>
    </div>
  )
}

export { ScrollArea, scrollAreaRootClassName, scrollAreaViewportClassName, type ScrollAreaProps }
