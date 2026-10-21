"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { parsePathname } from "@/lib/i18n"
import { publicPath } from "@/lib/pro-zone"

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
    observer.observe(element)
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
    return () => window.removeEventListener("scroll", onScroll)
  }, [overlay])

  const clear = overlay && !scrolled
  return (
    <header
      ref={header}
      data-slot="site-header"
      data-overlay={clear ? "" : undefined}
      className={cn(
        "sticky top-0 z-sticky border-b border-border pt-safe-top pl-safe-left pr-safe-right",
        "transition-[background-color,backdrop-filter] duration-medium ease-standard",
        !clear && "material-thin",
      )}
    >
      {children}
    </header>
  )
}
