"use client"

import type * as React from "react"
import Image from "next/image"

import { cn } from "@/registry/werewolf/lib/utils"
import beforeShot from "./before.webp"

/** Static Retina snapshot of `public/demo/dashboard-before.html`, the same dashboard written without the system. */
export const DASHBOARD_BEFORE_IMAGE = beforeShot

// The "before" side of the homepage comparison is a static image captured from `public/demo/dashboard-before.html`:
// it never changes, keeps its own light look in dark mode, and composites on the GPU without spinning up an iframe.
// In the pinned scene `ready` gates the image until the user scrolls past the hero; in the plain section native lazy
// loading defers it until near the viewport.
export function DashboardBeforeScreen({
  title,
  className,
  style,
  ready,
}: {
  title: string
  className?: string
  style?: React.CSSProperties
  /** When false, the image stays unmounted (pinned scene: wait until after the hero). Omit in the plain section. */
  ready?: boolean
}) {
  const show = ready !== false
  return (
    <div data-slot="dashboard-before" style={style} className={cn("relative size-full bg-background-surface", className)}>
      {show && (
        <Image
          src={beforeShot}
          alt={title}
          placeholder="blur"
          fill
          sizes="(min-width: 80rem) 88rem, 100vw"
          loading={ready ? "eager" : "lazy"}
          draggable={false}
          className="object-cover object-top-left select-none"
        />
      )}
    </div>
  )
}
