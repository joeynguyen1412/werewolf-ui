"use client"

import * as React from "react"

// The "before" side of the homepage comparison: the same CRM contact list as a plain HTML page written without the
// system, served as is from /demo/crm-before.html. Its colors and fonts are its own on purpose, so it runs in an
// iframe where none of the site's tokens reach it. It stays light in dark mode, like most screens an agent ships.
// The iframe mounts only once the frame comes near the viewport, so the page and its font load only for readers
// who scroll to it.
export function CrmBeforeScreen() {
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
      { rootMargin: "600px" }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} data-slot="crm-before" className="size-full bg-background-surface">
      {near && (
        <iframe
          src="/demo/crm-before.html"
          title="Contact list without Werewolf"
          tabIndex={-1}
          scrolling="no"
          className="block size-full border-0"
        />
      )}
    </div>
  )
}
