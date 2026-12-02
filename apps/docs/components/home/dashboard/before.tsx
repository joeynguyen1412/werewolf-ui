"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

/** The plain page: the same dashboard written without the system, served as is. */
export const DASHBOARD_BEFORE_SRC = "/demo/dashboard-before.html"

// The "before" side of the homepage comparison runs in an iframe, so none of the site's tokens reach it: its colors
// and fonts are its own on purpose, and it stays light in dark mode, like most screens an agent ships. The iframe
// mounts only once the comparison is about to be seen: the pinned scene passes `ready` at the compare step, and the
// plain section uses a tight intersection root so the load is not triggered during the hero.
export function DashboardBeforeScreen({
  title,
  className,
  style,
  ready,
}: {
  title: string
  className?: string
  style?: React.CSSProperties
  /** When false, the iframe stays unmounted (pinned scene: wait for the compare step). Omit in the plain section. */
  ready?: boolean
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(false)
  const allowed = ready !== false

  React.useEffect(() => {
    if (!allowed) {
      setNear(false)
      return
    }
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
      { rootMargin: "80px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [allowed])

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
