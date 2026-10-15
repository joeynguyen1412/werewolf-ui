"use client"

import * as React from "react"

/** Keep sticky navigation aligned when language, pointer type or viewport changes the header height. */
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
  return <header ref={header} className="sticky top-0 z-sticky border-b border-border bg-background-page">{children}</header>
}
