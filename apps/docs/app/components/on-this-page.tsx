"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import type { DocSection } from "@/lib/doc-sections"

// Each link draws its own piece of the left rail, so the current one can take the accent. The accent is a fill
// (no border utility knows it), so the current link paints it on a pseudo-element laid over its piece of the rail.
const linkClassName = [
  "relative block border-l border-border py-xs pr-sm text-sm text-text-secondary",
  "before:absolute before:inset-y-0 before:-left-(--border-width) before:w-(--border-width)",
  "hover:text-text-primary",
  "aria-[current=true]:text-text-primary aria-[current=true]:before:bg-accent",
  "outline-hidden focus-visible:focus-ring",
].join(" ")

export function OnThisPage({ sections }: { sections: DocSection[] }) {
  const ids = React.useMemo(() => sections.flatMap((s) => [s.id, ...(s.children ?? []).map((c) => c.id)]), [sections])
  const [active, setActive] = React.useState<string | undefined>(ids[0])

  React.useEffect(() => {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id)
          else visible.delete(e.target.id)
        }
        const first = ids.find((id) => visible.has(id))
        if (first) setActive(first)
      },
      // A heading is current while it sits in the top third, under the sticky settings bar (spacing-4xl).
      { rootMargin: "-64px 0px -66% 0px" }
    )
    for (const id of ids) {
      const heading = document.getElementById(id)
      if (heading) observer.observe(heading)
    }
    return () => observer.disconnect()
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
    <aside className="sticky top-4xl hidden max-h-[calc(100dvh-var(--spacing-4xl))] w-56 shrink-0 self-start overflow-y-auto xl:block">
      <nav aria-label="On this page" className="flex flex-col gap-sm">
        <p className="text-xs font-medium text-text-secondary">On this page</p>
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
