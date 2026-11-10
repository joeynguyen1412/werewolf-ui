"use client"

import * as React from "react"

export function useStickyPageBar(
  barRef: React.RefObject<HTMLElement | null>,
  bodyRef: React.RefObject<HTMLElement | null>,
) {
  const [stuck, setStuck] = React.useState(false)

  React.useEffect(() => {
    const bar = barRef.current
    const body = bodyRef.current
    if (!bar || !body) return
    let frame = 0
    const update = () => {
      frame = 0
      const top = Number.parseFloat(getComputedStyle(bar).top) || 0
      setStuck(window.scrollY > 0 && bar.getBoundingClientRect().top <= top + 1)
      const header =
        Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")) || 0
      body.style.setProperty("--site-header-height", `${header + bar.offsetHeight}px`)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [barRef, bodyRef])

  return stuck
}

const barClassName = [
  "group/bar sticky top-[calc(var(--site-header-height,4rem)+var(--size-element-lg))] z-sticky flex items-center gap-sm",
  "border-b border-transparent bg-background-page px-md py-md",
  "transition-[border-color] duration-fast ease-standard data-stuck:border-border",
  "md:top-(--site-header-height) md:rounded-t-page md:px-xl",
].join(" ")

const titleClassName =
  "min-w-0 flex-1 truncate text-heading-3 text-text-primary opacity-0 transition-opacity duration-fast ease-standard group-data-stuck/bar:opacity-100"

export function DocsPageBar({ actions, children }: { actions: React.ReactNode; children: React.ReactNode }) {
  const barRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const stuck = useStickyPageBar(barRef, bodyRef)
  const [title, setTitle] = React.useState("")

  React.useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const read = () => {
      const next = body.querySelector("h1")?.textContent?.trim() ?? ""
      setTitle((current) => (current === next ? current : next))
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(body, {
      subtree: true,
      childList: true,
      characterData: true,
    })
    return () => observer.disconnect()
  }, [])

  return (
    <div data-slot="docs-page" className="flex flex-col">
      <div ref={barRef} data-slot="docs-page-bar" data-stuck={stuck ? "" : undefined} className={barClassName}>
        <p aria-hidden className={titleClassName}>
          {title}
        </p>
        <div className="flex shrink-0 items-center gap-sm max-md:group-data-stuck/bar:hidden">{actions}</div>
      </div>
      <div ref={bodyRef}>{children}</div>
    </div>
  )
}
