"use client"

import * as React from "react"

import { PRO_EFFECTS_CSS, PRO_EFFECTS_JS } from "@/lib/site-zone"

type EffectsModule = { trackSpotlight?: (element: HTMLElement) => (() => void) | void }

// The layout loads the stylesheet on every page (the site footer uses the aurora); the homepage adds the spotlight.
export function ProEffects({
  enabled,
  stylesheet = true,
  spotlight = true,
}: {
  enabled: boolean
  stylesheet?: boolean
  spotlight?: boolean
}) {
  React.useEffect(() => {
    if (!enabled) return
    let link: HTMLLinkElement | null = null
    if (stylesheet) {
      link = document.createElement("link")
      link.rel = "stylesheet"
      link.href = PRO_EFFECTS_CSS
      link.dataset.slot = "pro-effects"
      document.head.append(link)
    }

    let live = true
    const stops: (() => void)[] = []
    const pointer = window.matchMedia("(pointer: fine)").matches
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (spotlight && pointer && !still) {
      import(/* required by the bundler */ /* webpackIgnore: true */ /* turbopackIgnore: true */ PRO_EFFECTS_JS)
        .then((mod: EffectsModule) => {
          if (!live || typeof mod.trackSpotlight !== "function") return
          for (const element of document.querySelectorAll<HTMLElement>("[data-track-spotlight]")) {
            const stop = mod.trackSpotlight(element)
            if (typeof stop === "function") stops.push(stop)
          }
        })
        .catch(() => {})
    }
    return () => {
      live = false
      stops.forEach((stop) => stop())
      link?.remove()
    }
  }, [enabled, stylesheet, spotlight])
  return null
}
