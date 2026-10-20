"use client"

import * as React from "react"

/**
 * The safe area insets pad the header itself, on top of the row padding inside it, so the controls clear a notch or
 * rounded corner when the page sets viewport-fit=cover.
 *
 * Keep sticky navigation aligned when language, pointer type or viewport changes the header height. */
export function SiteHeaderFrame({ children }: { children: React.ReactNode }) {
  const header = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    const element = header.current!
    const measure = () => {
      document.documentElement.style.setProperty("--site-header-height", `${element.getBoundingClientRect().height}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
      document.documentElement.style.removeProperty("--site-header-height")
    }
  }, [])
  return (
    <header
      ref={header}
      data-slot="site-header"
      className="sticky top-0 z-sticky border-b border-border bg-background-page pt-safe-top pl-safe-left pr-safe-right"
    >
      {children}
    </header>
  )
}
