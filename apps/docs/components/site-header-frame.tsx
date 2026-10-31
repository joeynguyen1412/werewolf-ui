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
  // On the homepage the glass reaches past the header and fades out, so what scrolls under it blurs more the higher
  // it goes, with no edge (Joey, 2026-10-30; globals.css, site-header-fade).
  return (
    <header
      ref={header}
      data-slot="site-header"
      data-overlay={clear ? "" : undefined}
      className="sticky top-0 z-sticky pt-safe-top pl-safe-left pr-safe-right"
    >
      {overlay ? (
        <span
          aria-hidden
          data-slot="site-header-fade"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0",
            "transition-opacity duration-medium ease-standard",
            clear ? "opacity-0" : "opacity-100",
          )}
        >
          {FADE_LAYERS.map((layer) => (
            <span key={layer} data-slot="site-header-fade-blur" className="absolute inset-0" />
          ))}
          <span data-slot="site-header-fade-tint" className="absolute inset-0" />
        </span>
      ) : (
        <span
          aria-hidden
          data-slot="site-header-material"
          className="pointer-events-none absolute inset-0 material-thin border-0! inset-shadow-none!"
        />
      )}
      <div data-slot="site-header-content" className="relative">
        {children}
      </div>
    </header>
  )
}

// The blur layers of the homepage header fade: a light one, then a strong one faded in higher up
// (globals.css, site-header-fade-blur).
const FADE_LAYERS = [1, 2]
