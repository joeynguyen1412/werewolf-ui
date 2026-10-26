"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

const WHOLE = cn(
  "transition-[opacity,translate] duration-slow ease-enter data-[reveal=waiting]:opacity-0 data-[reveal=waiting]:transition-none",
  "motion-safe:data-[reveal=waiting]:translate-y-(--spacing-xl) motion-reduce:data-[reveal=waiting]:opacity-100",
  "print:data-[reveal=waiting]:translate-none print:data-[reveal=waiting]:opacity-100",
)

const STAGGER = cn(
  "[&_[data-reveal-item]]:transition-[opacity,translate] [&_[data-reveal-item]]:duration-slow [&_[data-reveal-item]]:ease-enter",
  "[&_[data-reveal-item]]:delay-[calc(var(--duration-fast)*var(--reveal-step,0))]",
  "data-[reveal=waiting]:[&_[data-reveal-item]]:opacity-0 data-[reveal=waiting]:[&_[data-reveal-item]]:transition-none",
  "motion-safe:data-[reveal=waiting]:[&_[data-reveal-item]]:translate-y-(--spacing-xl)",
  "motion-reduce:data-[reveal=waiting]:[&_[data-reveal-item]]:opacity-100",
  "print:data-[reveal=waiting]:[&_[data-reveal-item]]:translate-none print:data-[reveal=waiting]:[&_[data-reveal-item]]:opacity-100",
)

export function Reveal({
  children,
  className,
  step = 0,
  stagger = false,
}: {
  children: React.ReactNode
  className?: string
  step?: number
  stagger?: boolean
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [state, setState] = React.useState<"static" | "waiting" | "shown">("static")

  React.useEffect(() => {
    const element = ref.current!
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (typeof IntersectionObserver === "undefined") return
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
      className={cn(stagger ? STAGGER : WHOLE, className)}
    >
      {children}
    </div>
  )
}
