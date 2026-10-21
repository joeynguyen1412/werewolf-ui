"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

export function Reveal({
  children,
  className,
  step = 0,
}: {
  children: React.ReactNode
  className?: string
  step?: number
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [state, setState] = React.useState<"static" | "waiting" | "shown">("static")

  React.useEffect(() => {
    const element = ref.current!
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (element.getBoundingClientRect().top < window.innerHeight) return
    setState("waiting")
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setState("shown")
        observer.disconnect()
      },
      { rootMargin: "0px 0px -10% 0px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      data-reveal={state}
      style={step ? { transitionDelay: `calc(var(--duration-fast) * ${step})` } : undefined}
      className={cn(
        "transition-[opacity,translate] duration-slow ease-enter data-[reveal=waiting]:translate-y-xl data-[reveal=waiting]:opacity-0",
        className,
      )}
    >
      {children}
    </div>
  )
}
