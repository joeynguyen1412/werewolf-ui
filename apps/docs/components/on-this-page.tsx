"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { activeIndex } from "@/lib/doc-sections"

// Each link draws its own piece of the left rail, so the current one can take the accent. The accent is a fill
// (no border utility knows it), so the current link paints it on a pseudo-element laid over its piece of the rail.
const linkClassName = [
  "relative block border-l border-border py-xs pr-sm text-sm text-text-secondary",
  "before:absolute before:inset-y-0 before:-left-(--border-width) before:w-(--border-width)",
  "hover:text-text-primary",
  "aria-[current=true]:text-text-primary aria-[current=true]:before:bg-accent",
  "outline-hidden focus-visible:focus-ring",
].join(" ")

type Outline = { id: string; title: string; children?: { id: string; title: string }[] }[]

export function OnThisPage({ sections, label = "On this page" }: { sections: Outline; label?: string }) {
  const ids = React.useMemo(() => sections.flatMap((s) => [s.id, ...(s.children ?? []).map((c) => c.id)]), [sections])
  const [active, setActive] = React.useState<string | undefined>(ids[0])

  React.useEffect(() => {
    const headings = ids.map((id) => document.getElementById(id)).filter((h): h is HTMLElement => h !== null)
    if (!headings.length) return
    // A page card that scrolls its own content (components/library/detail-frame.tsx) is the scroller; otherwise the
    // window is. The headings' own scroll-margin is where an anchor click lands them, so it is also where one becomes
    // current.
    const root = headings[0].closest<HTMLElement>("[data-scroll-root]")
    const margin = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + 1
    let frame = 0
    const update = () => {
      frame = 0
      const line = margin + (root ? root.getBoundingClientRect().top : 0)
      const atBottom = root
        ? root.scrollTop + root.clientHeight >= root.scrollHeight - 1
        : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1
      const index = activeIndex(headings.map((h) => h.getBoundingClientRect().top), line, atBottom)
      setActive(headings[index]?.id)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const scroller: HTMLElement | Window = root ?? window
    update()
    scroller.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      scroller.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [ids])

  const link = (id: string, title: string, nested: boolean) => (
    <a
      href={`#${id}`}
      aria-current={active === id ? "true" : undefined}
      onClick={() => setActive(id)}
      className={cn(linkClassName, nested ? "pl-xl" : "pl-md")}
    >
      {title}
    </a>
  )

  return (
    <aside className="sticky top-[calc(var(--site-header-height,8rem)+var(--spacing-lg))] z-sticky hidden max-h-[calc(100dvh-var(--site-header-height,8rem)-var(--spacing-2xl))] w-56 shrink-0 self-start overflow-y-auto xl:block">
      <nav aria-label={label} className="flex flex-col gap-sm">
        <p className="text-xs font-medium text-text-secondary">{label}</p>
        <ul>
          {sections.map((s) => (
            <li key={s.id}>
              {link(s.id, s.title, false)}
              {s.children && s.children.length > 0 && (
                <ul>
                  {s.children.map((c) => (
                    <li key={c.id}>{link(c.id, c.title, true)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
