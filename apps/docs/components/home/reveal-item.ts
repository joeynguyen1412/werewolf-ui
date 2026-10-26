import type * as React from "react"

export function revealItem(step: number) {
  return {
    "data-reveal-item": "",
    style: { "--reveal-step": step } as React.CSSProperties,
  }
}

export const LOAD_REVEAL_ITEM =
  "transition-[opacity,translate] duration-slow ease-enter delay-[calc(var(--duration-fast)*var(--reveal-step,0))] motion-safe:starting:translate-y-(--spacing-xl) motion-safe:starting:opacity-0"
