"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { parsePathname } from "@/lib/i18n"
import { publicPath } from "@/lib/site-zone"

// Favorites keep the solid bar: its panel paints over content that scrolls past its edges.
function scrollsUnderHeader(path: string) {
  if (path === "/favorites") return false
  return true
}

export function SiteHeaderFrame({
  children,
  center,
  banner,
}: {
  children: React.ReactNode
  center?: React.ReactNode
  /** A notice above the header row. The measured header height includes it, and the centred nav stays on the row. */
  banner?: React.ReactNode
}) {
  const header = React.useRef<HTMLElement>(null)
  const overlay = scrollsUnderHeader(parsePathname(publicPath(usePathname() ?? "/")).path)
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
  // Where the page scrolls under the header, the glass reaches past it and fades out, so what scrolls under it blurs
  // more the higher it goes, with no edge (Joey, 2026-10-30; globals.css, site-header-fade).
  // While a mega menu is open the header goes above the page's own sticky bars (the page title bar, the docs sidebar):
  // they come later in the page and share its layer, so they would paint over the panel.
  return (
    <header
      ref={header}
      data-slot="site-header"
      data-overlay={clear ? "" : undefined}
      className="sticky top-0 z-sticky pt-safe-top pl-safe-left pr-safe-right has-[[data-slot=mega-nav-shell][data-open]]:z-overlay"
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
      {banner}
      <div data-slot="site-header-body" className="relative">
        <div data-slot="site-header-content" className="relative">
          {children}
        </div>
        {center && (
          <div
            data-slot="site-header-center"
            className="pointer-events-none absolute inset-x-0 top-0 hidden justify-center pt-[var(--spacing-sm)] md:flex"
          >
            <div className="pointer-events-auto">{center}</div>
          </div>
        )}
      </div>
    </header>
  )
}

// The blur layers of the header fade: a light one, then a strong one faded in higher up
// (globals.css, site-header-fade-blur).
const FADE_LAYERS = [1, 2]
