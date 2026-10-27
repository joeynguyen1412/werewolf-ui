"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { parsePathname } from "@/lib/i18n"
import { publicPath } from "@/lib/site-zone"

export function SiteHeaderFrame({ children }: { children: React.ReactNode }) {
  const header = React.useRef<HTMLElement>(null)
  const overlay = parsePathname(publicPath(usePathname() ?? "/")).path === "/"
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const element = header.current!
    const measure = () => {
      document.documentElement.style.setProperty("--site-header-height", `${element.getBoundingClientRect().height}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element, { box: "border-box" })
    return () => {
      observer.disconnect()
      document.documentElement.style.removeProperty("--site-header-height")
    }
  }, [])

  React.useEffect(() => {
    if (!overlay) return
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      setScrolled(false)
    }
  }, [overlay])

  const clear = overlay && !scrolled
  // No rule under the header: the page runs on under it, and once content scrolls below it the glass sets it apart.
  return (
    <header
      ref={header}
      data-slot="site-header"
      data-overlay={clear ? "" : undefined}
      className="sticky top-0 z-sticky pt-safe-top pl-safe-left pr-safe-right"
    >
      <span
        aria-hidden
        data-slot="site-header-material"
        className={cn(
          "pointer-events-none absolute inset-0 material-thin border-0! inset-shadow-none!",
          "transition-opacity duration-medium ease-standard",
          clear ? "opacity-0" : "opacity-100",
        )}
      />
      <div data-slot="site-header-content" className="relative">
        {children}
      </div>
    </header>
  )
}
