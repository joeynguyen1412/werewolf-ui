"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

/** The plain page: the same dashboard written without the system, served as is. */
export const DASHBOARD_BEFORE_SRC = "/demo/dashboard-before.html"

// The "before" side of the homepage comparison runs in an iframe, so none of the site's tokens reach it: its colors
// and fonts are its own on purpose, and it stays light in dark mode, like most screens an agent ships. The iframe
// mounts only once the frame comes near the viewport, so the page loads only for readers who scroll to it.
export function DashboardBeforeScreen({
  title,
  className,
  style,
}: {
  title: string
  className?: string
  style?: React.CSSProperties
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(false)

  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === "undefined") {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: "600px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} data-slot="dashboard-before" style={style} className={cn("size-full bg-background-surface", className)}>
      {near && (
        <iframe
          src={DASHBOARD_BEFORE_SRC}
          title={title}
          tabIndex={-1}
          scrolling="no"
          className="block size-full border-0"
        />
      )}
    </div>
  )
}
