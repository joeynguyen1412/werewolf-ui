"use client"

import * as React from "react"
import { IconHome, IconMusic, IconSearch, IconUser } from "@tabler/icons-react"

import { enableMaterialRefraction, refractMaterial } from "@/registry/werewolf/lib/material"

// The backdrop is painted from Werewolf hues only: material-clear is solved over them and never sits on photos.
const BACKDROP = ["bg-pink", "bg-orange", "bg-purple", "bg-blue", "bg-teal", "bg-yellow", "bg-green", "bg-red"]
const TABS = [
  { icon: IconHome, label: "Home" },
  { icon: IconSearch, label: "Search" },
  { icon: IconMusic, label: "Library" },
  { icon: IconUser, label: "Profile" },
]

/** Refraction on one element: turns the check on for the page, then sizes a displacement map to the element. */
function useRefraction<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  React.useEffect(() => {
    if (!ref.current) return
    enableMaterialRefraction()
    return refractMaterial(ref.current)
  }, [])
  return ref
}

export function GlassDemo({ caption, title }: { caption: string; title: string }) {
  const card = useRefraction<HTMLDivElement>()
  const bar = useRefraction<HTMLElement>()
  return (
    <div className="relative overflow-hidden rounded-container border border-border bg-background-page">
      <div aria-hidden className="grid grid-cols-4 gap-md p-lg sm:grid-cols-8">
        {[...BACKDROP, ...BACKDROP.slice().reverse(), ...BACKDROP, ...BACKDROP.slice().reverse()].map((c, i) => (
          <span key={i} className={`h-16 rounded-full ${c}`} />
        ))}
      </div>
      <div ref={card} className="absolute inset-x-lg top-lg mx-auto flex max-w-panel-popover flex-col gap-xs rounded-page px-xl py-lg material-clear">
        <p className="text-heading-3 text-text-primary">{title}</p>
        <p className="font-medium text-text-primary">{caption}</p>
      </div>
      <nav ref={bar} aria-label="material-clear" className="absolute bottom-lg left-1/2 flex -translate-x-1/2 items-center gap-xs rounded-full p-xs material-clear">
        {TABS.map(({ icon: Icon, label }) => (
          <span key={label} className="flex size-element-xl items-center justify-center rounded-full text-icon-primary" title={label}>
            <Icon size={24} aria-hidden />
          </span>
        ))}
      </nav>
    </div>
  )
}
