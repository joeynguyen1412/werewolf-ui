"use client"

import * as React from "react"
import Link from "next/link"

/**
 * A next/link that loads its page when the reader reaches for it (pointer, touch or keyboard focus) instead of as soon
 * as the link is on screen. For links to /components, whose pages bring the demo of every component (about 500 KB).
 */
export function IntentLink({ onMouseEnter, onTouchStart, onFocus, ...props }: Omit<React.ComponentProps<typeof Link>, "prefetch">) {
  const [wanted, setWanted] = React.useState(false)
  return (
    <Link
      {...props}
      // null is next/link's own default: load the page while the link is in view.
      prefetch={wanted ? null : false}
      onMouseEnter={(event) => {
        setWanted(true)
        onMouseEnter?.(event)
      }}
      onTouchStart={(event) => {
        setWanted(true)
        onTouchStart?.(event)
      }}
      onFocus={(event) => {
        setWanted(true)
        onFocus?.(event)
      }}
    />
  )
}
